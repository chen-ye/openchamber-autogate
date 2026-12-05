// service/main.ts
import http from "node:http";
import path2 from "node:path";
import { fileURLToPath } from "node:url";
// node_modules/@openchamber/sdk/dist/scrollbar-style.js
var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
function installGuestScrollbarActivity(doc) {
  const root = doc.documentElement;
  if (root.hasAttribute("data-oc-scrollbar-activity"))
    return;
  root.setAttribute("data-oc-scrollbar-activity", "");
  const timers = new WeakMap;
  doc.addEventListener("scroll", (event) => {
    const target = event.target === doc ? root : event.target;
    if (!(target instanceof Element))
      return;
    if (!target.hasAttribute("data-oc-scrolling"))
      target.setAttribute("data-oc-scrolling", "");
    const pending = timers.get(target);
    if (pending !== undefined)
      clearTimeout(pending);
    timers.set(target, setTimeout(() => {
      timers.delete(target);
      target.removeAttribute("data-oc-scrolling");
    }, 1000));
  }, { capture: true, passive: true });
}
var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;
// node_modules/@openchamber/sdk/dist/manifest.js
var GUEST_PROVIDER_LOGO_BYTES_MAX = 1024 * 1024;
var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);
// node_modules/@openchamber/sdk/dist/session-events.js
var GUEST_SESSION_EVENT_TYPES = [
  "turn-finished",
  "turn-failed",
  "permission-asked",
  "question-asked",
  "turn-started",
  "session-created",
  "session-archived",
  "session-deleted"
];
var SESSION_EVENTS_IDLE_MS = 10 * 60000;
var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);
// node_modules/@openchamber/sdk/dist/service-host.js
var SERVICE_HOST_PATH = "/service/call";
var OPENCHAMBER_HOST_CALLBACK_URL_ENV = "OPENCHAMBER_HOST_CALLBACK_URL";
var SERVICE_HOST_TIMEOUT_MS = 30000;
var SERVICE_SCHEDULE_IDLE_MS = 10 * 60000;
var MENTIONS_IDLE_MS = 10 * 60000;
class ServiceHostError extends Error {
  code;
  status;
  constructor(message, code, status) {
    super(message);
    this.name = "ServiceHostError";
    this.code = code;
    this.status = status;
  }
}
var createServiceHost = ({ env }) => {
  const call = async (method, input) => {
    const base = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV];
    const token = env.OPENCHAMBER_SERVICE_TOKEN;
    if (!base || !token)
      throw new ServiceHostError("This service was not started by OpenChamber.", "HOST_UNAVAILABLE", 0);
    let response;
    try {
      response = await fetch(`${base.replace(/\/+$/, "")}${SERVICE_HOST_PATH}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ method, input }),
        signal: AbortSignal.timeout(SERVICE_HOST_TIMEOUT_MS)
      });
    } catch {
      throw new ServiceHostError("OpenChamber did not answer.", "HOST_UNAVAILABLE", 0);
    }
    const body = await response.json().catch(() => null);
    if (response.ok && body?.result !== undefined)
      return body.result;
    throw new ServiceHostError(body?.error?.message ?? `OpenChamber answered HTTP ${response.status}.`, body?.error?.code ?? "HOST_UNAVAILABLE", response.status);
  };
  return {
    sessions: {
      start: (input) => call("sessions.start", input),
      send: (sessionId, prompt) => call("sessions.send", { sessionId, prompt }),
      retry: (sessionId) => call("sessions.retry", { sessionId }),
      status: (sessionId) => call("sessions.status", { sessionId }),
      lastReply: (sessionId) => call("sessions.lastReply", { sessionId }),
      stop: (sessionId) => call("sessions.stop", { sessionId }),
      answerPermission: (sessionId, requestId, answer) => call("sessions.answerPermission", { sessionId, requestId, ...answer }),
      answerForm: (sessionId, formId, values, message) => call("sessions.answerForm", { sessionId, formId, values, ...message === undefined ? {} : { message } })
    },
    setInstructions: (directory, text) => call("instructions.set", { directory, text }),
    emit: (topic, data) => call("panels.emit", { topic, data }),
    readSettings: () => call("settings.read", {}).then(({ settings }) => settings),
    needsConfiguration: (message) => call("status.set", { needsConfiguration: message }),
    setMark: (target, mark) => call("marks.set", { target, mark }),
    providerAccounts: {
      list: () => call("providerAccounts.list", {}).then(({ providers }) => providers),
      activate: (input) => call("providerAccounts.activate", input)
    }
  };
};
// node_modules/@openchamber/sdk/dist/file-editor.js
var patternExpressions = new Map;
// node_modules/@openchamber/sdk/dist/contract.js
var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
var GUEST_GENERATE_LATE_KEEP_MS = 60 * 60000;
var HOST_REQUEST_ERROR_CODES = [
  "HOST_UNAVAILABLE",
  "HOST_TIMEOUT",
  "HOST_REJECTED",
  "DISCONNECTED",
  "DISABLED",
  "BAD_PATH",
  "NO_INTEGRATION",
  "NO_SERVICE",
  "SERVICE_FAILED",
  "REQUEST_FAILED",
  "RESPONSE_TOO_LARGE",
  "NO_SESSION",
  "SESSION_BUSY",
  "NOT_GRANTED",
  "NO_DIRECTORY",
  "NOT_FOUND",
  "FILE_TOO_LARGE",
  "DENIED",
  "NO_MODEL",
  "MODEL_FAILED",
  "UNSUPPORTED"
];
var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);
var HOST_PUSH_TYPES = new Set([
  "workspace",
  "shells",
  "ready",
  "directory",
  "session",
  "connection",
  "settings",
  "session-lifecycle",
  "item",
  "resolve",
  "action",
  "service-event",
  "status-control-event",
  "popover-closed",
  "file-open",
  "file-snapshot",
  "file-saved",
  "generate-late",
  "microphone-audio",
  "microphone-ended"
]);
// node_modules/@openchamber/sdk/dist/service-providers.js
var BROWSER_CONTROL_ACTIONS = [
  "browser.open",
  "browser.snapshot",
  "browser.click",
  "browser.type",
  "browser.select",
  "browser.scroll",
  "browser.back",
  "browser.forward",
  "browser.inspect",
  "browser.capture",
  "browser.resize",
  "browser.close"
];
var BROWSER_PROVIDER_IDLE_MS = 10 * 60000;
var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 60000;
var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 60000;
var TRACKER_PROVIDER_IDLE_MS = 10 * 60000;
var QUOTA_PROVIDER_IDLE_MS = 10 * 60000;
// node_modules/@openchamber/sdk/dist/service-surface.js
var SURFACE_CONTROLLERS = ["none", "agent", "user"];
var CONTROLLERS = new Set(SURFACE_CONTROLLERS);
// service/autogate-store.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { zstdDecompressSync } from "node:zlib";

// service/opencode-tracker.ts
var DEFAULT_MARK_STALE_WINDOW_MS = 15 * 60 * 1000;
var MAX_TRACKED_SESSIONS = 500;
var MAX_RESOLVED_PERMISSIONS_PER_SESSION = 200;
var ACTIVE_POLL_TIMEOUT_MS = 5000;
var SSE_RECONNECT_CLEAN_DELAY_MS = 250;
var SSE_BACKOFF_MIN_MS = 1000;
var SSE_BACKOFF_MAX_MS = 15000;
var isRecord = (val) => typeof val === "object" && val !== null && !Array.isArray(val);
var trimmed = (val) => typeof val === "string" ? val.trim() : "";
var finiteNumber = (val) => typeof val === "number" && Number.isFinite(val) ? val : null;
var evalCompletedAt = (entry) => entry.timestamp + Math.max(0, Number.isFinite(entry.durationMs) ? entry.durationMs : 0);
var createOpenCodeTrackerState = () => ({
  sessions: new Map,
  hydratedAt: null,
  sseConnected: false,
  activeSessionIds: new Set
});
var createSessionState = (sessionID) => ({
  sessionID,
  busy: false,
  lastTurnStartedAt: null,
  idleAt: null,
  lastPermissionRepliedAt: null,
  lastAllowAt: null,
  lastRuntimeVerdict: null,
  clearedBeforeAt: null,
  pendingPermissions: new Map,
  resolvedPermissions: new Map
});
var evictOldestIdleSessionIfNeeded = (state) => {
  if (state.sessions.size < MAX_TRACKED_SESSIONS)
    return;
  let candidateId = null;
  let candidateActivity = Infinity;
  for (const [id, ses] of state.sessions.entries()) {
    if (ses.busy || ses.pendingPermissions.size > 0)
      continue;
    const activity = Math.max(ses.lastTurnStartedAt ?? 0, ses.idleAt ?? 0, ses.lastPermissionRepliedAt ?? 0, ses.lastAllowAt ?? 0, ses.lastRuntimeVerdict?.timestamp ?? 0, ses.clearedBeforeAt ?? 0);
    if (activity < candidateActivity) {
      candidateActivity = activity;
      candidateId = id;
    }
  }
  if (candidateId) {
    state.sessions.delete(candidateId);
  }
};
var ensureSessionState = (state, sessionID) => {
  const existing = state.sessions.get(sessionID);
  if (existing)
    return existing;
  evictOldestIdleSessionIfNeeded(state);
  const created = createSessionState(sessionID);
  state.sessions.set(sessionID, created);
  return created;
};
var recordResolvedPermission = (session, requestID, resolvedAt, reply) => {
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
    ...reply ? { reply } : {}
  });
};
var unwrapOpenCodePayload = (body) => {
  if (!isRecord(body))
    return body;
  return "data" in body && !("cursor" in body) ? body.data : body;
};
var applyActiveSessionsSnapshot = (state, rawBody, now = Date.now(), snapshotTakenAt = now) => {
  const unwrapped = unwrapOpenCodePayload(rawBody);
  if (!isRecord(unwrapped)) {
    return { changed: false };
  }
  let changed = state.hydratedAt === null;
  const nextActiveIds = new Set;
  for (const key of Object.keys(unwrapped)) {
    const sid = key.trim();
    if (sid)
      nextActiveIds.add(sid);
  }
  for (const sid of nextActiveIds) {
    const ses = ensureSessionState(state, sid);
    if (!ses.busy) {
      ses.busy = true;
      changed = true;
    }
  }
  for (const [sid, ses] of state.sessions.entries()) {
    if (nextActiveIds.has(sid))
      continue;
    const latestLiveStart = Math.max(ses.lastTurnStartedAt ?? 0, ...Array.from(ses.pendingPermissions.values()));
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
  if (state.activeSessionIds.size !== nextActiveIds.size || Array.from(nextActiveIds).some((id) => !state.activeSessionIds.has(id))) {
    changed = true;
  }
  state.activeSessionIds = nextActiveIds;
  state.hydratedAt = Math.max(state.hydratedAt ?? 0, snapshotTakenAt);
  return { changed };
};
var recordObservedAllowVerdict = (state, sessionID, timestamp) => {
  const sid = sessionID.trim();
  if (!sid || !Number.isFinite(timestamp) || timestamp <= 0)
    return;
  const existing = state.sessions.get(sid);
  if (existing && existing.lastAllowAt !== null && existing.lastAllowAt >= timestamp) {
    return;
  }
  const ses = ensureSessionState(state, sid);
  ses.lastAllowAt = Math.max(ses.lastAllowAt ?? 0, timestamp);
};
var recordObservedRuntimeVerdict = (state, verdict) => {
  const sid = verdict.sessionID?.trim();
  if (!sid || !Number.isFinite(verdict.timestamp) || verdict.timestamp <= 0)
    return;
  const ses = ensureSessionState(state, sid);
  if (!ses.lastRuntimeVerdict || verdict.timestamp >= ses.lastRuntimeVerdict.timestamp) {
    ses.lastRuntimeVerdict = { ...verdict, sessionID: sid };
  }
  if (verdict.verdict === "ALLOW") {
    ses.lastAllowAt = Math.max(ses.lastAllowAt ?? 0, verdict.timestamp);
  }
};
var resolveEffectiveSessionVerdict = (sessionID, newestDbEval, runtimes, trackerState) => {
  let newestRuntime;
  const considerRuntime = (lv) => {
    if (!lv || lv.sessionID?.trim() !== sessionID)
      return;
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
      fromRuntimeOnly: true
    };
  }
  const dbEval = newestDbEval;
  const dbCompletedAt = evalCompletedAt(dbEval);
  if (!newestRuntime) {
    return {
      id: dbEval.id,
      ...dbEval.actionId ? { actionId: dbEval.actionId } : {},
      sessionID,
      timestamp: dbCompletedAt,
      startedAt: dbEval.timestamp,
      durationMs: dbEval.durationMs,
      verdict: dbEval.verdict,
      toolName: dbEval.toolName,
      commandString: dbEval.commandPreview || dbEval.commandString
    };
  }
  if (newestRuntime.verdict === dbEval.verdict && newestRuntime.timestamp >= dbEval.timestamp && newestRuntime.timestamp <= dbCompletedAt + 1e4) {
    return {
      id: dbEval.id,
      ...dbEval.actionId ? { actionId: dbEval.actionId } : {},
      sessionID,
      timestamp: Math.max(dbCompletedAt, newestRuntime.timestamp),
      startedAt: dbEval.timestamp,
      durationMs: dbEval.durationMs,
      verdict: dbEval.verdict,
      toolName: dbEval.toolName,
      commandString: dbEval.commandPreview || dbEval.commandString
    };
  }
  const runtimeIsNewer = newestRuntime.timestamp > dbCompletedAt || newestRuntime.timestamp >= dbCompletedAt && newestRuntime.verdict !== dbEval.verdict;
  if (runtimeIsNewer) {
    return {
      sessionID,
      timestamp: newestRuntime.timestamp,
      startedAt: newestRuntime.timestamp,
      durationMs: newestRuntime.durationMs ?? 0,
      verdict: newestRuntime.verdict,
      toolName: newestRuntime.toolName,
      commandString: newestRuntime.commandString,
      fromRuntimeOnly: true
    };
  }
  return {
    id: dbEval.id,
    ...dbEval.actionId ? { actionId: dbEval.actionId } : {},
    sessionID,
    timestamp: dbCompletedAt,
    startedAt: dbEval.timestamp,
    durationMs: dbEval.durationMs,
    verdict: dbEval.verdict,
    toolName: dbEval.toolName,
    commandString: dbEval.commandPreview || dbEval.commandString
  };
};
var applyOpenCodeWireEvent = (state, rawPayload, now = Date.now()) => {
  if (!isRecord(rawPayload)) {
    return { changed: false, shouldSyncMarks: false };
  }
  const envelope = isRecord(rawPayload.payload) && typeof rawPayload.payload.type === "string" ? rawPayload.payload : rawPayload;
  const type = trimmed(envelope.type);
  if (!type) {
    return { changed: false, shouldSyncMarks: false };
  }
  const eventAt = finiteNumber(envelope.created) ?? now;
  const data = isRecord(envelope.properties) ? envelope.properties : isRecord(envelope.data) ? envelope.data : {};
  const infoObj = isRecord(data.info) ? data.info : null;
  const formObj = isRecord(data.form) ? data.form : null;
  const sessionID = trimmed(data.sessionID) || trimmed(data.sessionId) || (formObj ? trimmed(formObj.sessionID) : "") || (infoObj ? trimmed(infoObj.sessionID) || trimmed(infoObj.id) : "");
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
      const stType = typeof data.status === "string" ? data.status.trim() : st ? trimmed(st.type) : trimmed(data.type);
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
var isEvaluationActive = (candidate, trackerState, now = Date.now(), staleWindowMs = DEFAULT_MARK_STALE_WINDOW_MS) => {
  if (candidate.verdict === "ALLOW")
    return false;
  if (!Number.isFinite(candidate.timestamp) || now - candidate.timestamp > staleWindowMs) {
    return false;
  }
  const startedAt = candidate.startedAt ?? candidate.timestamp;
  const live = trackerState?.sessions.get(candidate.sessionID);
  const matchesPending = Boolean(live && (candidate.id && live.pendingPermissions.has(candidate.id) || candidate.actionId && live.pendingPermissions.has(candidate.actionId)));
  const matchesResolved = Boolean(live && (candidate.id && live.resolvedPermissions.has(candidate.id) || candidate.actionId && live.resolvedPermissions.has(candidate.actionId)));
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
      if (live.lastPermissionRepliedAt !== null && live.lastPermissionRepliedAt >= candidate.timestamp) {
        return false;
      }
      if (live.idleAt !== null && live.idleAt >= startedAt) {
        return false;
      }
    }
    if (trackerState && trackerState.hydratedAt !== null && trackerState.hydratedAt > startedAt && !trackerState.activeSessionIds.has(candidate.sessionID) && !live?.busy && (live?.pendingPermissions.size ?? 0) === 0) {
      return false;
    }
  }
  return true;
};
var countOpenUnsurePermissions = (sessionID, evaluations, trackerState, now = Date.now(), staleWindowMs = DEFAULT_MARK_STALE_WINDOW_MS) => {
  const live = trackerState?.sessions.get(sessionID);
  if (!live || live.pendingPermissions.size === 0)
    return 0;
  let count = 0;
  for (const entry of evaluations) {
    if (entry.sessionID !== sessionID)
      continue;
    if (entry.verdict !== "UNSURE")
      continue;
    const completedAt = evalCompletedAt(entry);
    if (now - completedAt > staleWindowMs)
      continue;
    const isOpen = live.pendingPermissions.has(entry.id) || (entry.actionId ? live.pendingPermissions.has(entry.actionId) : false);
    if (!isOpen)
      continue;
    if (isEvaluationActive({
      id: entry.id,
      ...entry.actionId ? { actionId: entry.actionId } : {},
      sessionID,
      timestamp: completedAt,
      startedAt: entry.timestamp,
      verdict: entry.verdict
    }, trackerState, now, staleWindowMs)) {
      count += 1;
    }
  }
  return count;
};
var hasOpenUnsurePermission = (sessionID, evaluations, trackerState, now = Date.now(), staleWindowMs = DEFAULT_MARK_STALE_WINDOW_MS) => countOpenUnsurePermissions(sessionID, evaluations, trackerState, now, staleWindowMs) > 0;
var isInFlightItemResolved = (item, trackerState) => {
  if (!trackerState || !item.sessionID)
    return false;
  const live = trackerState.sessions.get(item.sessionID);
  if (trackerState.hydratedAt !== null && (item.startedAt === undefined || trackerState.hydratedAt > item.startedAt) && !trackerState.activeSessionIds.has(item.sessionID) && !live?.busy && (live?.pendingPermissions.size ?? 0) === 0) {
    return true;
  }
  if (!live)
    return false;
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
    if (live.lastPermissionRepliedAt !== null && item.startedAt !== undefined && live.lastPermissionRepliedAt >= item.startedAt) {
      return true;
    }
  }
  return false;
};
var waitAbortable = (ms, signal) => new Promise((resolve) => {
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
var startOpenCodeEventWatcher = (options) => {
  const controller = new AbortController;
  const baseUrl = options.opencodeUrl.replace(/\/+$/, "");
  const fetchFn = options.fetchImpl ?? fetch;
  const nowFn = options.now ?? Date.now;
  const hydrateActive = async () => {
    if (controller.signal.aborted)
      return;
    const snapshotTakenAt = nowFn();
    try {
      const res = await fetchFn(`${baseUrl}/api/session/active`, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${options.token}`
        },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(ACTIVE_POLL_TIMEOUT_MS)])
      });
      if (!res.ok)
        return;
      const body = await res.json().catch(() => null);
      const { changed } = applyActiveSessionsSnapshot(options.state, body, nowFn(), snapshotTakenAt);
      if (changed) {
        options.onMarksInvalidated();
      }
    } catch {}
  };
  const loop = async () => {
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
            Authorization: `Bearer ${options.token}`
          },
          signal: controller.signal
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
        if (currentAttempt > 0) {
          hydrateActive();
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder;
        let buffer = "";
        let dataLines = [];
        const flushFrame = () => {
          if (dataLines.length === 0)
            return;
          const payloadText = dataLines.join(`
`);
          dataLines = [];
          try {
            const parsed = JSON.parse(payloadText);
            const result = applyOpenCodeWireEvent(options.state, parsed, nowFn());
            if (result.shouldSyncMarks) {
              options.onMarksInvalidated();
            }
          } catch {}
        };
        while (!controller.signal.aborted) {
          const { value, done } = await reader.read();
          if (done) {
            flushFrame();
            cleanStreamEnd = true;
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          let newlineIdx = buffer.indexOf(`
`);
          while (newlineIdx !== -1) {
            const rawLine = buffer.slice(0, newlineIdx).replace(/\r$/, "");
            buffer = buffer.slice(newlineIdx + 1);
            if (rawLine === "") {
              flushFrame();
            } else if (rawLine.startsWith("data:")) {
              dataLines.push(rawLine.slice(5).trimStart());
            }
            newlineIdx = buffer.indexOf(`
`);
          }
        }
      } catch {} finally {
        options.state.sseConnected = false;
      }
      if (controller.signal.aborted)
        break;
      if (cleanStreamEnd || streamEstablished) {
        await waitAbortable(SSE_RECONNECT_CLEAN_DELAY_MS, controller.signal);
      } else {
        await waitAbortable(backoffMs, controller.signal);
        backoffMs = Math.min(backoffMs * 2, SSE_BACKOFF_MAX_MS);
      }
    }
  };
  const initialHydration = hydrateActive();
  loop();
  return {
    ready: initialHydration,
    stop: () => {
      controller.abort();
    }
  };
};

// service/autogate-store.ts
var DEFAULT_SYSTEM_ONE_ENDPOINT = "http://127.0.0.1:4006/v1/systemone";
var DEFAULT_SYSTEM_ONE_MODEL = "gemini-decision-1";
var DEFAULT_SYSTEM_ONE_TIMEOUT_MS = 4000;
var DEFAULT_CLASSIFIER_MODEL = "google/gemini-3.5-flash-lite";
var DEFAULT_CLASSIFIER_TIMEOUT_MS = 45000;
var DEFAULT_CONSECUTIVE_BLOCK_THRESHOLD = 3;
var EVAL_MAX_ENTRIES = 200;
var EVAL_STORE_BUSY_TIMEOUT_MS = 5000;
var SYSTEM_ONE_HEALTH_TIMEOUT_MS = 800;
var SYSTEM_ONE_HEALTH_CACHE_TTL_MS = 3000;
var MARK_STALE_WINDOW_MS = DEFAULT_MARK_STALE_WINDOW_MS;
var MAX_S2_PAYLOAD_DECOMPRESSED_BYTES = 6 * 1024 * 1024;
var isRecord2 = (val) => typeof val === "object" && val !== null && !Array.isArray(val);
var getHomeDir = (env) => {
  const envHome = env.HOME?.trim();
  return envHome && envHome.length > 0 ? envHome : os.homedir();
};
var expandHomePath = (inputPath, env = process.env) => {
  if (inputPath.startsWith("~/")) {
    return path.join(getHomeDir(env), inputPath.slice(2));
  }
  if (inputPath === "~") {
    return getHomeDir(env);
  }
  return inputPath;
};
var resolveConfigPaths = (env = process.env) => {
  const explicitConfig = env.AUTOGATE_CONFIG?.trim();
  let configPath;
  let configDir;
  if (explicitConfig && explicitConfig.length > 0) {
    configPath = path.resolve(expandHomePath(explicitConfig, env));
    configDir = path.dirname(configPath);
  } else {
    const xdgConfigHome = env.XDG_CONFIG_HOME?.trim();
    if (xdgConfigHome && xdgConfigHome.length > 0) {
      configDir = path.resolve(expandHomePath(path.join(xdgConfigHome, "autogate"), env));
    } else {
      configDir = path.join(getHomeDir(env), ".config", "autogate");
    }
    configPath = path.join(configDir, "config.json");
  }
  return {
    configPath,
    configDir,
    runtimeDir: path.join(configDir, "runtime"),
    controlPath: path.join(configDir, "control.json")
  };
};
var parseBooleanLike = (val) => {
  if (typeof val === "boolean")
    return val;
  if (typeof val === "string") {
    const lower = val.toLowerCase().trim();
    if (lower === "true" || lower === "1" || lower === "on")
      return true;
    if (lower === "false" || lower === "0" || lower === "off")
      return false;
  }
  return;
};
var parsePositiveNum = (val, fallback) => {
  if (typeof val === "number" && Number.isFinite(val) && val > 0)
    return val;
  if (typeof val === "string" && val.trim().length > 0) {
    const parsed = Number(val.trim());
    if (Number.isFinite(parsed) && parsed > 0)
      return parsed;
  }
  return fallback;
};
var normalizeFallbackMode = (val) => {
  if (typeof val !== "string")
    return;
  const lower = val.toLowerCase().trim();
  if (lower === "native" || lower === "terminal" || lower === "desk")
    return "native";
  if (lower === "ntfy" || lower === "mobile" || lower === "remote")
    return "ntfy";
  return;
};
var normalizeExecutionMode = (val) => val === "cascade" ? "cascade" : "race";
var normalizeEvalSessionCleanup = (val, fallback = "export-and-delete") => {
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "export-and-delete")
      return "export-and-delete";
    if (lower === "archive")
      return "archive";
  }
  return fallback;
};
var normalizeVerdict = (val) => {
  if (typeof val !== "string")
    return null;
  const upper = val.toUpperCase().trim();
  if (upper === "ALLOW" || upper === "BLOCK" || upper === "UNSURE") {
    return upper;
  }
  return null;
};
var truncateText = (text, maxLen) => {
  const singleLine = text.replace(/\s+/g, " ").trim();
  if (singleLine.length <= maxLen)
    return singleLine;
  if (maxLen <= 1)
    return singleLine.slice(0, maxLen);
  return `${singleLine.slice(0, maxLen - 1)}…`;
};
var readJsonObjectSafe = (filePath) => {
  try {
    if (!fs.existsSync(filePath)) {
      return { exists: false, data: {} };
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return { exists: true, data: isRecord2(parsed) ? parsed : {} };
  } catch {
    return { exists: false, data: {} };
  }
};
var loadSanitizedConfig = (env = process.env) => {
  const paths = resolveConfigPaths(env);
  const { exists, data: raw } = readJsonObjectSafe(paths.configPath);
  const autoMode = parseBooleanLike(env.AUTOGATE_AUTO_MODE) ?? parseBooleanLike(env.OPENCODE_AUTO_MODE) ?? parseBooleanLike(raw.autoMode) ?? true;
  const ompObj = isRecord2(raw.omp) ? raw.omp : {};
  const reviewFallbackMode = normalizeFallbackMode(env.AUTOGATE_FALLBACK) ?? normalizeFallbackMode(raw.reviewFallbackMode) ?? normalizeFallbackMode(raw.fallbackMode) ?? normalizeFallbackMode(ompObj.reviewFallbackMode) ?? "ntfy";
  const classifierModel = typeof env.CLASSIFIER_MODEL === "string" && env.CLASSIFIER_MODEL.trim() || typeof raw.classifierModel === "string" && raw.classifierModel.trim() || DEFAULT_CLASSIFIER_MODEL;
  const classifierTimeout = parsePositiveNum(env.CLASSIFIER_TIMEOUT ?? raw.classifierTimeout, DEFAULT_CLASSIFIER_TIMEOUT_MS);
  const consecutiveBlockThreshold = Math.max(1, Math.floor(parsePositiveNum(env.CONSECUTIVE_BLOCK_THRESHOLD ?? raw.consecutiveBlockThreshold, DEFAULT_CONSECUTIVE_BLOCK_THRESHOLD)));
  const notifyOnVerdict = parseBooleanLike(env.AUTOGATE_NOTIFY_ON_VERDICT) ?? parseBooleanLike(raw.notifyOnVerdict) ?? true;
  const rawNtfyServer = typeof env.NTFY_SERVER === "string" && env.NTFY_SERVER.trim() || typeof raw.ntfyServer === "string" && raw.ntfyServer.trim() || "https://ntfy.sh";
  let ntfyServer = "https://ntfy.sh";
  try {
    ntfyServer = new URL(rawNtfyServer).toString().replace(/\/$/, "");
  } catch {
    ntfyServer = "https://ntfy.sh";
  }
  const ntfyTopic = typeof env.AUTOGATE_NTFY_TOPIC === "string" && env.AUTOGATE_NTFY_TOPIC.trim() || typeof env.NTFY_TOPIC === "string" && env.NTFY_TOPIC.trim() || typeof raw.ntfyTopic === "string" && raw.ntfyTopic.trim() || "autogate";
  const hasNtfyToken = Boolean(typeof env.NTFY_TOKEN === "string" && env.NTFY_TOKEN.trim() || typeof env.AUTOGATE_NTFY_TOKEN === "string" && env.AUTOGATE_NTFY_TOKEN.trim() || typeof raw.ntfyToken === "string" && raw.ntfyToken.trim());
  const opencodeObj = isRecord2(raw.opencode) ? raw.opencode : {};
  const rawEvalDb = nonEmptyString(env.AUTOGATE_EVAL_DB) ?? nonEmptyString(opencodeObj.evalDbFile) ?? nonEmptyString(raw.evalDbFile) ?? nonEmptyString(ompObj.evalDbFile) ?? "";
  const evalDbFile = rawEvalDb ? rawEvalDb === ":memory:" ? ":memory:" : path.resolve(expandHomePath(rawEvalDb, env)) : path.join(paths.configDir, "evals.db");
  const rawEvalSessionCleanup = nonEmptyString(env.AUTOGATE_EVAL_SESSION_CLEANUP) ?? nonEmptyString(opencodeObj.evalSessionCleanup) ?? nonEmptyString(raw.evalSessionCleanup);
  const evalSessionCleanup = normalizeEvalSessionCleanup(rawEvalSessionCleanup, "export-and-delete");
  const rawS1 = isRecord2(raw.systemOne) ? raw.systemOne : {};
  const s1Enabled = parseBooleanLike(env.AUTOGATE_SYSTEM_ONE_ENABLED) ?? parseBooleanLike(rawS1.enabled) ?? false;
  const s1Mode = normalizeExecutionMode(env.AUTOGATE_SYSTEM_ONE_MODE ?? rawS1.executionMode);
  const s1Endpoint = typeof env.AUTOGATE_SYSTEM_ONE_ENDPOINT === "string" && env.AUTOGATE_SYSTEM_ONE_ENDPOINT.trim() || typeof rawS1.endpoint === "string" && rawS1.endpoint.trim() || DEFAULT_SYSTEM_ONE_ENDPOINT;
  const s1Model = typeof env.AUTOGATE_SYSTEM_ONE_MODEL === "string" && env.AUTOGATE_SYSTEM_ONE_MODEL.trim() || typeof rawS1.model === "string" && rawS1.model.trim() || DEFAULT_SYSTEM_ONE_MODEL;
  const s1Timeout = parsePositiveNum(env.AUTOGATE_SYSTEM_ONE_TIMEOUT_MS ?? rawS1.timeoutMs, DEFAULT_SYSTEM_ONE_TIMEOUT_MS);
  const hasApiKey = Boolean(typeof env.AUTOGATE_SYSTEM_ONE_API_KEY === "string" && env.AUTOGATE_SYSTEM_ONE_API_KEY.trim() || typeof rawS1.apiKey === "string" && rawS1.apiKey.trim());
  return {
    configPath: paths.configPath,
    configDir: paths.configDir,
    configExists: exists,
    autoMode,
    reviewFallbackMode,
    classifierModel,
    classifierTimeout,
    consecutiveBlockThreshold,
    notifyOnVerdict,
    ntfyServer,
    ntfyTopic,
    hasNtfyToken,
    evalDbFile,
    evalSessionCleanup,
    systemOne: {
      enabled: s1Enabled,
      executionMode: s1Mode,
      endpoint: s1Endpoint,
      model: s1Model,
      timeoutMs: s1Timeout,
      hasApiKey
    }
  };
};
var atomicWriteJson = (filePath, payload) => {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(dir, `.${path.basename(filePath)}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2) + `
`, "utf8");
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch {}
    throw err;
  }
};
var updateConfigFile = (env, patch) => {
  const paths = resolveConfigPaths(env);
  let existing = {};
  if (fs.existsSync(paths.configPath)) {
    const rawText = fs.readFileSync(paths.configPath, "utf8").trim();
    if (rawText.length > 0) {
      const parsed = JSON.parse(rawText);
      if (!isRecord2(parsed)) {
        throw new Error("Existing AutoGate config.json is not a JSON object.");
      }
      existing = { ...parsed };
    }
  }
  if (typeof patch.autoMode === "boolean") {
    existing.autoMode = patch.autoMode;
  }
  if (patch.reviewFallbackMode === "native" || patch.reviewFallbackMode === "ntfy") {
    existing.reviewFallbackMode = patch.reviewFallbackMode;
  }
  if (patch.evalSessionCleanup === "export-and-delete" || patch.evalSessionCleanup === "archive") {
    existing.evalSessionCleanup = patch.evalSessionCleanup;
    if (isRecord2(existing.opencode) && "evalSessionCleanup" in existing.opencode) {
      existing.opencode = {
        ...existing.opencode,
        evalSessionCleanup: patch.evalSessionCleanup
      };
    }
  }
  atomicWriteJson(paths.configPath, existing);
  return loadSanitizedConfig(env);
};
var readControlResetAt = (env = process.env) => {
  const paths = resolveConfigPaths(env);
  const { exists, data } = readJsonObjectSafe(paths.controlPath);
  if (!exists)
    return null;
  const ts = data.resetCircuitBreakerAt;
  return typeof ts === "number" && Number.isFinite(ts) && ts > 0 ? ts : null;
};
var writeControlReset = (env = process.env, timestamp = Date.now()) => {
  const paths = resolveConfigPaths(env);
  const { exists, data } = readJsonObjectSafe(paths.controlPath);
  const next = exists ? { ...data } : {};
  next.resetCircuitBreakerAt = timestamp;
  atomicWriteJson(paths.controlPath, next);
  return timestamp;
};
var isPidAlive = (pid) => {
  if (typeof pid !== "number" || !Number.isInteger(pid) || pid <= 0) {
    return false;
  }
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    const code = err?.code;
    return code === "EPERM";
  }
};
var normalizeInFlightItem = (raw, idx, defaultWorkspaceRoot) => {
  if (!isRecord2(raw))
    return null;
  const id = typeof raw.id === "string" && raw.id.trim() || typeof raw.requestID === "string" && raw.requestID.trim() || `inflight-${idx}`;
  const sessionID = typeof raw.sessionID === "string" && raw.sessionID.trim() || typeof raw.sessionId === "string" && raw.sessionId.trim() || "";
  const toolName = typeof raw.toolName === "string" && raw.toolName.trim() || typeof raw.action === "string" && raw.action.trim() || "permission";
  const commandString = typeof raw.commandString === "string" && raw.commandString.trim() ? raw.commandString.trim() : typeof raw.command === "string" && raw.command.trim() ? raw.command.trim() : undefined;
  const workspaceRoot = typeof raw.workspaceRoot === "string" && raw.workspaceRoot.trim() ? raw.workspaceRoot.trim() : typeof raw.directory === "string" && raw.directory.trim() ? raw.directory.trim() : defaultWorkspaceRoot;
  const reason = typeof raw.reason === "string" && raw.reason.trim() ? raw.reason.trim() : undefined;
  const stage = typeof raw.stage === "string" && raw.stage.trim() ? raw.stage.trim() : undefined;
  const status = (typeof raw.status === "string" && raw.status.trim() ? raw.status.trim() : undefined) ?? stage;
  const awaitingReview = typeof raw.awaitingReview === "boolean" ? raw.awaitingReview : stage === "evaluating" || status === "evaluating" || status === "classifying" ? false : true;
  const startedAt = typeof raw.startedAt === "number" && Number.isFinite(raw.startedAt) ? raw.startedAt : undefined;
  return {
    id,
    sessionID,
    toolName,
    ...commandString ? { commandString } : {},
    ...workspaceRoot ? { workspaceRoot } : {},
    ...reason ? { reason } : {},
    awaitingReview,
    ...status ? { status } : {},
    ...startedAt !== undefined ? { startedAt } : {}
  };
};
var normalizeRuntimeLastVerdict = (raw) => {
  if (!isRecord2(raw))
    return null;
  const verdict = normalizeVerdict(raw.verdict);
  if (!verdict)
    return null;
  const timestamp = typeof raw.timestamp === "number" && Number.isFinite(raw.timestamp) ? raw.timestamp : typeof raw.timestamp === "string" && Number.isFinite(Date.parse(raw.timestamp)) ? Date.parse(raw.timestamp) : Date.now();
  return {
    timestamp,
    ...typeof raw.sessionID === "string" && raw.sessionID.trim() ? { sessionID: raw.sessionID.trim() } : {},
    ...typeof raw.toolName === "string" && raw.toolName.trim() ? { toolName: raw.toolName.trim() } : {},
    ...typeof raw.commandString === "string" && raw.commandString.trim() ? { commandString: raw.commandString.trim() } : {},
    verdict,
    ...typeof raw.reason === "string" && raw.reason.trim() ? { reason: raw.reason.trim() } : {},
    ...typeof raw.riskLevel === "string" && raw.riskLevel.trim() ? { riskLevel: raw.riskLevel.trim() } : typeof raw.risk_level === "string" && raw.risk_level.trim() ? { riskLevel: raw.risk_level.trim() } : {},
    ...typeof raw.durationMs === "number" && Number.isFinite(raw.durationMs) ? { durationMs: raw.durationMs } : {}
  };
};
var loadLiveRuntimes = (env = process.env, pidChecker = isPidAlive) => {
  const paths = resolveConfigPaths(env);
  if (!fs.existsSync(paths.runtimeDir))
    return [];
  let entries;
  try {
    entries = fs.readdirSync(paths.runtimeDir, { withFileTypes: true });
  } catch {
    return [];
  }
  const runtimes = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".json"))
      continue;
    const filePath = path.join(paths.runtimeDir, entry.name);
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch {
      continue;
    }
    if (!isRecord2(parsed) || !pidChecker(parsed.pid))
      continue;
    const pid = parsed.pid;
    const workspaceRoot = typeof parsed.workspaceRoot === "string" ? parsed.workspaceRoot.trim() : "";
    const inFlightRaw = Array.isArray(parsed.inFlight) ? parsed.inFlight : [];
    const inFlight = [];
    for (let i = 0;i < inFlightRaw.length; i += 1) {
      const item = normalizeInFlightItem(inFlightRaw[i], i, workspaceRoot);
      if (item)
        inFlight.push(item);
    }
    const consecutiveBlocks = typeof parsed.consecutiveBlocks === "number" && Number.isFinite(parsed.consecutiveBlocks) && parsed.consecutiveBlocks >= 0 ? Math.floor(parsed.consecutiveBlocks) : 0;
    const consecutiveBlockThreshold = Math.max(1, Math.floor(parsePositiveNum(parsed.consecutiveBlockThreshold, DEFAULT_CONSECUTIVE_BLOCK_THRESHOLD)));
    runtimes.push({
      version: typeof parsed.version === "number" ? parsed.version : 1,
      pid,
      workspaceRoot,
      startedAt: typeof parsed.startedAt === "number" && Number.isFinite(parsed.startedAt) ? parsed.startedAt : 0,
      updatedAt: typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt) ? parsed.updatedAt : 0,
      autoMode: typeof parsed.autoMode === "boolean" ? parsed.autoMode : true,
      reviewFallbackMode: normalizeFallbackMode(parsed.reviewFallbackMode) ?? "ntfy",
      remoteReviewEnabled: typeof parsed.remoteReviewEnabled === "boolean" ? parsed.remoteReviewEnabled : true,
      consecutiveBlocks,
      consecutiveBlockThreshold,
      classifierModel: typeof parsed.classifierModel === "string" && parsed.classifierModel.trim() ? parsed.classifierModel.trim() : DEFAULT_CLASSIFIER_MODEL,
      systemOneEnabled: typeof parsed.systemOneEnabled === "boolean" ? parsed.systemOneEnabled : false,
      systemOneMode: normalizeExecutionMode(parsed.systemOneMode),
      evalDbFile: typeof parsed.evalDbFile === "string" && parsed.evalDbFile.trim() ? parsed.evalDbFile.trim() === ":memory:" ? ":memory:" : path.resolve(expandHomePath(parsed.evalDbFile.trim(), env)) : "",
      evalSessionCleanup: normalizeEvalSessionCleanup(parsed.evalSessionCleanup, "export-and-delete"),
      inFlight,
      lastVerdict: normalizeRuntimeLastVerdict(parsed.lastVerdict)
    });
  }
  runtimes.sort((a, b) => b.updatedAt - a.updatedAt);
  return runtimes;
};
var formatCommandPreview = (rawCommand) => {
  const trimmed = rawCommand.trim();
  if (!trimmed)
    return "";
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const parts = parsed.filter((item) => typeof item === "string" && item.trim().length > 0).map((item) => item.trim());
        if (parts.length > 0) {
          return parts.join(" && ").replace(/\s+/g, " ");
        }
      }
    } catch {}
  }
  return trimmed.replace(/\s+/g, " ");
};
var normalizeCascadeTrace = (raw) => {
  if (!isRecord2(raw))
    return;
  const trace = {};
  if (typeof raw.mode === "string" && raw.mode.trim())
    trace.mode = raw.mode.trim();
  if (raw.winner === "system1" || raw.winner === "system2")
    trace.winner = raw.winner;
  if (typeof raw.escalationReason === "string" && raw.escalationReason.trim()) {
    trace.escalationReason = raw.escalationReason.trim();
  }
  if (typeof raw.s1LatencyMs === "number" && Number.isFinite(raw.s1LatencyMs)) {
    trace.s1LatencyMs = raw.s1LatencyMs;
  }
  if (typeof raw.s2LatencyMs === "number" && Number.isFinite(raw.s2LatencyMs)) {
    trace.s2LatencyMs = raw.s2LatencyMs;
  }
  if (typeof raw.s2Aborted === "boolean")
    trace.s2Aborted = raw.s2Aborted;
  if (isRecord2(raw.s1Probs)) {
    const probs = {};
    for (const [k, v] of Object.entries(raw.s1Probs)) {
      if (typeof v === "number" && Number.isFinite(v))
        probs[k] = v;
    }
    if (Object.keys(probs).length > 0)
      trace.s1Probs = probs;
  }
  if (typeof raw.inScopeScore === "number" && Number.isFinite(raw.inScopeScore)) {
    trace.inScopeScore = raw.inScopeScore;
  }
  if (typeof raw.injectionScore === "number" && Number.isFinite(raw.injectionScore)) {
    trace.injectionScore = raw.injectionScore;
  }
  return Object.keys(trace).length > 0 ? trace : undefined;
};
var nonEmptyString = (val) => {
  if (typeof val !== "string")
    return;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};
var finiteNumberOrNull = (val) => {
  if (typeof val === "number" && Number.isFinite(val))
    return val;
  if (typeof val === "bigint")
    return Number(val);
  return null;
};
var finiteIntOrNull = (val) => {
  const num = finiteNumberOrNull(val);
  return num !== null ? Math.trunc(num) : null;
};
var formatModelRef = (provider, modelId) => {
  const id = nonEmptyString(modelId);
  const prov = nonEmptyString(provider);
  if (!id)
    return;
  if (prov && !id.startsWith(`${prov}/`)) {
    return `${prov}/${id}`;
  }
  return id;
};
var parseCascadeJson = (raw, cascadeWinner, s2Aborted) => {
  let trace;
  if (typeof raw === "string" && raw.trim().length > 0) {
    try {
      const parsed = JSON.parse(raw);
      trace = normalizeCascadeTrace(parsed);
    } catch {
      trace = undefined;
    }
  }
  const winner = cascadeWinner === "system1" || cascadeWinner === "system2" ? cascadeWinner : undefined;
  if (trace) {
    if (!trace.winner && winner) {
      trace.winner = winner;
    }
    if (trace.s2Aborted === undefined && typeof s2Aborted === "number" && s2Aborted !== 0) {
      trace.s2Aborted = true;
    }
    return trace;
  }
  if (winner) {
    return {
      winner,
      ...typeof s2Aborted === "number" && s2Aborted !== 0 ? { s2Aborted: true } : {}
    };
  }
  return;
};
var isMissingS2TableError = (err) => {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes("no such table") && msg.includes("s2_sessions");
};
var isMissingPromptTemplateTableError = (err) => {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes("no such table") && msg.includes("prompt_templates");
};
var escapeSqlLikePattern = (term) => {
  const escaped = term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
  return `%${escaped}%`;
};
var openReadonlyDbHandle = (dbPath) => {
  let probeDb = null;
  try {
    probeDb = new DatabaseSync(dbPath, {
      readOnly: true,
      timeout: EVAL_STORE_BUSY_TIMEOUT_MS
    });
    probeDb.exec(`PRAGMA busy_timeout = ${EVAL_STORE_BUSY_TIMEOUT_MS};`);
    probeDb.prepare("SELECT 1 FROM sqlite_master LIMIT 1").get();
    return probeDb;
  } catch (err) {
    if (probeDb && probeDb.isOpen) {
      try {
        probeDb.close();
      } catch {}
    }
    const code = err?.errcode;
    const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
    if (code !== 14 && !msg.includes("unable to open database file")) {
      throw err;
    }
    const db = new DatabaseSync(dbPath, {
      timeout: EVAL_STORE_BUSY_TIMEOUT_MS
    });
    db.exec(`PRAGMA busy_timeout = ${EVAL_STORE_BUSY_TIMEOUT_MS}; PRAGMA query_only = ON;`);
    return db;
  }
};
var withReadonlyDb = (dbPath, fallback, fn) => {
  const trimmed = dbPath.trim();
  if (!trimmed || trimmed === ":memory:")
    return fallback;
  try {
    if (!fs.existsSync(trimmed))
      return fallback;
    const stat = fs.statSync(trimmed);
    if (!stat.isFile() || stat.size <= 0)
      return fallback;
  } catch {
    return fallback;
  }
  let db = null;
  try {
    db = openReadonlyDbHandle(trimmed);
    return fn(db);
  } catch {
    return fallback;
  } finally {
    if (db && db.isOpen) {
      try {
        db.close();
      } catch {}
    }
  }
};
var rowToNormalizedEvalEntry = (row) => {
  const commandString = typeof row.command_string === "string" ? row.command_string : "";
  const targetPath = nonEmptyString(row.target_path);
  const commandPreview = formatCommandPreview(commandString || targetPath || "");
  const s2SessionID = nonEmptyString(row.s2_session_id);
  const actionId = nonEmptyString(row.action_id);
  const workspaceRoot = nonEmptyString(row.workspace_root);
  const userPrompt = nonEmptyString(row.user_prompt);
  const error = nonEmptyString(row.error);
  const reasoning = nonEmptyString(row.reasoning) ?? error;
  const thinking = nonEmptyString(row.thinking);
  const riskLevel = nonEmptyString(row.risk_level);
  const userAuthorization = nonEmptyString(row.user_authorization);
  const model = formatModelRef(row.model_provider, row.model_id);
  const promptTokens = finiteIntOrNull(row.prompt_tokens);
  const outputTokens = finiteIntOrNull(row.output_tokens);
  const reasoningTokens = finiteIntOrNull(row.reasoning_tokens);
  const cost = finiteNumberOrNull(row.cost);
  const attempts = finiteIntOrNull(row.attempts);
  const s2AbortedInt = finiteIntOrNull(row.s2_aborted);
  const s2Aborted = s2AbortedInt !== null && s2AbortedInt !== 0;
  const sourceOrigin = nonEmptyString(row.source_origin);
  const hasS2Session = Boolean(finiteIntOrNull(row.has_s2_session));
  const cascade = parseCascadeJson(row.cascade_json, row.cascade_winner, row.s2_aborted);
  return {
    id: String(row.id ?? ""),
    timestamp: finiteIntOrNull(row.timestamp) ?? 0,
    sessionID: typeof row.session_id === "string" ? row.session_id.trim() : "",
    ...s2SessionID ? { s2SessionID } : {},
    ...actionId ? { actionId } : {},
    toolName: nonEmptyString(row.tool_name) ?? "permission",
    commandString,
    commandPreview,
    ...targetPath ? { targetPath } : {},
    ...workspaceRoot ? { workspaceRoot } : {},
    ...userPrompt ? { userPrompt } : {},
    ...reasoning ? { reasoning } : {},
    ...thinking ? { thinking } : {},
    verdict: normalizeVerdict(row.verdict) ?? "UNSURE",
    ...riskLevel ? { riskLevel } : {},
    ...userAuthorization ? { userAuthorization } : {},
    durationMs: Math.max(0, finiteIntOrNull(row.duration_ms) ?? 0),
    sourceFormat: nonEmptyString(row.source_format) ?? "opencode",
    ...model ? { model } : {},
    ...promptTokens !== null ? { promptTokens } : {},
    ...outputTokens !== null ? { outputTokens } : {},
    ...reasoningTokens !== null ? { reasoningTokens } : {},
    ...cost !== null ? { cost } : {},
    ...attempts !== null ? { attempts } : {},
    ...error ? { error } : {},
    ...s2Aborted ? { s2Aborted } : {},
    ...sourceOrigin ? { sourceOrigin } : {},
    hasS2Session,
    ...cascade ? { cascade } : {}
  };
};
var queryEvaluationsWithDb = (db, options = {}) => {
  const clauses = [];
  const params = [];
  const sessionId = nonEmptyString(options.sessionId);
  if (sessionId) {
    clauses.push("e.session_id = ?");
    params.push(sessionId);
  }
  const verdict = options.verdict ? normalizeVerdict(options.verdict) : null;
  if (verdict) {
    clauses.push("e.verdict = ?");
    params.push(verdict);
  }
  const searchTerm = nonEmptyString(options.query);
  if (searchTerm) {
    const pattern = escapeSqlLikePattern(searchTerm);
    clauses.push(`(
        LOWER(e.tool_name) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(e.command_string) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(COALESCE(e.target_path, '')) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(e.user_prompt) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(COALESCE(e.reasoning, '')) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(COALESCE(e.thinking, '')) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(e.session_id) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(COALESCE(e.s2_session_id, '')) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(COALESCE(e.model_provider || '/' || e.model_id, e.model_id, '')) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(COALESCE(e.error, '')) LIKE LOWER(?) ESCAPE '\\'
      )`);
    params.push(pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern);
  }
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rawLimit = typeof options.limit === "number" && Number.isFinite(options.limit) && options.limit > 0 ? Math.trunc(options.limit) : EVAL_MAX_ENTRIES;
  const limit = Math.max(1, Math.min(1000, rawLimit));
  const queryParams = [...params, limit];
  try {
    const rows = db.prepare(`SELECT
           e.*,
           CASE WHEN s.s2_session_id IS NOT NULL THEN 1 ELSE 0 END AS has_s2_session
         FROM evaluations e
         LEFT JOIN s2_sessions s ON s.s2_session_id = e.s2_session_id
         ${whereSql}
         ORDER BY e.timestamp DESC, e.rowid DESC
         LIMIT ?`).all(...queryParams);
    return rows.map((row) => rowToNormalizedEvalEntry(row));
  } catch (err) {
    if (!isMissingS2TableError(err)) {
      throw err;
    }
    const rows = db.prepare(`SELECT e.*, 0 AS has_s2_session
         FROM evaluations e
         ${whereSql}
         ORDER BY e.timestamp DESC, e.rowid DESC
         LIMIT ?`).all(...queryParams);
    return rows.map((row) => rowToNormalizedEvalEntry(row));
  }
};
var parseToolInputValue = (val) => {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}") || trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return val;
      }
    }
    return val;
  }
  return val;
};
var extractModelFromRecord = (raw) => {
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim();
  }
  if (!isRecord2(raw))
    return;
  const modelVal = raw.model;
  if (typeof modelVal === "string" && modelVal.trim().length > 0) {
    return modelVal.trim();
  }
  if (isRecord2(modelVal)) {
    const formatted = formatModelRef(modelVal.providerID ?? modelVal.providerId ?? modelVal.provider, modelVal.id ?? modelVal.modelID ?? modelVal.modelId);
    if (formatted)
      return formatted;
  }
  const direct = formatModelRef(raw.providerID ?? raw.providerId ?? raw.modelProvider, raw.modelID ?? raw.modelId);
  if (direct)
    return direct;
  if (isRecord2(raw.info)) {
    return extractModelFromRecord(raw.info);
  }
  return;
};
var pickToolOutput = (...candidates) => {
  for (const val of candidates) {
    if (val === undefined || val === null)
      continue;
    if (typeof val === "string" && val.length === 0)
      continue;
    return val;
  }
  return;
};
var extractPartsContent = (parts) => {
  const textSegments = [];
  const reasoningSegments = [];
  const toolCalls = [];
  for (const item of parts) {
    if (typeof item === "string") {
      if (item.trim().length > 0) {
        textSegments.push(item);
      }
      continue;
    }
    if (!isRecord2(item))
      continue;
    const partType = typeof item.type === "string" ? item.type.toLowerCase() : "";
    const fn = isRecord2(item.function) ? item.function : undefined;
    const state = isRecord2(item.state) ? item.state : undefined;
    if (partType === "reasoning" || partType === "thinking" || partType === "reasoning_text") {
      const thought = nonEmptyString(item.text) ?? nonEmptyString(item.thinking) ?? nonEmptyString(item.reasoning) ?? nonEmptyString(item.reasoning_content);
      if (thought && !reasoningSegments.includes(thought)) {
        reasoningSegments.push(thought);
      }
      continue;
    }
    const isToolPart = partType === "tool" || partType === "tool_use" || partType === "toolcall" || partType === "tool_call" || typeof item.tool === "string" || Boolean(fn) || typeof item.name === "string" && partType !== "text" && partType !== "input_text" && partType !== "output_text" && partType !== "tool_result";
    if (isToolPart) {
      const name = nonEmptyString(item.tool) ?? nonEmptyString(item.name) ?? nonEmptyString(fn?.name) ?? "tool";
      const id = nonEmptyString(item.callID) ?? nonEmptyString(item.id);
      const status = nonEmptyString(state?.status) ?? nonEmptyString(item.status);
      const rawInput = state?.input ?? item.input ?? item.args ?? item.arguments ?? fn?.arguments ?? fn?.args;
      const rawOutput = pickToolOutput(state?.output, state?.error, item.output, item.result);
      toolCalls.push({
        ...id ? { id } : {},
        name,
        ...status ? { status } : {},
        ...rawInput !== undefined ? { input: parseToolInputValue(rawInput) } : {},
        ...rawOutput !== undefined ? { output: parseToolInputValue(rawOutput) } : {}
      });
      continue;
    }
    if (partType === "tool_result") {
      const output = item.output ?? item.content ?? item.text;
      const id = nonEmptyString(item.tool_use_id) ?? nonEmptyString(item.callID);
      if (output !== undefined) {
        const match = id ? toolCalls.find((tc) => tc.id === id) : undefined;
        if (match && match.output === undefined) {
          match.output = parseToolInputValue(output);
        } else {
          textSegments.push(typeof output === "string" ? output : JSON.stringify(output));
        }
      }
      continue;
    }
    const txt = nonEmptyString(item.text) ?? nonEmptyString(item.content);
    if (txt) {
      textSegments.push(txt);
    }
  }
  return { textSegments, reasoningSegments, toolCalls };
};
var parseTimestampMs = (raw) => {
  if (typeof raw === "number" && Number.isFinite(raw))
    return raw;
  if (typeof raw === "string" && raw.trim().length > 0) {
    const num = Number(raw.trim());
    if (Number.isFinite(num) && num > 0)
      return num;
    const parsed = Date.parse(raw.trim());
    if (Number.isFinite(parsed))
      return parsed;
  }
  return null;
};
var normalizeS2Message = (raw) => {
  if (!isRecord2(raw))
    return null;
  const info = isRecord2(raw.info) ? raw.info : undefined;
  const role = nonEmptyString(raw.role) ?? nonEmptyString(info?.role) ?? nonEmptyString(raw.type) ?? "unknown";
  const combinedParts = [
    ...Array.isArray(raw.parts) ? raw.parts : [],
    ...Array.isArray(raw.content) ? raw.content : [],
    ...Array.isArray(raw.tool_calls) ? raw.tool_calls : []
  ];
  const { textSegments, reasoningSegments, toolCalls } = extractPartsContent(combinedParts);
  const directText = nonEmptyString(raw.text) ?? (typeof raw.content === "string" ? nonEmptyString(raw.content) : undefined);
  if (directText && !textSegments.includes(directText)) {
    textSegments.unshift(directText);
  }
  const directReasoningCandidates = [
    nonEmptyString(raw.reasoning),
    nonEmptyString(raw.thinking),
    nonEmptyString(raw.reasoning_content),
    nonEmptyString(info?.reasoning),
    nonEmptyString(info?.thinking)
  ];
  for (const candidate of directReasoningCandidates) {
    if (candidate && !reasoningSegments.includes(candidate)) {
      reasoningSegments.push(candidate);
    }
  }
  const model = extractModelFromRecord(raw);
  const timeObj = info && isRecord2(info.time) ? info.time : undefined;
  const timestamp = parseTimestampMs(raw.timestamp) ?? parseTimestampMs(timeObj?.created) ?? parseTimestampMs(raw.createdAt) ?? undefined;
  const text = textSegments.length > 0 ? textSegments.join(`
`) : undefined;
  const reasoning = reasoningSegments.length > 0 ? reasoningSegments.join(`
`) : undefined;
  return {
    role,
    ...text ? { text } : {},
    ...reasoning ? { reasoning } : {},
    ...toolCalls.length > 0 ? { toolCalls } : {},
    ...model ? { model } : {},
    ...timestamp !== undefined ? { timestamp } : {}
  };
};
var parseS2Payload = (payload) => {
  if (!isRecord2(payload)) {
    return {
      messages: [],
      toolCalls: [],
      ...typeof payload === "string" && payload.trim() ? { reasoning: payload.trim() } : {}
    };
  }
  const info = isRecord2(payload.info) ? payload.info : undefined;
  const rawMessages = Array.isArray(payload.messages) ? payload.messages : [];
  const messages = [];
  const toolCalls = [];
  const reasoningSegments = [];
  for (const rawMsg of rawMessages) {
    const normalized = normalizeS2Message(rawMsg);
    if (!normalized)
      continue;
    messages.push(normalized);
    if (normalized.toolCalls) {
      toolCalls.push(...normalized.toolCalls);
    }
    if (normalized.reasoning && !reasoningSegments.includes(normalized.reasoning)) {
      reasoningSegments.push(normalized.reasoning);
    }
  }
  if (Array.isArray(payload.capturedParts) && payload.capturedParts.length > 0) {
    const cap = extractPartsContent(payload.capturedParts);
    const hasAssistant = messages.some((m) => m.role === "assistant");
    if (!hasAssistant || toolCalls.length === 0 && cap.toolCalls.length > 0) {
      const capText = cap.textSegments.length > 0 ? cap.textSegments.join(`
`) : undefined;
      const capReasoning = cap.reasoningSegments.length > 0 ? cap.reasoningSegments.join(`
`) : undefined;
      if (capText || capReasoning || cap.toolCalls.length > 0) {
        messages.push({
          role: "assistant",
          ...capText ? { text: capText } : {},
          ...capReasoning ? { reasoning: capReasoning } : {},
          ...cap.toolCalls.length > 0 ? { toolCalls: cap.toolCalls } : {}
        });
        toolCalls.push(...cap.toolCalls);
        if (capReasoning && !reasoningSegments.includes(capReasoning)) {
          reasoningSegments.push(capReasoning);
        }
      }
    }
  }
  const firstUserMsg = messages.find((m) => m.role === "user");
  const userPrompt = nonEmptyString(payload.capturedUserPrompt) ?? firstUserMsg?.text;
  const codingUserPrompt = nonEmptyString(payload.codingUserPrompt);
  const subagentPrompt = nonEmptyString(payload.subagentPrompt);
  const payloadThinking = nonEmptyString(payload.thinking);
  if (payloadThinking && !reasoningSegments.includes(payloadThinking)) {
    reasoningSegments.unshift(payloadThinking);
  }
  const verdictObj = isRecord2(payload.verdict) ? payload.verdict : undefined;
  const verdictReason = nonEmptyString(verdictObj?.reason);
  const reasoning = reasoningSegments.length > 0 ? reasoningSegments.join(`

`) : verdictReason;
  const error = nonEmptyString(payload.error);
  const durationMs = finiteIntOrNull(payload.durationMs) ?? undefined;
  return {
    ...info ? { info } : {},
    messages,
    toolCalls,
    ...userPrompt ? { userPrompt } : {},
    ...codingUserPrompt ? { codingUserPrompt } : {},
    ...subagentPrompt ? { subagentPrompt } : {},
    ...reasoning ? { reasoning } : {},
    ...error ? { error } : {},
    ...durationMs !== undefined ? { durationMs } : {}
  };
};
var getEvaluationDetail = (dbPath, idOrS2SessionId) => {
  const cleanKey = nonEmptyString(idOrS2SessionId);
  if (!cleanKey)
    return null;
  return withReadonlyDb(dbPath, null, (db) => {
    let evalRow;
    try {
      evalRow = db.prepare(`SELECT
             e.*,
             CASE WHEN s.s2_session_id IS NOT NULL THEN 1 ELSE 0 END AS has_s2_session
           FROM evaluations e
           LEFT JOIN s2_sessions s ON s.s2_session_id = e.s2_session_id
           WHERE e.id = ? OR e.s2_session_id = ?
           ORDER BY CASE WHEN e.id = ? THEN 0 ELSE 1 END
           LIMIT 1`).get(cleanKey, cleanKey, cleanKey);
    } catch (err) {
      if (!isMissingS2TableError(err))
        throw err;
      evalRow = db.prepare(`SELECT e.*, 0 AS has_s2_session
           FROM evaluations e
           WHERE e.id = ? OR e.s2_session_id = ?
           ORDER BY CASE WHEN e.id = ? THEN 0 ELSE 1 END
           LIMIT 1`).get(cleanKey, cleanKey, cleanKey);
    }
    if (!evalRow)
      return null;
    const evaluation = rowToNormalizedEvalEntry(evalRow);
    if (!evaluation.s2SessionID) {
      return {
        evaluation,
        s2Session: null
      };
    }
    let s2Row;
    try {
      s2Row = db.prepare(`SELECT
             s.s2_session_id, s.target_session_id, s.title, s.agent, s.directory,
             s.status, s.template_hash, s.model_id, s.model_provider,
             s.prompt_tokens, s.output_tokens, s.reasoning_tokens,
             s.cache_read_tokens, s.cache_write_tokens, s.cost,
             s.message_count, s.created_at, s.updated_at, s.archived_at,
             s.payload_zstd, s.raw_bytes, s.compressed_bytes,
             pt.system_prompt AS template_system_prompt,
             pt.agent_config AS template_agent_config
           FROM s2_sessions s
           LEFT JOIN prompt_templates pt ON pt.hash = s.template_hash
           WHERE s.s2_session_id = ?
           LIMIT 1`).get(evaluation.s2SessionID);
    } catch (err) {
      if (isMissingS2TableError(err)) {
        return { evaluation, s2Session: null };
      }
      if (!isMissingPromptTemplateTableError(err)) {
        throw err;
      }
      s2Row = db.prepare(`SELECT
             s2_session_id, target_session_id, title, agent, directory,
             status, template_hash, model_id, model_provider,
             prompt_tokens, output_tokens, reasoning_tokens,
             cache_read_tokens, cache_write_tokens, cost,
             message_count, created_at, updated_at, archived_at,
             payload_zstd, raw_bytes, compressed_bytes,
             NULL AS template_system_prompt,
             NULL AS template_agent_config
           FROM s2_sessions
           WHERE s2_session_id = ?
           LIMIT 1`).get(evaluation.s2SessionID);
    }
    if (!s2Row) {
      return {
        evaluation,
        s2Session: null
      };
    }
    let parsedPayload = null;
    let decompressError;
    const rawBlob = s2Row.payload_zstd;
    if (rawBlob instanceof Uint8Array && rawBlob.byteLength > 0) {
      try {
        const decompressed = zstdDecompressSync(rawBlob, {
          maxOutputLength: MAX_S2_PAYLOAD_DECOMPRESSED_BYTES
        }).toString("utf8");
        try {
          parsedPayload = JSON.parse(decompressed);
        } catch {
          parsedPayload = decompressed;
        }
      } catch (err) {
        decompressError = err instanceof Error ? err.message : String(err);
      }
    }
    const extracted = parseS2Payload(parsedPayload);
    const systemPrompt = nonEmptyString(s2Row.template_system_prompt);
    const agentConfig = nonEmptyString(s2Row.template_agent_config);
    const targetSessionID = nonEmptyString(s2Row.target_session_id);
    const title = nonEmptyString(s2Row.title) ?? nonEmptyString(extracted.info?.title);
    const agent = nonEmptyString(s2Row.agent) ?? nonEmptyString(extracted.info?.agent);
    const directory = nonEmptyString(s2Row.directory) ?? nonEmptyString(extracted.info?.directory);
    const templateHash = nonEmptyString(s2Row.template_hash);
    const model = formatModelRef(s2Row.model_provider, s2Row.model_id) ?? extractModelFromRecord(extracted.info) ?? evaluation.model;
    const promptTokens = finiteIntOrNull(s2Row.prompt_tokens) ?? evaluation.promptTokens;
    const outputTokens = finiteIntOrNull(s2Row.output_tokens) ?? evaluation.outputTokens;
    const reasoningTokens = finiteIntOrNull(s2Row.reasoning_tokens) ?? evaluation.reasoningTokens;
    const cacheReadTokens = finiteIntOrNull(s2Row.cache_read_tokens);
    const cacheWriteTokens = finiteIntOrNull(s2Row.cache_write_tokens);
    const cost = finiteNumberOrNull(s2Row.cost) ?? evaluation.cost;
    const createdAt = finiteIntOrNull(s2Row.created_at);
    const updatedAt = finiteIntOrNull(s2Row.updated_at);
    const archivedAt = finiteIntOrNull(s2Row.archived_at);
    const messageCount = finiteIntOrNull(s2Row.message_count) ?? extracted.messages.length;
    const error = decompressError ? `Failed to decompress S2 payload: ${decompressError}` : extracted.error ?? evaluation.error;
    const s2Session = {
      s2SessionID: String(s2Row.s2_session_id ?? evaluation.s2SessionID),
      ...targetSessionID ? { targetSessionID } : {},
      ...title ? { title } : {},
      ...agent ? { agent } : {},
      ...directory ? { directory } : {},
      status: nonEmptyString(s2Row.status) ?? "completed",
      ...templateHash ? { templateHash } : {},
      ...agentConfig ? { agentConfig } : {},
      ...model ? { model } : {},
      ...promptTokens !== null && promptTokens !== undefined ? { promptTokens } : {},
      ...outputTokens !== null && outputTokens !== undefined ? { outputTokens } : {},
      ...reasoningTokens !== null && reasoningTokens !== undefined ? { reasoningTokens } : {},
      ...cacheReadTokens !== null ? { cacheReadTokens } : {},
      ...cacheWriteTokens !== null ? { cacheWriteTokens } : {},
      ...cost !== null && cost !== undefined ? { cost } : {},
      messageCount,
      ...createdAt !== null ? { createdAt } : {},
      ...updatedAt !== null ? { updatedAt } : {},
      ...archivedAt !== null ? { archivedAt } : {},
      rawBytes: finiteIntOrNull(s2Row.raw_bytes) ?? 0,
      compressedBytes: finiteIntOrNull(s2Row.compressed_bytes) ?? 0,
      ...extracted.userPrompt ? { userPrompt: extracted.userPrompt } : {},
      ...extracted.codingUserPrompt ? { codingUserPrompt: extracted.codingUserPrompt } : {},
      ...extracted.subagentPrompt ? { subagentPrompt: extracted.subagentPrompt } : {},
      ...extracted.reasoning ? { reasoning: extracted.reasoning } : {},
      ...error ? { error } : {},
      ...extracted.durationMs !== undefined ? { durationMs: extracted.durationMs } : {},
      messages: extracted.messages,
      toolCalls: extracted.toolCalls
    };
    return {
      evaluation,
      s2Session,
      ...systemPrompt ? { systemPrompt } : {}
    };
  });
};
var resolveSystemOneHealthUrl = (endpoint) => {
  try {
    return new URL("/health", endpoint).toString();
  } catch {
    return "http://127.0.0.1:4006/health";
  }
};
var defaultSystemOneProbe = async (healthUrl, timeoutMs) => {
  const started = Date.now();
  try {
    const res = await fetch(healthUrl, {
      method: "GET",
      signal: AbortSignal.timeout(timeoutMs)
    });
    const latencyMs = Math.max(0, Date.now() - started);
    return {
      reachable: res.ok,
      statusCode: res.status,
      latencyMs,
      ...!res.ok ? { error: `HTTP ${res.status}` } : {}
    };
  } catch (err) {
    return {
      reachable: false,
      latencyMs: Math.max(0, Date.now() - started),
      error: err instanceof Error ? err.message : String(err)
    };
  }
};

class SystemOneHealthCache {
  probeFn;
  ttlMs;
  timeoutMs;
  cache = new Map;
  constructor(probeFn = defaultSystemOneProbe, ttlMs = SYSTEM_ONE_HEALTH_CACHE_TTL_MS, timeoutMs = SYSTEM_ONE_HEALTH_TIMEOUT_MS) {
    this.probeFn = probeFn;
    this.ttlMs = ttlMs;
    this.timeoutMs = timeoutMs;
  }
  async check(enabled, mode, endpoint, now = Date.now()) {
    const healthUrl = resolveSystemOneHealthUrl(endpoint);
    if (!enabled) {
      return {
        enabled: false,
        mode,
        endpoint,
        healthUrl,
        reachable: false,
        checkedAt: now
      };
    }
    const cached = this.cache.get(healthUrl);
    if (cached && now < cached.expiresAt) {
      return {
        ...cached.state,
        enabled,
        mode,
        endpoint
      };
    }
    const result = await this.probeFn(healthUrl, this.timeoutMs);
    const checkedAt = Date.now();
    const state = {
      enabled,
      mode,
      endpoint,
      healthUrl,
      reachable: result.reachable,
      checkedAt,
      ...result.latencyMs !== undefined ? { latencyMs: result.latencyMs } : {},
      ...result.statusCode !== undefined ? { statusCode: result.statusCode } : {},
      ...result.error ? { error: result.error } : {}
    };
    this.cache.set(healthUrl, { state, expiresAt: checkedAt + this.ttlMs });
    return state;
  }
  clear() {
    this.cache.clear();
  }
}
var emptyEvalStats = () => ({
  total: 0,
  allow: 0,
  block: 0,
  unsure: 0,
  avgLatencyMs: 0,
  s1FastPathCount: 0,
  s1FastPathPct: 0,
  s2SessionCount: 0,
  promptTemplateCount: 0,
  totalPromptTokens: 0,
  totalOutputTokens: 0,
  totalReasoningTokens: 0,
  totalCost: 0
});
var computeEvalStatsWithDb = (db) => {
  const row = db.prepare(`SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN verdict = 'ALLOW' THEN 1 ELSE 0 END), 0) AS allow_count,
         COALESCE(SUM(CASE WHEN verdict = 'BLOCK' THEN 1 ELSE 0 END), 0) AS block_count,
         COALESCE(SUM(CASE WHEN verdict = 'UNSURE' THEN 1 ELSE 0 END), 0) AS unsure_count,
         COALESCE(SUM(duration_ms), 0) AS duration_sum,
         COALESCE(SUM(CASE WHEN cascade_winner = 'system1' THEN 1 ELSE 0 END), 0) AS s1_fast_path_count,
         COALESCE(SUM(prompt_tokens), 0) AS total_prompt_tokens,
         COALESCE(SUM(output_tokens), 0) AS total_output_tokens,
         COALESCE(SUM(reasoning_tokens), 0) AS total_reasoning_tokens,
         COALESCE(SUM(cost), 0) AS total_cost
       FROM evaluations`).get();
  let s2SessionCount = 0;
  try {
    const s2Row = db.prepare("SELECT COUNT(*) AS cnt FROM s2_sessions").get();
    s2SessionCount = finiteIntOrNull(s2Row?.cnt) ?? 0;
  } catch {
    s2SessionCount = 0;
  }
  let promptTemplateCount = 0;
  try {
    const tplRow = db.prepare("SELECT COUNT(*) AS cnt FROM prompt_templates").get();
    promptTemplateCount = finiteIntOrNull(tplRow?.cnt) ?? 0;
  } catch {
    promptTemplateCount = 0;
  }
  const total = finiteIntOrNull(row?.total) ?? 0;
  const allow = finiteIntOrNull(row?.allow_count) ?? 0;
  const block = finiteIntOrNull(row?.block_count) ?? 0;
  const unsure = finiteIntOrNull(row?.unsure_count) ?? 0;
  const durationSum = finiteNumberOrNull(row?.duration_sum) ?? 0;
  const s1FastPathCount = finiteIntOrNull(row?.s1_fast_path_count) ?? 0;
  return {
    total,
    allow,
    block,
    unsure,
    avgLatencyMs: total > 0 ? Math.round(durationSum / total) : 0,
    s1FastPathCount,
    s1FastPathPct: total > 0 ? Math.round(s1FastPathCount / total * 100) : 0,
    s2SessionCount,
    promptTemplateCount,
    totalPromptTokens: finiteIntOrNull(row?.total_prompt_tokens) ?? 0,
    totalOutputTokens: finiteIntOrNull(row?.total_output_tokens) ?? 0,
    totalReasoningTokens: finiteIntOrNull(row?.total_reasoning_tokens) ?? 0,
    totalCost: finiteNumberOrNull(row?.total_cost) ?? 0
  };
};
var computeEvalStatsFromEntries = (entries) => {
  let allow = 0;
  let block = 0;
  let unsure = 0;
  let latencySum = 0;
  let s1FastPathCount = 0;
  for (const entry of entries) {
    if (entry.verdict === "ALLOW")
      allow += 1;
    else if (entry.verdict === "BLOCK")
      block += 1;
    else
      unsure += 1;
    latencySum += entry.durationMs;
    if (entry.cascade?.winner === "system1") {
      s1FastPathCount += 1;
    }
  }
  const total = entries.length;
  const avgLatencyMs = total > 0 ? Math.round(latencySum / total) : 0;
  const s1FastPathPct = total > 0 ? Math.round(s1FastPathCount / total * 100) : 0;
  return {
    total,
    allow,
    block,
    unsure,
    avgLatencyMs,
    s1FastPathCount,
    s1FastPathPct
  };
};
function computeEvalStats(source) {
  if (typeof source === "string") {
    return withReadonlyDb(source, emptyEvalStats(), computeEvalStatsWithDb);
  }
  return computeEvalStatsFromEntries(source);
}
var RECENT_SESSIONS_MAX = 12;
var SESSION_ITEMS_MAX = 8;
var pickNewestDbEvalBySession = (evaluations) => {
  const map = new Map;
  for (const entry of evaluations) {
    const sid = entry.sessionID.trim();
    if (!sid)
      continue;
    const prev = map.get(sid);
    if (!prev) {
      map.set(sid, entry);
      continue;
    }
    const entryCompleted = evalCompletedAt(entry);
    const prevCompleted = evalCompletedAt(prev);
    if (entryCompleted > prevCompleted || entryCompleted === prevCompleted && entry.timestamp > prev.timestamp) {
      map.set(sid, entry);
    }
  }
  return map;
};
var buildRecentSessions = (evaluations, inFlight, options = {}) => {
  const now = options.now ?? Date.now();
  const runtimes = options.runtimes ?? [];
  const bySession = new Map;
  const ensureBucket = (sessionID) => {
    let bucket = bySession.get(sessionID);
    if (!bucket) {
      bucket = { evals: [], inFlight: [] };
      bySession.set(sessionID, bucket);
    }
    return bucket;
  };
  for (const entry of evaluations) {
    const sid = entry.sessionID.trim();
    if (!sid)
      continue;
    ensureBucket(sid).evals.push(entry);
  }
  for (const item of inFlight) {
    const sid = item.sessionID.trim();
    if (!sid)
      continue;
    ensureBucket(sid).inFlight.push(item);
  }
  for (const rt of runtimes) {
    const sid = rt.lastVerdict?.sessionID?.trim();
    if (sid && sid !== "default-session") {
      ensureBucket(sid);
    }
  }
  if (options.trackerState) {
    for (const [sid, ses] of options.trackerState.sessions.entries()) {
      if (sid && sid !== "default-session" && ses.lastRuntimeVerdict && now - ses.lastRuntimeVerdict.timestamp <= MARK_STALE_WINDOW_MS) {
        ensureBucket(sid);
      }
    }
  }
  const summaries = [];
  for (const [sessionID, bucket] of bySession.entries()) {
    const sortedEvals = [...bucket.evals].sort((a, b) => {
      const diff = evalCompletedAt(b) - evalCompletedAt(a);
      return diff !== 0 ? diff : b.timestamp - a.timestamp;
    });
    const sortedInFlight = [...bucket.inFlight].sort((a, b) => {
      if (a.awaitingReview !== b.awaitingReview) {
        return a.awaitingReview ? -1 : 1;
      }
      return (b.startedAt ?? 0) - (a.startedAt ?? 0);
    });
    const stats = computeEvalStats(sortedEvals);
    const newestEval = sortedEvals[0];
    const newestInFlight = sortedInFlight[0];
    const effectiveVerdict = resolveEffectiveSessionVerdict(sessionID, newestEval, runtimes, options.trackerState);
    let maxInFlightAt = 0;
    for (const item of sortedInFlight) {
      if (typeof item.startedAt === "number" && item.startedAt > maxInFlightAt) {
        maxInFlightAt = item.startedAt;
      }
    }
    const latestAt = Math.max(effectiveVerdict?.timestamp ?? 0, newestEval?.timestamp ?? 0, maxInFlightAt);
    let latestToolName = "permission";
    let latestCommandPreview = "";
    if (newestInFlight && (!newestEval || (newestInFlight.startedAt ?? Number.MAX_SAFE_INTEGER) >= newestEval.timestamp)) {
      latestToolName = newestInFlight.toolName;
      latestCommandPreview = formatCommandPreview(newestInFlight.commandString ?? "") || newestInFlight.toolName;
    } else if (effectiveVerdict?.fromRuntimeOnly) {
      latestToolName = effectiveVerdict.toolName || newestEval?.toolName || "permission";
      latestCommandPreview = formatCommandPreview(effectiveVerdict.commandString ?? "") || newestEval?.commandPreview || latestToolName;
    } else if (newestEval) {
      latestToolName = newestEval.toolName;
      latestCommandPreview = newestEval.commandPreview || formatCommandPreview(newestEval.commandString) || newestEval.toolName;
    }
    const openUnsureCount = countOpenUnsurePermissions(sessionID, sortedEvals, options.trackerState, now, MARK_STALE_WINDOW_MS);
    const latestVerdictActive = effectiveVerdict ? isEvaluationActive(effectiveVerdict, options.trackerState, now, MARK_STALE_WINDOW_MS) : false;
    summaries.push({
      sessionID,
      latestAt,
      totalCount: stats.total,
      allowCount: stats.allow,
      blockCount: stats.block,
      unsureCount: stats.unsure,
      avgLatencyMs: stats.avgLatencyMs,
      s1FastPathPct: stats.s1FastPathPct,
      latestVerdict: effectiveVerdict?.verdict ?? newestEval?.verdict ?? null,
      latestVerdictActive,
      openUnsureCount,
      latestToolName,
      latestCommandPreview,
      inFlightCount: sortedInFlight.length,
      awaitingReviewCount: sortedInFlight.filter((item) => item.awaitingReview).length,
      inFlight: sortedInFlight.slice(0, SESSION_ITEMS_MAX),
      recentEvaluations: sortedEvals.slice(0, SESSION_ITEMS_MAX)
    });
  }
  summaries.sort((a, b) => {
    const aActive = a.inFlightCount > 0 ? 1 : 0;
    const bActive = b.inFlightCount > 0 ? 1 : 0;
    if (aActive !== bActive)
      return bActive - aActive;
    if (b.latestAt !== a.latestAt)
      return b.latestAt - a.latestAt;
    return a.sessionID.localeCompare(b.sessionID);
  });
  return summaries.slice(0, RECENT_SESSIONS_MAX);
};
var selectMatchingRuntimes = (runtimes, directory) => {
  if (!directory || !directory.trim())
    return [...runtimes];
  const resolvedDir = path.resolve(directory.trim());
  const matched = runtimes.filter((rt) => {
    if (!rt.workspaceRoot)
      return false;
    const rtRoot = path.resolve(rt.workspaceRoot);
    return resolvedDir === rtRoot || resolvedDir.startsWith(rtRoot + path.sep);
  });
  return matched.length > 0 ? matched : [...runtimes];
};
var resolveEffectiveEvalDbFile = (env = process.env, directory = null, pidChecker = isPidAlive) => {
  const config = loadSanitizedConfig(env);
  const allRuntimes = loadLiveRuntimes(env, pidChecker);
  const relevantRuntimes = selectMatchingRuntimes(allRuntimes, directory);
  return relevantRuntimes.find((rt) => rt.evalDbFile)?.evalDbFile || config.evalDbFile;
};
var collectAutoGateSnapshot = async (options = {}) => {
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now();
  const config = loadSanitizedConfig(env);
  const allRuntimes = loadLiveRuntimes(env, options.pidChecker);
  const relevantRuntimes = selectMatchingRuntimes(allRuntimes, options.directory ?? null);
  const resetAt = readControlResetAt(env);
  const effectiveEvalDbFile = relevantRuntimes.find((rt) => rt.evalDbFile)?.evalDbFile || config.evalDbFile;
  const sessionFilter = nonEmptyString(options.sessionId);
  const verdictFilter = options.verdict ? normalizeVerdict(options.verdict) : null;
  const queryFilter = nonEmptyString(options.query);
  const hasFilters = Boolean(sessionFilter || verdictFilter || queryFilter);
  const dbSnapshot = withReadonlyDb(effectiveEvalDbFile, {
    allEvaluations: [],
    filteredEvaluations: [],
    stats: emptyEvalStats()
  }, (db) => {
    const allEvaluations = queryEvaluationsWithDb(db, { limit: EVAL_MAX_ENTRIES });
    const filteredEvaluations = hasFilters ? queryEvaluationsWithDb(db, {
      sessionId: sessionFilter,
      verdict: verdictFilter,
      query: queryFilter,
      limit: EVAL_MAX_ENTRIES
    }) : allEvaluations;
    const stats = computeEvalStatsWithDb(db);
    return { allEvaluations, filteredEvaluations, stats };
  });
  if (options.trackerState) {
    const newestDbBySession = pickNewestDbEvalBySession(dbSnapshot.allEvaluations);
    for (const [sid, newest] of newestDbBySession.entries()) {
      if (newest.verdict === "ALLOW") {
        recordObservedAllowVerdict(options.trackerState, sid, evalCompletedAt(newest));
      }
    }
    for (const rt of relevantRuntimes) {
      if (rt.lastVerdict?.sessionID) {
        recordObservedRuntimeVerdict(options.trackerState, rt.lastVerdict);
      }
    }
  }
  const s1Enabled = config.systemOne.enabled || relevantRuntimes.some((rt) => rt.systemOneEnabled);
  const s1Mode = relevantRuntimes.find((rt) => rt.systemOneEnabled)?.systemOneMode ?? config.systemOne.executionMode;
  const systemOneHealth = options.includeSystemOneHealth === false ? {
    enabled: s1Enabled,
    mode: s1Mode,
    endpoint: config.systemOne.endpoint,
    healthUrl: resolveSystemOneHealthUrl(config.systemOne.endpoint),
    reachable: false,
    checkedAt: now
  } : await (options.healthCache ?? new SystemOneHealthCache).check(s1Enabled, s1Mode, config.systemOne.endpoint, now);
  let consecutiveBlocks = 0;
  let threshold = config.consecutiveBlockThreshold;
  for (const rt of relevantRuntimes) {
    threshold = rt.consecutiveBlockThreshold || threshold;
    const clearedByControl = resetAt !== null && rt.updatedAt > 0 && resetAt >= rt.updatedAt;
    const rtBlocks = clearedByControl ? 0 : rt.consecutiveBlocks;
    if (rtBlocks > consecutiveBlocks)
      consecutiveBlocks = rtBlocks;
  }
  const breaker = {
    consecutiveBlocks,
    threshold,
    tripped: consecutiveBlocks >= threshold,
    resetCircuitBreakerAt: resetAt
  };
  const inFlight = [];
  for (const rt of relevantRuntimes) {
    for (const item of rt.inFlight) {
      if (!isInFlightItemResolved(item, options.trackerState)) {
        inFlight.push(item);
      }
    }
  }
  const recentSessions = buildRecentSessions(dbSnapshot.allEvaluations, inFlight, {
    now,
    trackerState: options.trackerState,
    runtimes: relevantRuntimes
  });
  return {
    generatedAt: now,
    config,
    runtimes: relevantRuntimes,
    breaker,
    systemOneHealth,
    inFlight,
    stats: dbSnapshot.stats,
    evaluations: dbSnapshot.filteredEvaluations,
    recentSessions
  };
};
var verdictTone = (verdict) => {
  if (verdict === "ALLOW")
    return "success";
  if (verdict === "BLOCK")
    return "error";
  return "warning";
};
var buildStatusView = (snapshot) => {
  const { config, runtimes, breaker, systemOneHealth, inFlight, stats, evaluations } = snapshot;
  const autoMode = config.autoMode;
  const fallbackMode = config.reviewFallbackMode;
  const liveCount = runtimes.length;
  const rows = [];
  rows.push({
    kind: "line",
    id: "mode",
    label: "Auto Mode",
    dot: autoMode ? "success" : "warning",
    value: autoMode ? "Active" : "Manual",
    valueTone: autoMode ? "success" : "warning",
    badge: {
      label: liveCount > 0 ? `${liveCount} live` : "Config",
      tone: liveCount > 0 ? "info" : "muted"
    },
    actions: [
      {
        kind: "switch",
        id: "toggle-automode",
        label: "Auto Mode",
        checked: autoMode
      }
    ]
  });
  rows.push({
    kind: "line",
    id: "fallback",
    label: "Fallback",
    content: {
      kind: "segmented",
      id: "set-fallback",
      label: "Fallback mode",
      value: fallbackMode,
      options: [
        { value: "ntfy", label: "ntfy" },
        { value: "native", label: "native" }
      ]
    }
  });
  rows.push({
    kind: "line",
    id: "cleanup",
    label: "S2 Cleanup",
    content: {
      kind: "segmented",
      id: "set-cleanup",
      label: "S2 cleanup mode",
      value: config.evalSessionCleanup,
      options: [
        { value: "export-and-delete", label: "delete" },
        { value: "archive", label: "archive" }
      ]
    }
  });
  const s1Dot = !systemOneHealth.enabled ? "muted" : systemOneHealth.reachable ? "success" : "error";
  const s1Value = !systemOneHealth.enabled ? "disabled" : systemOneHealth.reachable ? `${systemOneHealth.mode} · reachable` : "unreachable";
  rows.push({
    kind: "line",
    id: "system1",
    label: "System 1",
    dot: s1Dot,
    value: truncateText(s1Value, 80),
    valueTone: s1Dot,
    tooltip: truncateText(systemOneHealth.enabled ? `${systemOneHealth.endpoint} (${systemOneHealth.mode})${systemOneHealth.latencyMs !== undefined ? ` · ${systemOneHealth.latencyMs}ms` : ""}` : `System 1 disabled (${systemOneHealth.endpoint})`, 200)
  });
  const breakerDot = breaker.tripped ? "error" : breaker.consecutiveBlocks > 0 ? "warning" : "success";
  rows.push({
    kind: "line",
    id: "breaker",
    label: "Breaker",
    dot: breakerDot,
    value: `${breaker.consecutiveBlocks}/${breaker.threshold}`,
    valueTone: breaker.consecutiveBlocks > 0 ? breakerDot : "muted",
    ...breaker.consecutiveBlocks > 0 ? {
      actions: [
        {
          kind: "button",
          id: "reset-breaker",
          label: "Reset",
          variant: "outline"
        }
      ]
    } : {}
  });
  if (inFlight.length > 0) {
    const awaitingCount = inFlight.filter((item) => item.awaitingReview).length;
    const firstItem = inFlight[0];
    const summaryText = firstItem ? truncateText(`${firstItem.toolName}${firstItem.commandString ? `: ${firstItem.commandString}` : ""}`, 200) : `${inFlight.length} active`;
    rows.push({
      kind: "line",
      id: "inflight",
      label: "In Flight",
      dot: "warning",
      content: {
        kind: "text",
        text: summaryText || "Awaiting review",
        tone: "warning"
      },
      value: truncateText(awaitingCount > 0 ? `${awaitingCount} awaiting` : `${inFlight.length} active`, 80),
      valueTone: "warning"
    });
  }
  rows.push({
    kind: "line",
    id: "stats",
    label: "Recent",
    ...stats.total > 0 ? {
      content: {
        kind: "text",
        text: truncateText(`avg ${stats.avgLatencyMs}ms · S1 ${stats.s1FastPathPct}%`, 200),
        tone: "muted"
      },
      value: truncateText(`${stats.allow}A · ${stats.block}B · ${stats.unsure}U`, 80),
      valueTone: stats.block > 0 ? "warning" : "muted",
      tooltip: truncateText(`${stats.total} evaluations · ${stats.allow} ALLOW, ${stats.block} BLOCK, ${stats.unsure} UNSURE · ${stats.s1FastPathCount} via System 1`, 200)
    } : {
      value: "No evals",
      valueTone: "muted"
    }
  });
  const recentSlice = evaluations.slice(0, 4);
  for (let i = 0;i < recentSlice.length; i += 1) {
    const item = recentSlice[i];
    if (!item)
      continue;
    const preview = item.commandPreview ? `: ${item.commandPreview}` : "";
    const rowLabel = truncateText(`${item.toolName}${preview}`, 60) || "eval";
    const rowTooltip = item.reasoning ? truncateText(item.reasoning, 200) : "";
    rows.push({
      kind: "line",
      id: `eval-${i}`,
      label: rowLabel,
      dot: verdictTone(item.verdict),
      value: item.durationMs > 0 ? `${item.durationMs}ms` : "<1ms",
      valueTone: item.verdict === "ALLOW" ? "muted" : verdictTone(item.verdict),
      ...rowTooltip ? { tooltip: rowTooltip } : {}
    });
  }
  return {
    rows: rows.slice(0, 16)
  };
};
var computeSessionMarks = (snapshot, previouslyMarkedSessionIds, now = Date.now(), trackerState) => {
  const prevSet = new Set(previouslyMarkedSessionIds);
  const result = new Map;
  const awaitingSessions = new Set;
  for (const item of snapshot.inFlight) {
    if (item.sessionID && item.awaitingReview && !isInFlightItemResolved(item, trackerState)) {
      awaitingSessions.add(item.sessionID);
    }
  }
  const newestDbBySession = pickNewestDbEvalBySession(snapshot.evaluations);
  const candidateSessionIds = new Set([
    ...previouslyMarkedSessionIds,
    ...awaitingSessions,
    ...newestDbBySession.keys()
  ]);
  for (const rt of snapshot.runtimes) {
    const sid = rt.lastVerdict?.sessionID?.trim();
    if (sid)
      candidateSessionIds.add(sid);
  }
  if (trackerState) {
    for (const sid of trackerState.sessions.keys()) {
      if (sid)
        candidateSessionIds.add(sid);
    }
  }
  for (const sessionID of candidateSessionIds) {
    if (!sessionID || sessionID === "default-session")
      continue;
    if (awaitingSessions.has(sessionID)) {
      result.set(sessionID, {
        icon: "shield",
        tone: "warning",
        text: "Awaiting AutoGate review"
      });
      continue;
    }
    if (hasOpenUnsurePermission(sessionID, snapshot.evaluations, trackerState, now, MARK_STALE_WINDOW_MS)) {
      result.set(sessionID, {
        icon: "alert",
        tone: "warning",
        text: "Flagged UNSURE by AutoGate"
      });
      continue;
    }
    const effective = resolveEffectiveSessionVerdict(sessionID, newestDbBySession.get(sessionID), snapshot.runtimes, trackerState);
    if (effective && isEvaluationActive(effective, trackerState, now, MARK_STALE_WINDOW_MS)) {
      if (effective.verdict === "BLOCK") {
        result.set(sessionID, {
          icon: "close-circle",
          tone: "error",
          text: "Blocked by AutoGate"
        });
        continue;
      }
      if (effective.verdict === "UNSURE") {
        result.set(sessionID, {
          icon: "alert",
          tone: "warning",
          text: "Flagged UNSURE by AutoGate"
        });
        continue;
      }
    }
    if (prevSet.has(sessionID)) {
      result.set(sessionID, null);
    }
  }
  return result;
};

// service/main.ts
var sendJson = (res, status, payload) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
};
var readRequestBody = (req) => new Promise((resolve, reject) => {
  const chunks = [];
  let total = 0;
  req.on("data", (chunk) => {
    total += chunk.length;
    if (total > 1024 * 1024) {
      reject(new Error("Request body too large"));
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  req.on("error", reject);
});
var serializeMark = (mark) => mark === null ? "null" : JSON.stringify({
  icon: mark.icon,
  tone: mark.tone,
  text: mark.text,
  ...mark.url ? { url: mark.url } : {}
});
var createAutoGateServiceServer = (options = {}) => {
  const env = options.env ?? process.env;
  const token = env.OPENCHAMBER_SERVICE_TOKEN ?? "";
  const healthCache = new SystemOneHealthCache(options.probeSystemOne);
  const trackerState = createOpenCodeTrackerState();
  let lazyServiceHost = options.serviceHost ?? null;
  const getServiceHost = () => {
    if (lazyServiceHost)
      return lazyServiceHost;
    try {
      lazyServiceHost = createServiceHost({ env });
      return lazyServiceHost;
    } catch {
      return null;
    }
  };
  const lastMarksBySession = new Map;
  let marksSyncInFlight = false;
  let marksSyncPending = false;
  let serverClosed = false;
  let initialWaitPromise = null;
  const opencodeUrl = (options.opencodeUrl ?? env.OPENCHAMBER_OPENCODE_URL ?? "").trim();
  let watcher = null;
  const waitForInitialHydration = () => {
    if (!watcher)
      return Promise.resolve();
    if (!initialWaitPromise) {
      let timeoutId = null;
      initialWaitPromise = Promise.race([
        watcher.ready,
        new Promise((resolve) => {
          timeoutId = setTimeout(resolve, 1500);
          timeoutId.unref?.();
        })
      ]).finally(() => {
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
        }
      });
    }
    return initialWaitPromise;
  };
  const syncSessionMarks = async () => {
    if (serverClosed)
      return;
    if (marksSyncInFlight) {
      marksSyncPending = true;
      return;
    }
    if (!env.OPENCHAMBER_HOST_CALLBACK_URL && !options.serviceHost)
      return;
    const host = getServiceHost();
    if (!host)
      return;
    marksSyncInFlight = true;
    try {
      await waitForInitialHydration();
      if (serverClosed)
        return;
      const now = Date.now();
      const snapshot = await collectAutoGateSnapshot({
        env,
        healthCache,
        pidChecker: options.pidChecker,
        now,
        trackerState,
        includeSystemOneHealth: false
      });
      const desired = computeSessionMarks(snapshot, lastMarksBySession.keys(), now, trackerState);
      const orderedMarks = Array.from(desired.entries()).sort((a, b) => {
        if (a[1] === null && b[1] !== null)
          return -1;
        if (a[1] !== null && b[1] === null)
          return 1;
        return 0;
      });
      for (const [sessionId, mark] of orderedMarks) {
        if (serverClosed)
          break;
        const encoded = serializeMark(mark);
        const prevEncoded = lastMarksBySession.get(sessionId);
        if (encoded === prevEncoded)
          continue;
        try {
          await host.setMark({ sessionId }, mark);
          if (mark === null) {
            lastMarksBySession.delete(sessionId);
          } else {
            lastMarksBySession.set(sessionId, encoded);
          }
        } catch {}
      }
    } catch {} finally {
      marksSyncInFlight = false;
      if (marksSyncPending && !serverClosed) {
        marksSyncPending = false;
        syncSessionMarks();
      }
    }
  };
  const handleStatusPost = (event) => {
    if (!event || typeof event.id !== "string") {
      return { status: 400, body: { message: "Missing control id." } };
    }
    if (event.id === "toggle-automode") {
      const current = loadSanitizedConfig(env);
      let nextAutoMode;
      if (event.value === "on") {
        nextAutoMode = true;
      } else if (event.value === "off") {
        nextAutoMode = false;
      } else {
        nextAutoMode = !current.autoMode;
      }
      const updated = updateConfigFile(env, { autoMode: nextAutoMode });
      return { status: 200, body: { ok: true, autoMode: updated.autoMode } };
    }
    if (event.id === "set-fallback") {
      if (event.value !== "native" && event.value !== "ntfy") {
        return {
          status: 400,
          body: { message: `Invalid fallback mode: ${String(event.value ?? "")}` }
        };
      }
      const updated = updateConfigFile(env, { reviewFallbackMode: event.value });
      return {
        status: 200,
        body: { ok: true, reviewFallbackMode: updated.reviewFallbackMode }
      };
    }
    if (event.id === "set-cleanup") {
      if (event.value !== "export-and-delete" && event.value !== "archive") {
        return {
          status: 400,
          body: { message: `Invalid cleanup mode: ${String(event.value ?? "")}` }
        };
      }
      const updated = updateConfigFile(env, { evalSessionCleanup: event.value });
      return {
        status: 200,
        body: { ok: true, evalSessionCleanup: updated.evalSessionCleanup }
      };
    }
    if (event.id === "reset-breaker") {
      const resetCircuitBreakerAt = writeControlReset(env);
      return { status: 200, body: { ok: true, resetCircuitBreakerAt } };
    }
    return { status: 404, body: { message: `Unknown AutoGate control: ${event.id}` } };
  };
  const handleApiAction = async (reqBody, directory) => {
    if (!reqBody || typeof reqBody !== "object" || typeof reqBody.action !== "string") {
      return { status: 400, body: { message: "Invalid action payload." } };
    }
    if (reqBody.action === "setAutoMode") {
      if (typeof reqBody.enabled !== "boolean") {
        return { status: 400, body: { message: "enabled must be a boolean." } };
      }
      updateConfigFile(env, { autoMode: reqBody.enabled });
    } else if (reqBody.action === "setFallbackMode") {
      const mode = reqBody.mode;
      if (mode !== "native" && mode !== "ntfy") {
        return { status: 400, body: { message: "mode must be 'native' or 'ntfy'." } };
      }
      updateConfigFile(env, { reviewFallbackMode: mode });
    } else if (reqBody.action === "setEvalSessionCleanup") {
      const mode = reqBody.mode;
      if (mode !== "export-and-delete" && mode !== "archive") {
        return {
          status: 400,
          body: { message: "mode must be 'export-and-delete' or 'archive'." }
        };
      }
      updateConfigFile(env, { evalSessionCleanup: mode });
    } else if (reqBody.action === "resetBreaker") {
      writeControlReset(env);
    } else {
      return { status: 404, body: { message: "Unknown action." } };
    }
    const state = await collectAutoGateSnapshot({
      env,
      directory,
      healthCache,
      pidChecker: options.pidChecker,
      trackerState
    });
    const response = { ok: true, state };
    return { status: 200, body: response };
  };
  const server = http.createServer((req, res) => {
    if (!token || req.headers.authorization !== `Bearer ${token}`) {
      sendJson(res, 401, { message: "Unauthorized" });
      return;
    }
    const parsedUrl = new URL(req.url ?? "/", "http://127.0.0.1");
    const pathname = parsedUrl.pathname;
    const method = (req.method ?? "GET").toUpperCase();
    const directory = parsedUrl.searchParams.get("directory");
    (async () => {
      try {
        if (method === "GET" && pathname === "/health") {
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === "/status") {
          if (method === "GET") {
            await waitForInitialHydration();
            const snapshot = await collectAutoGateSnapshot({
              env,
              directory,
              healthCache,
              pidChecker: options.pidChecker,
              trackerState
            });
            sendJson(res, 200, buildStatusView(snapshot));
            return;
          }
          if (method === "POST") {
            const rawBody = await readRequestBody(req);
            let event;
            try {
              event = JSON.parse(rawBody || "{}");
            } catch {
              sendJson(res, 400, { message: "Invalid JSON body." });
              return;
            }
            const result = handleStatusPost(event);
            sendJson(res, result.status, result.body);
            return;
          }
          sendJson(res, 405, { message: "Method not allowed" });
          return;
        }
        if (method === "GET" && pathname === "/api/state") {
          await waitForInitialHydration();
          const snapshot = await collectAutoGateSnapshot({
            env,
            directory,
            sessionId: parsedUrl.searchParams.get("sessionId"),
            verdict: parsedUrl.searchParams.get("verdict"),
            query: parsedUrl.searchParams.get("q"),
            healthCache,
            pidChecker: options.pidChecker,
            trackerState
          });
          sendJson(res, 200, snapshot);
          return;
        }
        if (method === "GET" && pathname === "/api/eval") {
          const id = parsedUrl.searchParams.get("id")?.trim();
          if (!id) {
            sendJson(res, 400, { ok: false, message: "Missing required 'id' query parameter." });
            return;
          }
          const dbPath = resolveEffectiveEvalDbFile(env, directory, options.pidChecker);
          const detail = getEvaluationDetail(dbPath, id);
          if (!detail) {
            sendJson(res, 404, { ok: false, message: `Evaluation not found: ${id}` });
            return;
          }
          sendJson(res, 200, { ok: true, detail });
          return;
        }
        if (method === "POST" && pathname === "/api/action") {
          const rawBody = await readRequestBody(req);
          let payload;
          try {
            payload = JSON.parse(rawBody || "{}");
          } catch {
            sendJson(res, 400, { message: "Invalid JSON body." });
            return;
          }
          const result = await handleApiAction(payload, directory);
          sendJson(res, result.status, result.body);
          return;
        }
        sendJson(res, 404, { message: `Not found: ${pathname}` });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Internal AutoGate service error.";
        if (!res.headersSent) {
          sendJson(res, 500, { message });
        }
      }
    })();
  });
  if (opencodeUrl && token && options.enableOpenCodeStream !== false) {
    watcher = startOpenCodeEventWatcher({
      opencodeUrl,
      token,
      state: trackerState,
      fetchImpl: options.fetchImpl,
      onMarksInvalidated: () => {
        if (options.enableMarksLoop !== false) {
          syncSessionMarks();
        }
      }
    });
  }
  let timer = null;
  if (options.enableMarksLoop !== false) {
    const intervalMs = options.marksIntervalMs ?? 3000;
    timer = setInterval(() => {
      syncSessionMarks();
    }, intervalMs);
    timer.unref?.();
    syncSessionMarks();
  }
  server.on("close", () => {
    serverClosed = true;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    watcher?.stop();
    watcher = null;
  });
  return server;
};
var isMainEntry = () => {
  const entry = process.argv[1];
  if (!entry)
    return false;
  try {
    return path2.resolve(fileURLToPath(import.meta.url)) === path2.resolve(entry);
  } catch {
    return true;
  }
};
if (process.env.OPENCHAMBER_SERVICE_PORT && isMainEntry()) {
  const port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
  const server = createAutoGateServiceServer({ env: process.env });
  server.listen(port, "127.0.0.1");
}
export {
  createAutoGateServiceServer
};
