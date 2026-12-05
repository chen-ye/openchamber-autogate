import type {
  ClassifierVerdict,
  LiveRuntimeState,
  NormalizedEvalEntry,
  RuntimeInFlightItem,
  RuntimeLastVerdict,
} from "../shared/types.ts";

export const DEFAULT_MARK_STALE_WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_SESSIONS = 500;
const MAX_RESOLVED_PERMISSIONS_PER_SESSION = 200;
const ACTIVE_POLL_TIMEOUT_MS = 5000;
const SSE_RECONNECT_CLEAN_DELAY_MS = 250;
const SSE_BACKOFF_MIN_MS = 1000;
const SSE_BACKOFF_MAX_MS = 15_000;

export interface ResolvedPermissionRecord {
  resolvedAt: number;
  reply?: string;
}

export interface OpenCodeSessionLiveState {
  sessionID: string;
  busy: boolean;
  lastTurnStartedAt: number | null;
  idleAt: number | null;
  lastPermissionRepliedAt: number | null;
  lastAllowAt: number | null;
  lastRuntimeVerdict: RuntimeLastVerdict | null;
  clearedBeforeAt: number | null;
  pendingPermissions: Map<string, number>;
  resolvedPermissions: Map<string, ResolvedPermissionRecord>;
}

export interface OpenCodeTrackerState {
  sessions: Map<string, OpenCodeSessionLiveState>;
  hydratedAt: number | null;
  sseConnected: boolean;
  activeSessionIds: Set<string>;
}

export interface VerdictMarkCandidate {
  id?: string;
  actionId?: string;
  sessionID: string;
  /** Completion timestamp used for ordering and staleness checks. */
  timestamp: number;
  /** Evaluation start timestamp when distinct from completion timestamp. */
  startedAt?: number;
  verdict: ClassifierVerdict;
}

export interface EffectiveSessionVerdict extends VerdictMarkCandidate {
  durationMs: number;
  toolName?: string;
  commandString?: string;
  fromRuntimeOnly?: boolean;
}

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === "object" && val !== null && !Array.isArray(val);

const trimmed = (val: unknown): string => (typeof val === "string" ? val.trim() : "");

const finiteNumber = (val: unknown): number | null =>
  typeof val === "number" && Number.isFinite(val) ? val : null;

export const evalCompletedAt = (entry: Pick<NormalizedEvalEntry, "timestamp" | "durationMs">): number =>
  entry.timestamp + Math.max(0, Number.isFinite(entry.durationMs) ? entry.durationMs : 0);

export const createOpenCodeTrackerState = (): OpenCodeTrackerState => ({
  sessions: new Map(),
  hydratedAt: null,
  sseConnected: false,
  activeSessionIds: new Set(),
});

const createSessionState = (sessionID: string): OpenCodeSessionLiveState => ({
  sessionID,
  busy: false,
  lastTurnStartedAt: null,
  idleAt: null,
  lastPermissionRepliedAt: null,
  lastAllowAt: null,
  lastRuntimeVerdict: null,
  clearedBeforeAt: null,
  pendingPermissions: new Map(),
  resolvedPermissions: new Map(),
});

const evictOldestIdleSessionIfNeeded = (state: OpenCodeTrackerState): void => {
  if (state.sessions.size < MAX_TRACKED_SESSIONS) return;
  let candidateId: string | null = null;
  let candidateActivity = Infinity;
  for (const [id, ses] of state.sessions.entries()) {
    if (ses.busy || ses.pendingPermissions.size > 0) continue;
    const activity = Math.max(
      ses.lastTurnStartedAt ?? 0,
      ses.idleAt ?? 0,
      ses.lastPermissionRepliedAt ?? 0,
      ses.lastAllowAt ?? 0,
      ses.lastRuntimeVerdict?.timestamp ?? 0,
      ses.clearedBeforeAt ?? 0,
    );
    if (activity < candidateActivity) {
      candidateActivity = activity;
      candidateId = id;
    }
  }
  if (candidateId) {
    state.sessions.delete(candidateId);
  }
};

const ensureSessionState = (
  state: OpenCodeTrackerState,
  sessionID: string,
): OpenCodeSessionLiveState => {
  const existing = state.sessions.get(sessionID);
  if (existing) return existing;
  evictOldestIdleSessionIfNeeded(state);
  const created = createSessionState(sessionID);
  state.sessions.set(sessionID, created);
  return created;
};

const recordResolvedPermission = (
  session: OpenCodeSessionLiveState,
  requestID: string,
  resolvedAt: number,
  reply?: string,
): void => {
  if (session.resolvedPermissions.has(requestID)) {
    session.resolvedPermissions.delete(requestID);
  } else if (session.resolvedPermissions.size >= MAX_RESOLVED_PERMISSIONS_PER_SESSION) {
    const oldest = session.resolvedPermissions.keys().next();
    if (!oldest.done) {
      session.resolvedPermissions.delete(oldest.value);
    }
  }
  session.resolvedPermissions.set(requestID, {
    resolvedAt,
    ...(reply ? { reply } : {}),
  });
};

export const unwrapOpenCodePayload = (body: unknown): unknown => {
  if (!isRecord(body)) return body;
  return "data" in body && !("cursor" in body) ? body.data : body;
};

export const applyActiveSessionsSnapshot = (
  state: OpenCodeTrackerState,
  rawBody: unknown,
  now: number = Date.now(),
  snapshotTakenAt: number = now,
): { changed: boolean } => {
  const unwrapped = unwrapOpenCodePayload(rawBody);
  if (!isRecord(unwrapped)) {
    return { changed: false };
  }

  let changed = state.hydratedAt === null;
  const nextActiveIds = new Set<string>();
  for (const key of Object.keys(unwrapped)) {
    const sid = key.trim();
    if (sid) nextActiveIds.add(sid);
  }

  for (const sid of nextActiveIds) {
    const ses = ensureSessionState(state, sid);
    if (!ses.busy) {
      ses.busy = true;
      changed = true;
    }
  }

  for (const [sid, ses] of state.sessions.entries()) {
    if (nextActiveIds.has(sid)) continue;
    const latestLiveStart = Math.max(
      ses.lastTurnStartedAt ?? 0,
      ...Array.from(ses.pendingPermissions.values()),
    );
    if (latestLiveStart > snapshotTakenAt) {
      if (ses.busy) {
        nextActiveIds.add(sid);
      }
      continue;
    }
    if (ses.busy || ses.pendingPermissions.size > 0 || ses.idleAt === null) {
      ses.busy = false;
      ses.idleAt = Math.max(ses.idleAt ?? 0, snapshotTakenAt);
      ses.pendingPermissions.clear();
      changed = true;
    }
  }

  if (
    state.activeSessionIds.size !== nextActiveIds.size ||
    Array.from(nextActiveIds).some((id) => !state.activeSessionIds.has(id))
  ) {
    changed = true;
  }

  state.activeSessionIds = nextActiveIds;
  state.hydratedAt = Math.max(state.hydratedAt ?? 0, snapshotTakenAt);
  return { changed };
};

export const recordObservedAllowVerdict = (
  state: OpenCodeTrackerState,
  sessionID: string,
  timestamp: number,
): void => {
  const sid = sessionID.trim();
  if (!sid || !Number.isFinite(timestamp) || timestamp <= 0) return;
  const existing = state.sessions.get(sid);
  if (existing && existing.lastAllowAt !== null && existing.lastAllowAt >= timestamp) {
    return;
  }
  const ses = ensureSessionState(state, sid);
  ses.lastAllowAt = Math.max(ses.lastAllowAt ?? 0, timestamp);
};

export const recordObservedRuntimeVerdict = (
  state: OpenCodeTrackerState,
  verdict: RuntimeLastVerdict,
): void => {
  const sid = verdict.sessionID?.trim();
  if (!sid || !Number.isFinite(verdict.timestamp) || verdict.timestamp <= 0) return;
  const ses = ensureSessionState(state, sid);
  if (!ses.lastRuntimeVerdict || verdict.timestamp >= ses.lastRuntimeVerdict.timestamp) {
    ses.lastRuntimeVerdict = { ...verdict, sessionID: sid };
  }
  if (verdict.verdict === "ALLOW") {
    ses.lastAllowAt = Math.max(ses.lastAllowAt ?? 0, verdict.timestamp);
  }
};

export const resolveEffectiveSessionVerdict = (
  sessionID: string,
  newestDbEval: NormalizedEvalEntry | undefined,
  runtimes: readonly LiveRuntimeState[],
  trackerState?: OpenCodeTrackerState,
): EffectiveSessionVerdict | null => {
  let newestRuntime: RuntimeLastVerdict | undefined;
  const considerRuntime = (lv: RuntimeLastVerdict | null | undefined): void => {
    if (!lv || lv.sessionID?.trim() !== sessionID) return;
    if (!newestRuntime || lv.timestamp >= newestRuntime.timestamp) {
      newestRuntime = lv;
    }
  };

  const trackedLv = trackerState?.sessions.get(sessionID)?.lastRuntimeVerdict;
  considerRuntime(trackedLv);
  for (const rt of runtimes) {
    considerRuntime(rt.lastVerdict);
  }

  if (!newestDbEval && !newestRuntime) {
    return null;
  }
  if (!newestDbEval && newestRuntime) {
    return {
      sessionID,
      timestamp: newestRuntime.timestamp,
      startedAt: newestRuntime.timestamp,
      durationMs: newestRuntime.durationMs ?? 0,
      verdict: newestRuntime.verdict,
      toolName: newestRuntime.toolName,
      commandString: newestRuntime.commandString,
      fromRuntimeOnly: true,
    };
  }

  const dbEval = newestDbEval!;
  const dbCompletedAt = evalCompletedAt(dbEval);
  if (!newestRuntime) {
    return {
      id: dbEval.id,
      ...(dbEval.actionId ? { actionId: dbEval.actionId } : {}),
      sessionID,
      timestamp: dbCompletedAt,
      startedAt: dbEval.timestamp,
      durationMs: dbEval.durationMs,
      verdict: dbEval.verdict,
      toolName: dbEval.toolName,
      commandString: dbEval.commandPreview || dbEval.commandString,
    };
  }

  if (
    newestRuntime.verdict === dbEval.verdict &&
    newestRuntime.timestamp >= dbEval.timestamp &&
    newestRuntime.timestamp <= dbCompletedAt + 10_000
  ) {
    return {
      id: dbEval.id,
      ...(dbEval.actionId ? { actionId: dbEval.actionId } : {}),
      sessionID,
      timestamp: Math.max(dbCompletedAt, newestRuntime.timestamp),
      startedAt: dbEval.timestamp,
      durationMs: dbEval.durationMs,
      verdict: dbEval.verdict,
      toolName: dbEval.toolName,
      commandString: dbEval.commandPreview || dbEval.commandString,
    };
  }

  const runtimeIsNewer =
    newestRuntime.timestamp > dbCompletedAt ||
    (newestRuntime.timestamp >= dbCompletedAt && newestRuntime.verdict !== dbEval.verdict);

  if (runtimeIsNewer) {
    return {
      sessionID,
      timestamp: newestRuntime.timestamp,
      startedAt: newestRuntime.timestamp,
      durationMs: newestRuntime.durationMs ?? 0,
      verdict: newestRuntime.verdict,
      toolName: newestRuntime.toolName,
      commandString: newestRuntime.commandString,
      fromRuntimeOnly: true,
    };
  }

  return {
    id: dbEval.id,
    ...(dbEval.actionId ? { actionId: dbEval.actionId } : {}),
    sessionID,
    timestamp: dbCompletedAt,
    startedAt: dbEval.timestamp,
    durationMs: dbEval.durationMs,
    verdict: dbEval.verdict,
    toolName: dbEval.toolName,
    commandString: dbEval.commandPreview || dbEval.commandString,
  };
};

export const applyOpenCodeWireEvent = (
  state: OpenCodeTrackerState,
  rawPayload: unknown,
  now: number = Date.now(),
): { changed: boolean; shouldSyncMarks: boolean } => {
  if (!isRecord(rawPayload)) {
    return { changed: false, shouldSyncMarks: false };
  }

  const envelope =
    isRecord(rawPayload.payload) && typeof rawPayload.payload.type === "string"
      ? rawPayload.payload
      : rawPayload;

  const type = trimmed(envelope.type);
  if (!type) {
    return { changed: false, shouldSyncMarks: false };
  }

  const eventAt = finiteNumber(envelope.created) ?? now;

  const data = isRecord(envelope.properties)
    ? envelope.properties
    : isRecord(envelope.data)
      ? envelope.data
      : {};

  const infoObj = isRecord(data.info) ? data.info : null;
  const formObj = isRecord(data.form) ? data.form : null;
  const sessionID =
    trimmed(data.sessionID) ||
    trimmed(data.sessionId) ||
    (formObj ? trimmed(formObj.sessionID) : "") ||
    (infoObj ? trimmed(infoObj.sessionID) || trimmed(infoObj.id) : "");

  if (!sessionID) {
    return { changed: false, shouldSyncMarks: false };
  }

  switch (type) {
    case "permission.asked":
    case "permission.v2.asked": {
      const ses = ensureSessionState(state, sessionID);
      const requestID = trimmed(data.id) || trimmed(data.requestID);
      ses.busy = true;
      state.activeSessionIds.add(sessionID);
      if (requestID) {
        ses.pendingPermissions.set(requestID, eventAt);
        ses.resolvedPermissions.delete(requestID);
      }
      return { changed: true, shouldSyncMarks: false };
    }

    case "permission.replied":
    case "permission.v2.replied": {
      const ses = ensureSessionState(state, sessionID);
      const requestID = trimmed(data.requestID) || trimmed(data.id);
      const reply = trimmed(data.reply) || trimmed(data.decision) || undefined;
      if (requestID) {
        ses.pendingPermissions.delete(requestID);
        recordResolvedPermission(ses, requestID, eventAt, reply);
      } else {
        ses.pendingPermissions.clear();
      }
      ses.lastPermissionRepliedAt = Math.max(ses.lastPermissionRepliedAt ?? 0, eventAt);
      return { changed: true, shouldSyncMarks: true };
    }

    case "session.execution.started": {
      const ses = ensureSessionState(state, sessionID);
      ses.busy = true;
      ses.lastTurnStartedAt = Math.max(ses.lastTurnStartedAt ?? 0, eventAt);
      state.activeSessionIds.add(sessionID);
      return { changed: true, shouldSyncMarks: true };
    }

    case "session.step.started": {
      const ses = ensureSessionState(state, sessionID);
      ses.busy = true;
      state.activeSessionIds.add(sessionID);
      let clearedAny = false;
      for (const [reqId, askedAt] of ses.pendingPermissions.entries()) {
        if (askedAt < eventAt) {
          ses.pendingPermissions.delete(reqId);
          recordResolvedPermission(ses, reqId, eventAt);
          clearedAny = true;
        }
      }
      if (clearedAny) {
        ses.lastPermissionRepliedAt = Math.max(ses.lastPermissionRepliedAt ?? 0, eventAt);
      }
      return { changed: true, shouldSyncMarks: clearedAny };
    }

    case "session.retry.scheduled": {
      const ses = ensureSessionState(state, sessionID);
      ses.busy = true;
      state.activeSessionIds.add(sessionID);
      return { changed: true, shouldSyncMarks: false };
    }

    case "session.status": {
      const st = isRecord(data.status) ? data.status : null;
      const stType =
        typeof data.status === "string"
          ? data.status.trim()
          : st
            ? trimmed(st.type)
            : trimmed(data.type);
      if (stType === "busy") {
        const ses = ensureSessionState(state, sessionID);
        const wasBusy = ses.busy;
        ses.busy = true;
        state.activeSessionIds.add(sessionID);
        if (!wasBusy && (ses.idleAt !== null || state.hydratedAt !== null)) {
          ses.lastTurnStartedAt = Math.max(ses.lastTurnStartedAt ?? 0, eventAt);
          return { changed: true, shouldSyncMarks: true };
        }
        return { changed: !wasBusy, shouldSyncMarks: false };
      }
      if (stType === "retry") {
        const ses = ensureSessionState(state, sessionID);
        ses.busy = true;
        state.activeSessionIds.add(sessionID);
        return { changed: true, shouldSyncMarks: false };
      }
      if (stType === "idle") {
        const ses = ensureSessionState(state, sessionID);
        ses.busy = false;
        ses.idleAt = Math.max(ses.idleAt ?? 0, eventAt);
        ses.pendingPermissions.clear();
        state.activeSessionIds.delete(sessionID);
        return { changed: true, shouldSyncMarks: true };
      }
      return { changed: false, shouldSyncMarks: false };
    }

    case "session.execution.interrupted": {
      if (trimmed(data.reason) === "shutdown") {
        return { changed: false, shouldSyncMarks: false };
      }
      const ses = ensureSessionState(state, sessionID);
      ses.busy = false;
      ses.idleAt = Math.max(ses.idleAt ?? 0, eventAt);
      ses.pendingPermissions.clear();
      state.activeSessionIds.delete(sessionID);
      return { changed: true, shouldSyncMarks: true };
    }

    case "session.idle":
    case "session.execution.succeeded":
    case "session.execution.failed":
    case "session.error": {
      const ses = ensureSessionState(state, sessionID);
      ses.busy = false;
      ses.idleAt = Math.max(ses.idleAt ?? 0, eventAt);
      ses.pendingPermissions.clear();
      state.activeSessionIds.delete(sessionID);
      return { changed: true, shouldSyncMarks: true };
    }

    case "session.archived":
    case "session.deleted": {
      const ses = ensureSessionState(state, sessionID);
      ses.busy = false;
      ses.idleAt = Math.max(ses.idleAt ?? 0, eventAt);
      ses.clearedBeforeAt = Math.max(ses.clearedBeforeAt ?? 0, eventAt);
      ses.pendingPermissions.clear();
      state.activeSessionIds.delete(sessionID);
      return { changed: true, shouldSyncMarks: true };
    }

    case "openchamber:session-archived": {
      const archivedAt = finiteNumber(data.archivedAt);
      if (archivedAt === null) {
        return { changed: false, shouldSyncMarks: false };
      }
      const ses = ensureSessionState(state, sessionID);
      ses.busy = false;
      ses.idleAt = Math.max(ses.idleAt ?? 0, eventAt);
      ses.clearedBeforeAt = Math.max(ses.clearedBeforeAt ?? 0, eventAt);
      ses.pendingPermissions.clear();
      state.activeSessionIds.delete(sessionID);
      return { changed: true, shouldSyncMarks: true };
    }

    case "session.updated": {
      const timeObj = infoObj && isRecord(infoObj.time) ? infoObj.time : null;
      const archivedAt = timeObj ? finiteNumber(timeObj.archived) : null;
      if (archivedAt === null) {
        return { changed: false, shouldSyncMarks: false };
      }
      const ses = ensureSessionState(state, sessionID);
      ses.busy = false;
      ses.idleAt = Math.max(ses.idleAt ?? 0, eventAt);
      ses.clearedBeforeAt = Math.max(ses.clearedBeforeAt ?? 0, eventAt);
      ses.pendingPermissions.clear();
      state.activeSessionIds.delete(sessionID);
      return { changed: true, shouldSyncMarks: true };
    }

    default:
      return { changed: false, shouldSyncMarks: false };
  }
};

export const isEvaluationActive = (
  candidate: VerdictMarkCandidate,
  trackerState?: OpenCodeTrackerState,
  now: number = Date.now(),
  staleWindowMs: number = DEFAULT_MARK_STALE_WINDOW_MS,
): boolean => {
  if (candidate.verdict === "ALLOW") return false;
  if (!Number.isFinite(candidate.timestamp) || now - candidate.timestamp > staleWindowMs) {
    return false;
  }

  const startedAt = candidate.startedAt ?? candidate.timestamp;
  const live = trackerState?.sessions.get(candidate.sessionID);
  const matchesPending = Boolean(
    live &&
      ((candidate.id && live.pendingPermissions.has(candidate.id)) ||
        (candidate.actionId && live.pendingPermissions.has(candidate.actionId))),
  );
  const matchesResolved = Boolean(
    live &&
      ((candidate.id && live.resolvedPermissions.has(candidate.id)) ||
        (candidate.actionId && live.resolvedPermissions.has(candidate.actionId))),
  );

  if (live) {
    if (live.clearedBeforeAt !== null && live.clearedBeforeAt >= startedAt) {
      return false;
    }
    if (live.lastTurnStartedAt !== null && live.lastTurnStartedAt > candidate.timestamp) {
      return false;
    }
    const isExactOpenUnsure = candidate.verdict === "UNSURE" && matchesPending;
    if (!isExactOpenUnsure && live.lastAllowAt !== null && live.lastAllowAt >= candidate.timestamp) {
      return false;
    }
  }

  if (candidate.verdict === "UNSURE") {
    if (matchesResolved) {
      return false;
    }
    if (live && live.pendingPermissions.size === 0) {
      if (
        live.lastPermissionRepliedAt !== null &&
        live.lastPermissionRepliedAt >= candidate.timestamp
      ) {
        return false;
      }
      if (live.idleAt !== null && live.idleAt >= startedAt) {
        return false;
      }
    }
    if (
      trackerState &&
      trackerState.hydratedAt !== null &&
      trackerState.hydratedAt > startedAt &&
      !trackerState.activeSessionIds.has(candidate.sessionID) &&
      !live?.busy &&
      (live?.pendingPermissions.size ?? 0) === 0
    ) {
      return false;
    }
  }

  return true;
};

export const countOpenUnsurePermissions = (
  sessionID: string,
  evaluations: readonly NormalizedEvalEntry[],
  trackerState?: OpenCodeTrackerState,
  now: number = Date.now(),
  staleWindowMs: number = DEFAULT_MARK_STALE_WINDOW_MS,
): number => {
  const live = trackerState?.sessions.get(sessionID);
  if (!live || live.pendingPermissions.size === 0) return 0;
  let count = 0;
  for (const entry of evaluations) {
    if (entry.sessionID !== sessionID) continue;
    if (entry.verdict !== "UNSURE") continue;
    const completedAt = evalCompletedAt(entry);
    if (now - completedAt > staleWindowMs) continue;
    const isOpen =
      live.pendingPermissions.has(entry.id) ||
      (entry.actionId ? live.pendingPermissions.has(entry.actionId) : false);
    if (!isOpen) continue;
    if (
      isEvaluationActive(
        {
          id: entry.id,
          ...(entry.actionId ? { actionId: entry.actionId } : {}),
          sessionID,
          timestamp: completedAt,
          startedAt: entry.timestamp,
          verdict: entry.verdict,
        },
        trackerState,
        now,
        staleWindowMs,
      )
    ) {
      count += 1;
    }
  }
  return count;
};

export const hasOpenUnsurePermission = (
  sessionID: string,
  evaluations: readonly NormalizedEvalEntry[],
  trackerState?: OpenCodeTrackerState,
  now: number = Date.now(),
  staleWindowMs: number = DEFAULT_MARK_STALE_WINDOW_MS,
): boolean => countOpenUnsurePermissions(sessionID, evaluations, trackerState, now, staleWindowMs) > 0;

export const isInFlightItemResolved = (
  item: RuntimeInFlightItem,
  trackerState?: OpenCodeTrackerState,
): boolean => {
  if (!trackerState || !item.sessionID) return false;
  const live = trackerState.sessions.get(item.sessionID);
  if (
    trackerState.hydratedAt !== null &&
    (item.startedAt === undefined || trackerState.hydratedAt > item.startedAt) &&
    !trackerState.activeSessionIds.has(item.sessionID) &&
    !live?.busy &&
    (live?.pendingPermissions.size ?? 0) === 0
  ) {
    return true;
  }
  if (!live) return false;
  if (item.id && live.resolvedPermissions.has(item.id)) {
    return true;
  }
  if (live.clearedBeforeAt !== null && live.clearedBeforeAt >= (item.startedAt ?? 0)) {
    return true;
  }
  if (live.pendingPermissions.size === 0) {
    if (live.idleAt !== null && (item.startedAt === undefined || live.idleAt >= item.startedAt)) {
      return true;
    }
    if (
      live.lastPermissionRepliedAt !== null &&
      item.startedAt !== undefined &&
      live.lastPermissionRepliedAt >= item.startedAt
    ) {
      return true;
    }
  }
  return false;
};

export interface OpenCodeEventWatcherOptions {
  opencodeUrl: string;
  token: string;
  state: OpenCodeTrackerState;
  onMarksInvalidated: () => void;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export interface OpenCodeEventWatcherHandle {
  ready: Promise<void>;
  stop: () => void;
}

const waitAbortable = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    timer.unref?.();
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });

export const startOpenCodeEventWatcher = (
  options: OpenCodeEventWatcherOptions,
): OpenCodeEventWatcherHandle => {
  const controller = new AbortController();
  const baseUrl = options.opencodeUrl.replace(/\/+$/, "");
  const fetchFn = options.fetchImpl ?? fetch;
  const nowFn = options.now ?? Date.now;

  const hydrateActive = async (): Promise<void> => {
    if (controller.signal.aborted) return;
    const snapshotTakenAt = nowFn();
    try {
      const res = await fetchFn(`${baseUrl}/api/session/active`, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${options.token}`,
        },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(ACTIVE_POLL_TIMEOUT_MS)]),
      });
      if (!res.ok) return;
      const body: unknown = await res.json().catch(() => null);
      const { changed } = applyActiveSessionsSnapshot(
        options.state,
        body,
        nowFn(),
        snapshotTakenAt,
      );
      if (changed) {
        options.onMarksInvalidated();
      }
    } catch {
      // Transient OpenCode unavailability is retried on next SSE reconnect
    }
  };

  const loop = async (): Promise<void> => {
    let backoffMs = SSE_BACKOFF_MIN_MS;
    let attempt = 0;

    while (!controller.signal.aborted) {
      let cleanStreamEnd = false;
      let streamEstablished = false;
      const currentAttempt = attempt;
      attempt += 1;
      try {
        const res = await fetchFn(`${baseUrl}/api/event`, {
          headers: {
            Accept: "text/event-stream",
            Authorization: `Bearer ${options.token}`,
          },
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          options.state.sseConnected = false;
          await waitAbortable(backoffMs, controller.signal);
          backoffMs = Math.min(backoffMs * 2, SSE_BACKOFF_MAX_MS);
          continue;
        }

        streamEstablished = true;
        options.state.sseConnected = true;
        backoffMs = SSE_BACKOFF_MIN_MS;

        // Reconcile active sessions on reconnect (attempt > 0) so missed idle/reply transitions clear stale marks
        if (currentAttempt > 0) {
          void hydrateActive();
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let dataLines: string[] = [];

        const flushFrame = (): void => {
          if (dataLines.length === 0) return;
          const payloadText = dataLines.join("\n");
          dataLines = [];
          try {
            const parsed: unknown = JSON.parse(payloadText);
            const result = applyOpenCodeWireEvent(options.state, parsed, nowFn());
            if (result.shouldSyncMarks) {
              options.onMarksInvalidated();
            }
          } catch {
            // Ignore malformed SSE event payload
          }
        };

        while (!controller.signal.aborted) {
          const { value, done } = await reader.read();
          if (done) {
            flushFrame();
            cleanStreamEnd = true;
            break;
          }
          buffer += decoder.decode(value, { stream: true });

          let newlineIdx = buffer.indexOf("\n");
          while (newlineIdx !== -1) {
            const rawLine = buffer.slice(0, newlineIdx).replace(/\r$/, "");
            buffer = buffer.slice(newlineIdx + 1);

            if (rawLine === "") {
              flushFrame();
            } else if (rawLine.startsWith("data:")) {
              dataLines.push(rawLine.slice(5).trimStart());
            }

            newlineIdx = buffer.indexOf("\n");
          }
        }
      } catch {
        // Reconnect after delay or backoff
      } finally {
        options.state.sseConnected = false;
      }

      if (controller.signal.aborted) break;
      if (cleanStreamEnd || streamEstablished) {
        await waitAbortable(SSE_RECONNECT_CLEAN_DELAY_MS, controller.signal);
      } else {
        await waitAbortable(backoffMs, controller.signal);
        backoffMs = Math.min(backoffMs * 2, SSE_BACKOFF_MAX_MS);
      }
    }
  };

  const initialHydration = hydrateActive();
  void loop();

  return {
    ready: initialHydration,
    stop: () => {
      controller.abort();
    },
  };
};
