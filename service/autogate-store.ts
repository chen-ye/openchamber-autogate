import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync, type SQLInputValue, type SQLOutputValue } from "node:sqlite";
import { zstdDecompressSync } from "node:zlib";
import type {
  GuestStatusRow,
  GuestStatusTone,
  GuestStatusView,
  ServiceMark,
} from "@openchamber/sdk";
import type {
  AutoGateEvalDetail,
  AutoGateS2Message,
  AutoGateS2SessionDetail,
  AutoGateS2ToolCall,
  AutoGateSessionSummary,
  AutoGateStateSnapshot,
  CircuitBreakerState,
  ClassifierVerdict,
  EvalSessionCleanupMode,
  EvalStatsSummary,
  LiveRuntimeState,
  NormalizedCascadeTrace,
  NormalizedEvalEntry,
  ReviewFallbackMode,
  RuntimeInFlightItem,
  RuntimeLastVerdict,
  SanitizedAutoGateConfig,
  SystemOneExecutionMode,
  SystemOneHealthState,
} from "../shared/types.ts";
import {
  countOpenUnsurePermissions,
  DEFAULT_MARK_STALE_WINDOW_MS,
  evalCompletedAt,
  hasOpenUnsurePermission,
  isEvaluationActive,
  isInFlightItemResolved,
  recordObservedAllowVerdict,
  recordObservedRuntimeVerdict,
  resolveEffectiveSessionVerdict,
  type OpenCodeTrackerState,
} from "./opencode-tracker.ts";

export const DEFAULT_SYSTEM_ONE_ENDPOINT = "http://127.0.0.1:4006/v1/systemone";
export const DEFAULT_SYSTEM_ONE_MODEL = "gemini-decision-1";
export const DEFAULT_SYSTEM_ONE_TIMEOUT_MS = 4000;
export const DEFAULT_CLASSIFIER_MODEL = "google/gemini-3.5-flash-lite";
export const DEFAULT_CLASSIFIER_TIMEOUT_MS = 45000;
export const DEFAULT_CONSECUTIVE_BLOCK_THRESHOLD = 3;
export const EVAL_MAX_ENTRIES = 200;
export const EVAL_STORE_BUSY_TIMEOUT_MS = 5000;
export const SYSTEM_ONE_HEALTH_TIMEOUT_MS = 800;
export const SYSTEM_ONE_HEALTH_CACHE_TTL_MS = 3000;
export const MARK_STALE_WINDOW_MS = DEFAULT_MARK_STALE_WINDOW_MS;
export const MAX_S2_PAYLOAD_DECOMPRESSED_BYTES = 6 * 1024 * 1024;

export interface AutoGateEnv {
  [key: string]: string | undefined;
}

export interface AutoGateConfigPaths {
  configPath: string;
  configDir: string;
  runtimeDir: string;
  controlPath: string;
}

export type SystemOneProbeFn = (
  healthUrl: string,
  timeoutMs: number,
) => Promise<{ reachable: boolean; statusCode?: number; latencyMs?: number; error?: string }>;

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === "object" && val !== null && !Array.isArray(val);

const getHomeDir = (env: AutoGateEnv): string => {
  const envHome = env.HOME?.trim();
  return envHome && envHome.length > 0 ? envHome : os.homedir();
};

export const expandHomePath = (inputPath: string, env: AutoGateEnv = process.env): string => {
  if (inputPath.startsWith("~/")) {
    return path.join(getHomeDir(env), inputPath.slice(2));
  }
  if (inputPath === "~") {
    return getHomeDir(env);
  }
  return inputPath;
};

export const resolveConfigPaths = (env: AutoGateEnv = process.env): AutoGateConfigPaths => {
  const explicitConfig = env.AUTOGATE_CONFIG?.trim();
  let configPath: string;
  let configDir: string;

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
    controlPath: path.join(configDir, "control.json"),
  };
};

const parseBooleanLike = (val: unknown): boolean | undefined => {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.toLowerCase().trim();
    if (lower === "true" || lower === "1" || lower === "on") return true;
    if (lower === "false" || lower === "0" || lower === "off") return false;
  }
  return undefined;
};

const parsePositiveNum = (val: unknown, fallback: number): number => {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) return val;
  if (typeof val === "string" && val.trim().length > 0) {
    const parsed = Number(val.trim());
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return fallback;
};

const normalizeFallbackMode = (val: unknown): ReviewFallbackMode | undefined => {
  if (typeof val !== "string") return undefined;
  const lower = val.toLowerCase().trim();
  if (lower === "native" || lower === "terminal" || lower === "desk") return "native";
  if (lower === "ntfy" || lower === "mobile" || lower === "remote") return "ntfy";
  return undefined;
};

const normalizeExecutionMode = (val: unknown): SystemOneExecutionMode =>
  val === "cascade" ? "cascade" : "race";

export const normalizeEvalSessionCleanup = (
  val: unknown,
  fallback: EvalSessionCleanupMode = "export-and-delete",
): EvalSessionCleanupMode => {
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "export-and-delete") return "export-and-delete";
    if (lower === "archive") return "archive";
  }
  return fallback;
};

const normalizeVerdict = (val: unknown): ClassifierVerdict | null => {
  if (typeof val !== "string") return null;
  const upper = val.toUpperCase().trim();
  if (upper === "ALLOW" || upper === "BLOCK" || upper === "UNSURE") {
    return upper;
  }
  return null;
};

const truncateText = (text: string, maxLen: number): string => {
  const singleLine = text.replace(/\s+/g, " ").trim();
  if (singleLine.length <= maxLen) return singleLine;
  if (maxLen <= 1) return singleLine.slice(0, maxLen);
  return `${singleLine.slice(0, maxLen - 1)}…`;
};

const readJsonObjectSafe = (filePath: string): { exists: boolean; data: Record<string, unknown> } => {
  try {
    if (!fs.existsSync(filePath)) {
      return { exists: false, data: {} };
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return { exists: true, data: isRecord(parsed) ? parsed : {} };
  } catch {
    return { exists: false, data: {} };
  }
};

export const loadSanitizedConfig = (env: AutoGateEnv = process.env): SanitizedAutoGateConfig => {
  const paths = resolveConfigPaths(env);
  const { exists, data: raw } = readJsonObjectSafe(paths.configPath);

  const autoMode =
    parseBooleanLike(env.AUTOGATE_AUTO_MODE) ??
    parseBooleanLike(env.OPENCODE_AUTO_MODE) ??
    parseBooleanLike(raw.autoMode) ??
    true;

  const ompObj = isRecord(raw.omp) ? raw.omp : {};
  const reviewFallbackMode =
    normalizeFallbackMode(env.AUTOGATE_FALLBACK) ??
    normalizeFallbackMode(raw.reviewFallbackMode) ??
    normalizeFallbackMode(raw.fallbackMode) ??
    normalizeFallbackMode(ompObj.reviewFallbackMode) ??
    "ntfy";

  const classifierModel =
    (typeof env.CLASSIFIER_MODEL === "string" && env.CLASSIFIER_MODEL.trim()) ||
    (typeof raw.classifierModel === "string" && raw.classifierModel.trim()) ||
    DEFAULT_CLASSIFIER_MODEL;

  const classifierTimeout = parsePositiveNum(
    env.CLASSIFIER_TIMEOUT ?? raw.classifierTimeout,
    DEFAULT_CLASSIFIER_TIMEOUT_MS,
  );

  const consecutiveBlockThreshold = Math.max(
    1,
    Math.floor(
      parsePositiveNum(
        env.CONSECUTIVE_BLOCK_THRESHOLD ?? raw.consecutiveBlockThreshold,
        DEFAULT_CONSECUTIVE_BLOCK_THRESHOLD,
      ),
    ),
  );

  const notifyOnVerdict =
    parseBooleanLike(env.AUTOGATE_NOTIFY_ON_VERDICT) ??
    parseBooleanLike(raw.notifyOnVerdict) ??
    true;

  const rawNtfyServer =
    (typeof env.NTFY_SERVER === "string" && env.NTFY_SERVER.trim()) ||
    (typeof raw.ntfyServer === "string" && raw.ntfyServer.trim()) ||
    "https://ntfy.sh";
  let ntfyServer = "https://ntfy.sh";
  try {
    ntfyServer = new URL(rawNtfyServer).toString().replace(/\/$/, "");
  } catch {
    ntfyServer = "https://ntfy.sh";
  }

  const ntfyTopic =
    (typeof env.AUTOGATE_NTFY_TOPIC === "string" && env.AUTOGATE_NTFY_TOPIC.trim()) ||
    (typeof env.NTFY_TOPIC === "string" && env.NTFY_TOPIC.trim()) ||
    (typeof raw.ntfyTopic === "string" && raw.ntfyTopic.trim()) ||
    "autogate";

  const hasNtfyToken = Boolean(
    (typeof env.NTFY_TOKEN === "string" && env.NTFY_TOKEN.trim()) ||
      (typeof env.AUTOGATE_NTFY_TOKEN === "string" && env.AUTOGATE_NTFY_TOKEN.trim()) ||
      (typeof raw.ntfyToken === "string" && raw.ntfyToken.trim()),
  );

  const opencodeObj = isRecord(raw.opencode) ? raw.opencode : {};

  const rawEvalDb =
    nonEmptyString(env.AUTOGATE_EVAL_DB) ??
    nonEmptyString(opencodeObj.evalDbFile) ??
    nonEmptyString(raw.evalDbFile) ??
    nonEmptyString(ompObj.evalDbFile) ??
    "";
  const evalDbFile = rawEvalDb
    ? rawEvalDb === ":memory:"
      ? ":memory:"
      : path.resolve(expandHomePath(rawEvalDb, env))
    : path.join(paths.configDir, "evals.db");

  const rawEvalSessionCleanup =
    nonEmptyString(env.AUTOGATE_EVAL_SESSION_CLEANUP) ??
    nonEmptyString(opencodeObj.evalSessionCleanup) ??
    nonEmptyString(raw.evalSessionCleanup);
  const evalSessionCleanup = normalizeEvalSessionCleanup(
    rawEvalSessionCleanup,
    "export-and-delete",
  );

  const rawS1 = isRecord(raw.systemOne) ? raw.systemOne : {};
  const s1Enabled =
    parseBooleanLike(env.AUTOGATE_SYSTEM_ONE_ENABLED) ??
    parseBooleanLike(rawS1.enabled) ??
    false;
  const s1Mode = normalizeExecutionMode(env.AUTOGATE_SYSTEM_ONE_MODE ?? rawS1.executionMode);
  const s1Endpoint =
    (typeof env.AUTOGATE_SYSTEM_ONE_ENDPOINT === "string" && env.AUTOGATE_SYSTEM_ONE_ENDPOINT.trim()) ||
    (typeof rawS1.endpoint === "string" && rawS1.endpoint.trim()) ||
    DEFAULT_SYSTEM_ONE_ENDPOINT;
  const s1Model =
    (typeof env.AUTOGATE_SYSTEM_ONE_MODEL === "string" && env.AUTOGATE_SYSTEM_ONE_MODEL.trim()) ||
    (typeof rawS1.model === "string" && rawS1.model.trim()) ||
    DEFAULT_SYSTEM_ONE_MODEL;
  const s1Timeout = parsePositiveNum(
    env.AUTOGATE_SYSTEM_ONE_TIMEOUT_MS ?? rawS1.timeoutMs,
    DEFAULT_SYSTEM_ONE_TIMEOUT_MS,
  );
  const hasApiKey = Boolean(
    (typeof env.AUTOGATE_SYSTEM_ONE_API_KEY === "string" && env.AUTOGATE_SYSTEM_ONE_API_KEY.trim()) ||
      (typeof rawS1.apiKey === "string" && rawS1.apiKey.trim()),
  );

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
      hasApiKey,
    },
  };
};

export const atomicWriteJson = (filePath: string, payload: unknown): void => {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `.${path.basename(filePath)}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch {
      // Ignore temp cleanup error
    }
    throw err;
  }
};

export const updateConfigFile = (
  env: AutoGateEnv,
  patch: Partial<{
    autoMode: boolean;
    reviewFallbackMode: ReviewFallbackMode;
    evalSessionCleanup: EvalSessionCleanupMode;
  }>,
): SanitizedAutoGateConfig => {
  const paths = resolveConfigPaths(env);
  let existing: Record<string, unknown> = {};
  if (fs.existsSync(paths.configPath)) {
    const rawText = fs.readFileSync(paths.configPath, "utf8").trim();
    if (rawText.length > 0) {
      const parsed: unknown = JSON.parse(rawText);
      if (!isRecord(parsed)) {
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
    if (isRecord(existing.opencode) && "evalSessionCleanup" in existing.opencode) {
      existing.opencode = {
        ...existing.opencode,
        evalSessionCleanup: patch.evalSessionCleanup,
      };
    }
  }

  atomicWriteJson(paths.configPath, existing);
  return loadSanitizedConfig(env);
};

export const readControlResetAt = (env: AutoGateEnv = process.env): number | null => {
  const paths = resolveConfigPaths(env);
  const { exists, data } = readJsonObjectSafe(paths.controlPath);
  if (!exists) return null;
  const ts = data.resetCircuitBreakerAt;
  return typeof ts === "number" && Number.isFinite(ts) && ts > 0 ? ts : null;
};

export const writeControlReset = (
  env: AutoGateEnv = process.env,
  timestamp: number = Date.now(),
): number => {
  const paths = resolveConfigPaths(env);
  const { exists, data } = readJsonObjectSafe(paths.controlPath);
  const next: Record<string, unknown> = exists ? { ...data } : {};
  next.resetCircuitBreakerAt = timestamp;
  atomicWriteJson(paths.controlPath, next);
  return timestamp;
};

export const isPidAlive = (pid: unknown): pid is number => {
  if (typeof pid !== "number" || !Number.isInteger(pid) || pid <= 0) {
    return false;
  }
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    return code === "EPERM";
  }
};

const normalizeInFlightItem = (
  raw: unknown,
  idx: number,
  defaultWorkspaceRoot: string,
): RuntimeInFlightItem | null => {
  if (!isRecord(raw)) return null;
  const id =
    (typeof raw.id === "string" && raw.id.trim()) ||
    (typeof raw.requestID === "string" && raw.requestID.trim()) ||
    `inflight-${idx}`;
  const sessionID =
    (typeof raw.sessionID === "string" && raw.sessionID.trim()) ||
    (typeof raw.sessionId === "string" && raw.sessionId.trim()) ||
    "";
  const toolName =
    (typeof raw.toolName === "string" && raw.toolName.trim()) ||
    (typeof raw.action === "string" && raw.action.trim()) ||
    "permission";
  const commandString =
    typeof raw.commandString === "string" && raw.commandString.trim()
      ? raw.commandString.trim()
      : typeof raw.command === "string" && raw.command.trim()
        ? raw.command.trim()
        : undefined;
  const workspaceRoot =
    typeof raw.workspaceRoot === "string" && raw.workspaceRoot.trim()
      ? raw.workspaceRoot.trim()
      : typeof raw.directory === "string" && raw.directory.trim()
        ? raw.directory.trim()
        : defaultWorkspaceRoot;
  const reason = typeof raw.reason === "string" && raw.reason.trim() ? raw.reason.trim() : undefined;
  const stage = typeof raw.stage === "string" && raw.stage.trim() ? raw.stage.trim() : undefined;
  const status =
    (typeof raw.status === "string" && raw.status.trim() ? raw.status.trim() : undefined) ?? stage;
  const awaitingReview =
    typeof raw.awaitingReview === "boolean"
      ? raw.awaitingReview
      : stage === "evaluating" || status === "evaluating" || status === "classifying"
        ? false
        : true;
  const startedAt =
    typeof raw.startedAt === "number" && Number.isFinite(raw.startedAt)
      ? raw.startedAt
      : undefined;

  return {
    id,
    sessionID,
    toolName,
    ...(commandString ? { commandString } : {}),
    ...(workspaceRoot ? { workspaceRoot } : {}),
    ...(reason ? { reason } : {}),
    awaitingReview,
    ...(status ? { status } : {}),
    ...(startedAt !== undefined ? { startedAt } : {}),
  };
};

const normalizeRuntimeLastVerdict = (raw: unknown): RuntimeLastVerdict | null => {
  if (!isRecord(raw)) return null;
  const verdict = normalizeVerdict(raw.verdict);
  if (!verdict) return null;
  const timestamp =
    typeof raw.timestamp === "number" && Number.isFinite(raw.timestamp)
      ? raw.timestamp
      : typeof raw.timestamp === "string" && Number.isFinite(Date.parse(raw.timestamp))
        ? Date.parse(raw.timestamp)
        : Date.now();
  return {
    timestamp,
    ...(typeof raw.sessionID === "string" && raw.sessionID.trim()
      ? { sessionID: raw.sessionID.trim() }
      : {}),
    ...(typeof raw.toolName === "string" && raw.toolName.trim()
      ? { toolName: raw.toolName.trim() }
      : {}),
    ...(typeof raw.commandString === "string" && raw.commandString.trim()
      ? { commandString: raw.commandString.trim() }
      : {}),
    verdict,
    ...(typeof raw.reason === "string" && raw.reason.trim()
      ? { reason: raw.reason.trim() }
      : {}),
    ...(typeof raw.riskLevel === "string" && raw.riskLevel.trim()
      ? { riskLevel: raw.riskLevel.trim() }
      : typeof raw.risk_level === "string" && raw.risk_level.trim()
        ? { riskLevel: raw.risk_level.trim() }
        : {}),
    ...(typeof raw.durationMs === "number" && Number.isFinite(raw.durationMs)
      ? { durationMs: raw.durationMs }
      : {}),
  };
};

export const loadLiveRuntimes = (
  env: AutoGateEnv = process.env,
  pidChecker: (pid: unknown) => boolean = isPidAlive,
): LiveRuntimeState[] => {
  const paths = resolveConfigPaths(env);
  if (!fs.existsSync(paths.runtimeDir)) return [];

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(paths.runtimeDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const runtimes: LiveRuntimeState[] = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    const filePath = path.join(paths.runtimeDir, entry.name);
    let parsed: unknown;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch {
      continue;
    }
    if (!isRecord(parsed) || !pidChecker(parsed.pid)) continue;
    const pid = parsed.pid as number;

    const workspaceRoot =
      typeof parsed.workspaceRoot === "string" ? parsed.workspaceRoot.trim() : "";
    const inFlightRaw = Array.isArray(parsed.inFlight) ? parsed.inFlight : [];
    const inFlight: RuntimeInFlightItem[] = [];
    for (let i = 0; i < inFlightRaw.length; i += 1) {
      const item = normalizeInFlightItem(inFlightRaw[i], i, workspaceRoot);
      if (item) inFlight.push(item);
    }

    const consecutiveBlocks =
      typeof parsed.consecutiveBlocks === "number" &&
      Number.isFinite(parsed.consecutiveBlocks) &&
      parsed.consecutiveBlocks >= 0
        ? Math.floor(parsed.consecutiveBlocks)
        : 0;
    const consecutiveBlockThreshold = Math.max(
      1,
      Math.floor(
        parsePositiveNum(parsed.consecutiveBlockThreshold, DEFAULT_CONSECUTIVE_BLOCK_THRESHOLD),
      ),
    );

    runtimes.push({
      version: typeof parsed.version === "number" ? parsed.version : 1,
      pid,
      workspaceRoot,
      startedAt:
        typeof parsed.startedAt === "number" && Number.isFinite(parsed.startedAt)
          ? parsed.startedAt
          : 0,
      updatedAt:
        typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt)
          ? parsed.updatedAt
          : 0,
      autoMode: typeof parsed.autoMode === "boolean" ? parsed.autoMode : true,
      reviewFallbackMode: normalizeFallbackMode(parsed.reviewFallbackMode) ?? "ntfy",
      remoteReviewEnabled:
        typeof parsed.remoteReviewEnabled === "boolean" ? parsed.remoteReviewEnabled : true,
      consecutiveBlocks,
      consecutiveBlockThreshold,
      classifierModel:
        typeof parsed.classifierModel === "string" && parsed.classifierModel.trim()
          ? parsed.classifierModel.trim()
          : DEFAULT_CLASSIFIER_MODEL,
      systemOneEnabled:
        typeof parsed.systemOneEnabled === "boolean" ? parsed.systemOneEnabled : false,
      systemOneMode: normalizeExecutionMode(parsed.systemOneMode),
      evalDbFile:
        typeof parsed.evalDbFile === "string" && parsed.evalDbFile.trim()
          ? parsed.evalDbFile.trim() === ":memory:"
            ? ":memory:"
            : path.resolve(expandHomePath(parsed.evalDbFile.trim(), env))
          : "",
      evalSessionCleanup: normalizeEvalSessionCleanup(
        parsed.evalSessionCleanup,
        "export-and-delete",
      ),
      inFlight,
      lastVerdict: normalizeRuntimeLastVerdict(parsed.lastVerdict),
    });
  }

  runtimes.sort((a, b) => b.updatedAt - a.updatedAt);
  return runtimes;
};

const formatCommandPreview = (rawCommand: string): string => {
  const trimmed = rawCommand.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const parts = parsed
          .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
          .map((item) => item.trim());
        if (parts.length > 0) {
          return parts.join(" && ").replace(/\s+/g, " ");
        }
      }
    } catch {
      // Keep raw text when not valid JSON array
    }
  }
  return trimmed.replace(/\s+/g, " ");
};

const normalizeCascadeTrace = (raw: unknown): NormalizedCascadeTrace | undefined => {
  if (!isRecord(raw)) return undefined;
  const trace: NormalizedCascadeTrace = {};
  if (typeof raw.mode === "string" && raw.mode.trim()) trace.mode = raw.mode.trim();
  if (raw.winner === "system1" || raw.winner === "system2") trace.winner = raw.winner;
  if (typeof raw.escalationReason === "string" && raw.escalationReason.trim()) {
    trace.escalationReason = raw.escalationReason.trim();
  }
  if (typeof raw.s1LatencyMs === "number" && Number.isFinite(raw.s1LatencyMs)) {
    trace.s1LatencyMs = raw.s1LatencyMs;
  }
  if (typeof raw.s2LatencyMs === "number" && Number.isFinite(raw.s2LatencyMs)) {
    trace.s2LatencyMs = raw.s2LatencyMs;
  }
  if (typeof raw.s2Aborted === "boolean") trace.s2Aborted = raw.s2Aborted;
  if (isRecord(raw.s1Probs)) {
    const probs: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw.s1Probs)) {
      if (typeof v === "number" && Number.isFinite(v)) probs[k] = v;
    }
    if (Object.keys(probs).length > 0) trace.s1Probs = probs;
  }
  if (typeof raw.inScopeScore === "number" && Number.isFinite(raw.inScopeScore)) {
    trace.inScopeScore = raw.inScopeScore;
  }
  if (typeof raw.injectionScore === "number" && Number.isFinite(raw.injectionScore)) {
    trace.injectionScore = raw.injectionScore;
  }
  return Object.keys(trace).length > 0 ? trace : undefined;
};

const nonEmptyString = (val: unknown): string | undefined => {
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const finiteNumberOrNull = (val: unknown): number | null => {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "bigint") return Number(val);
  return null;
};

const finiteIntOrNull = (val: unknown): number | null => {
  const num = finiteNumberOrNull(val);
  return num !== null ? Math.trunc(num) : null;
};

const formatModelRef = (provider: unknown, modelId: unknown): string | undefined => {
  const id = nonEmptyString(modelId);
  const prov = nonEmptyString(provider);
  if (!id) return undefined;
  if (prov && !id.startsWith(`${prov}/`)) {
    return `${prov}/${id}`;
  }
  return id;
};

const parseCascadeJson = (
  raw: unknown,
  cascadeWinner?: unknown,
  s2Aborted?: unknown,
): NormalizedCascadeTrace | undefined => {
  let trace: NormalizedCascadeTrace | undefined;
  if (typeof raw === "string" && raw.trim().length > 0) {
    try {
      const parsed: unknown = JSON.parse(raw);
      trace = normalizeCascadeTrace(parsed);
    } catch {
      trace = undefined;
    }
  }
  const winner =
    cascadeWinner === "system1" || cascadeWinner === "system2" ? cascadeWinner : undefined;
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
      ...(typeof s2Aborted === "number" && s2Aborted !== 0 ? { s2Aborted: true } : {}),
    };
  }
  return undefined;
};

const isMissingS2TableError = (err: unknown): boolean => {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes("no such table") && msg.includes("s2_sessions");
};

const isMissingPromptTemplateTableError = (err: unknown): boolean => {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes("no such table") && msg.includes("prompt_templates");
};

const escapeSqlLikePattern = (term: string): string => {
  const escaped = term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
  return `%${escaped}%`;
};

const openReadonlyDbHandle = (dbPath: string): DatabaseSync => {
  let probeDb: DatabaseSync | null = null;
  try {
    probeDb = new DatabaseSync(dbPath, {
      readOnly: true,
      timeout: EVAL_STORE_BUSY_TIMEOUT_MS,
    });
    probeDb.exec(`PRAGMA busy_timeout = ${EVAL_STORE_BUSY_TIMEOUT_MS};`);
    // Probe sqlite_master here: on macOS Bun node:sqlite, opening a cleanly closed WAL DB
    // with readOnly: true succeeds on open() and only throws SQLITE_CANTOPEN (errcode 14) on first read.
    probeDb.prepare("SELECT 1 FROM sqlite_master LIMIT 1").get();
    return probeDb;
  } catch (err) {
    if (probeDb && probeDb.isOpen) {
      try {
        probeDb.close();
      } catch {
        // Ignore close errors
      }
    }
    const code = (err as { errcode?: unknown; code?: unknown } | null)?.errcode;
    const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
    if (code !== 14 && !msg.includes("unable to open database file")) {
      throw err;
    }
    const db = new DatabaseSync(dbPath, {
      timeout: EVAL_STORE_BUSY_TIMEOUT_MS,
    });
    db.exec(`PRAGMA busy_timeout = ${EVAL_STORE_BUSY_TIMEOUT_MS}; PRAGMA query_only = ON;`);
    return db;
  }
};

const withReadonlyDb = <T>(dbPath: string, fallback: T, fn: (db: DatabaseSync) => T): T => {
  const trimmed = dbPath.trim();
  if (!trimmed || trimmed === ":memory:") return fallback;

  try {
    if (!fs.existsSync(trimmed)) return fallback;
    const stat = fs.statSync(trimmed);
    if (!stat.isFile() || stat.size <= 0) return fallback;
  } catch {
    return fallback;
  }

  let db: DatabaseSync | null = null;
  try {
    db = openReadonlyDbHandle(trimmed);
    return fn(db);
  } catch {
    return fallback;
  } finally {
    if (db && db.isOpen) {
      try {
        db.close();
      } catch {
        // Ignore close errors
      }
    }
  }
};

const rowToNormalizedEvalEntry = (row: Record<string, SQLOutputValue>): NormalizedEvalEntry => {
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
    ...(s2SessionID ? { s2SessionID } : {}),
    ...(actionId ? { actionId } : {}),
    toolName: nonEmptyString(row.tool_name) ?? "permission",
    commandString,
    commandPreview,
    ...(targetPath ? { targetPath } : {}),
    ...(workspaceRoot ? { workspaceRoot } : {}),
    ...(userPrompt ? { userPrompt } : {}),
    ...(reasoning ? { reasoning } : {}),
    ...(thinking ? { thinking } : {}),
    verdict: normalizeVerdict(row.verdict) ?? "UNSURE",
    ...(riskLevel ? { riskLevel } : {}),
    ...(userAuthorization ? { userAuthorization } : {}),
    durationMs: Math.max(0, finiteIntOrNull(row.duration_ms) ?? 0),
    sourceFormat: nonEmptyString(row.source_format) ?? "opencode",
    ...(model ? { model } : {}),
    ...(promptTokens !== null ? { promptTokens } : {}),
    ...(outputTokens !== null ? { outputTokens } : {}),
    ...(reasoningTokens !== null ? { reasoningTokens } : {}),
    ...(cost !== null ? { cost } : {}),
    ...(attempts !== null ? { attempts } : {}),
    ...(error ? { error } : {}),
    ...(s2Aborted ? { s2Aborted } : {}),
    ...(sourceOrigin ? { sourceOrigin } : {}),
    hasS2Session,
    ...(cascade ? { cascade } : {}),
  };
};

export interface EvalQueryOptions {
  sessionId?: string | null;
  verdict?: string | null;
  query?: string | null;
  limit?: number;
}

const queryEvaluationsWithDb = (
  db: DatabaseSync,
  options: EvalQueryOptions = {},
): NormalizedEvalEntry[] => {
  const clauses: string[] = [];
  const params: SQLInputValue[] = [];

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
    clauses.push(
      `(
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
      )`,
    );
    params.push(
      pattern,
      pattern,
      pattern,
      pattern,
      pattern,
      pattern,
      pattern,
      pattern,
      pattern,
      pattern,
    );
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rawLimit =
    typeof options.limit === "number" && Number.isFinite(options.limit) && options.limit > 0
      ? Math.trunc(options.limit)
      : EVAL_MAX_ENTRIES;
  const limit = Math.max(1, Math.min(1000, rawLimit));

  const queryParams = [...params, limit];
  try {
    const rows = db
      .prepare(
        `SELECT
           e.*,
           CASE WHEN s.s2_session_id IS NOT NULL THEN 1 ELSE 0 END AS has_s2_session
         FROM evaluations e
         LEFT JOIN s2_sessions s ON s.s2_session_id = e.s2_session_id
         ${whereSql}
         ORDER BY e.timestamp DESC, e.rowid DESC
         LIMIT ?`,
      )
      .all(...queryParams);
    return rows.map((row) => rowToNormalizedEvalEntry(row));
  } catch (err) {
    if (!isMissingS2TableError(err)) {
      throw err;
    }
    const rows = db
      .prepare(
        `SELECT e.*, 0 AS has_s2_session
         FROM evaluations e
         ${whereSql}
         ORDER BY e.timestamp DESC, e.rowid DESC
         LIMIT ?`,
      )
      .all(...queryParams);
    return rows.map((row) => rowToNormalizedEvalEntry(row));
  }
};

export const queryEvaluations = (
  dbPath: string,
  options: EvalQueryOptions = {},
): NormalizedEvalEntry[] => {
  return withReadonlyDb(dbPath, [], (db) => queryEvaluationsWithDb(db, options));
};

const parseToolInputValue = (val: unknown): unknown => {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (
      (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))
    ) {
      try {
        return JSON.parse(trimmed) as unknown;
      } catch {
        return val;
      }
    }
    return val;
  }
  return val;
};

const extractModelFromRecord = (raw: unknown): string | undefined => {
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim();
  }
  if (!isRecord(raw)) return undefined;
  const modelVal = raw.model;
  if (typeof modelVal === "string" && modelVal.trim().length > 0) {
    return modelVal.trim();
  }
  if (isRecord(modelVal)) {
    const formatted = formatModelRef(
      modelVal.providerID ?? modelVal.providerId ?? modelVal.provider,
      modelVal.id ?? modelVal.modelID ?? modelVal.modelId,
    );
    if (formatted) return formatted;
  }
  const direct = formatModelRef(
    raw.providerID ?? raw.providerId ?? raw.modelProvider,
    raw.modelID ?? raw.modelId,
  );
  if (direct) return direct;
  if (isRecord(raw.info)) {
    return extractModelFromRecord(raw.info);
  }
  return undefined;
};

const pickToolOutput = (...candidates: unknown[]): unknown => {
  for (const val of candidates) {
    if (val === undefined || val === null) continue;
    if (typeof val === "string" && val.length === 0) continue;
    return val;
  }
  return undefined;
};

const extractPartsContent = (
  parts: readonly unknown[],
): {
  textSegments: string[];
  reasoningSegments: string[];
  toolCalls: AutoGateS2ToolCall[];
} => {
  const textSegments: string[] = [];
  const reasoningSegments: string[] = [];
  const toolCalls: AutoGateS2ToolCall[] = [];

  for (const item of parts) {
    if (typeof item === "string") {
      if (item.trim().length > 0) {
        textSegments.push(item);
      }
      continue;
    }
    if (!isRecord(item)) continue;

    const partType = typeof item.type === "string" ? item.type.toLowerCase() : "";
    const fn = isRecord(item.function) ? item.function : undefined;
    const state = isRecord(item.state) ? item.state : undefined;

    if (partType === "reasoning" || partType === "thinking" || partType === "reasoning_text") {
      const thought =
        nonEmptyString(item.text) ??
        nonEmptyString(item.thinking) ??
        nonEmptyString(item.reasoning) ??
        nonEmptyString(item.reasoning_content);
      if (thought && !reasoningSegments.includes(thought)) {
        reasoningSegments.push(thought);
      }
      continue;
    }

    const isToolPart =
      partType === "tool" ||
      partType === "tool_use" ||
      partType === "toolcall" ||
      partType === "tool_call" ||
      typeof item.tool === "string" ||
      Boolean(fn) ||
      (typeof item.name === "string" &&
        partType !== "text" &&
        partType !== "input_text" &&
        partType !== "output_text" &&
        partType !== "tool_result");

    if (isToolPart) {
      const name =
        nonEmptyString(item.tool) ??
        nonEmptyString(item.name) ??
        nonEmptyString(fn?.name) ??
        "tool";
      const id = nonEmptyString(item.callID) ?? nonEmptyString(item.id);
      const status = nonEmptyString(state?.status) ?? nonEmptyString(item.status);
      const rawInput =
        state?.input ??
        item.input ??
        item.args ??
        item.arguments ??
        fn?.arguments ??
        fn?.args;
      const rawOutput = pickToolOutput(state?.output, state?.error, item.output, item.result);

      toolCalls.push({
        ...(id ? { id } : {}),
        name,
        ...(status ? { status } : {}),
        ...(rawInput !== undefined ? { input: parseToolInputValue(rawInput) } : {}),
        ...(rawOutput !== undefined ? { output: parseToolInputValue(rawOutput) } : {}),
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

const parseTimestampMs = (raw: unknown): number | null => {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string" && raw.trim().length > 0) {
    const num = Number(raw.trim());
    if (Number.isFinite(num) && num > 0) return num;
    const parsed = Date.parse(raw.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

const normalizeS2Message = (raw: unknown): AutoGateS2Message | null => {
  if (!isRecord(raw)) return null;
  const info = isRecord(raw.info) ? raw.info : undefined;
  const role =
    nonEmptyString(raw.role) ??
    nonEmptyString(info?.role) ??
    nonEmptyString(raw.type) ??
    "unknown";

  const combinedParts: unknown[] = [
    ...(Array.isArray(raw.parts) ? raw.parts : []),
    ...(Array.isArray(raw.content) ? raw.content : []),
    ...(Array.isArray(raw.tool_calls) ? raw.tool_calls : []),
  ];

  const { textSegments, reasoningSegments, toolCalls } = extractPartsContent(combinedParts);

  const directText =
    nonEmptyString(raw.text) ?? (typeof raw.content === "string" ? nonEmptyString(raw.content) : undefined);
  if (directText && !textSegments.includes(directText)) {
    textSegments.unshift(directText);
  }

  const directReasoningCandidates = [
    nonEmptyString(raw.reasoning),
    nonEmptyString(raw.thinking),
    nonEmptyString(raw.reasoning_content),
    nonEmptyString(info?.reasoning),
    nonEmptyString(info?.thinking),
  ];
  for (const candidate of directReasoningCandidates) {
    if (candidate && !reasoningSegments.includes(candidate)) {
      reasoningSegments.push(candidate);
    }
  }

  const model = extractModelFromRecord(raw);
  const timeObj = info && isRecord(info.time) ? info.time : undefined;
  const timestamp =
    parseTimestampMs(raw.timestamp) ??
    parseTimestampMs(timeObj?.created) ??
    parseTimestampMs(raw.createdAt) ??
    undefined;

  const text = textSegments.length > 0 ? textSegments.join("\n") : undefined;
  const reasoning = reasoningSegments.length > 0 ? reasoningSegments.join("\n") : undefined;

  return {
    role,
    ...(text ? { text } : {}),
    ...(reasoning ? { reasoning } : {}),
    ...(toolCalls.length > 0 ? { toolCalls } : {}),
    ...(model ? { model } : {}),
    ...(timestamp !== undefined ? { timestamp } : {}),
  };
};

const parseS2Payload = (
  payload: unknown,
): {
  info?: Record<string, unknown>;
  messages: AutoGateS2Message[];
  toolCalls: AutoGateS2ToolCall[];
  userPrompt?: string;
  codingUserPrompt?: string;
  subagentPrompt?: string;
  reasoning?: string;
  error?: string;
  durationMs?: number;
} => {
  if (!isRecord(payload)) {
    return {
      messages: [],
      toolCalls: [],
      ...(typeof payload === "string" && payload.trim() ? { reasoning: payload.trim() } : {}),
    };
  }

  const info = isRecord(payload.info) ? payload.info : undefined;
  const rawMessages = Array.isArray(payload.messages) ? payload.messages : [];
  const messages: AutoGateS2Message[] = [];
  const toolCalls: AutoGateS2ToolCall[] = [];
  const reasoningSegments: string[] = [];

  for (const rawMsg of rawMessages) {
    const normalized = normalizeS2Message(rawMsg);
    if (!normalized) continue;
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
    if (!hasAssistant || (toolCalls.length === 0 && cap.toolCalls.length > 0)) {
      const capText = cap.textSegments.length > 0 ? cap.textSegments.join("\n") : undefined;
      const capReasoning =
        cap.reasoningSegments.length > 0 ? cap.reasoningSegments.join("\n") : undefined;
      if (capText || capReasoning || cap.toolCalls.length > 0) {
        messages.push({
          role: "assistant",
          ...(capText ? { text: capText } : {}),
          ...(capReasoning ? { reasoning: capReasoning } : {}),
          ...(cap.toolCalls.length > 0 ? { toolCalls: cap.toolCalls } : {}),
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
  const verdictObj = isRecord(payload.verdict) ? payload.verdict : undefined;
  const verdictReason = nonEmptyString(verdictObj?.reason);
  const reasoning =
    reasoningSegments.length > 0 ? reasoningSegments.join("\n\n") : verdictReason;

  const error = nonEmptyString(payload.error);
  const durationMs = finiteIntOrNull(payload.durationMs) ?? undefined;

  return {
    ...(info ? { info } : {}),
    messages,
    toolCalls,
    ...(userPrompt ? { userPrompt } : {}),
    ...(codingUserPrompt ? { codingUserPrompt } : {}),
    ...(subagentPrompt ? { subagentPrompt } : {}),
    ...(reasoning ? { reasoning } : {}),
    ...(error ? { error } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
  };
};

export const getEvaluationDetail = (
  dbPath: string,
  idOrS2SessionId: string,
): AutoGateEvalDetail | null => {
  const cleanKey = nonEmptyString(idOrS2SessionId);
  if (!cleanKey) return null;

  return withReadonlyDb<AutoGateEvalDetail | null>(dbPath, null, (db) => {
    let evalRow: Record<string, SQLOutputValue> | undefined;
    try {
      evalRow = db
        .prepare(
          `SELECT
             e.*,
             CASE WHEN s.s2_session_id IS NOT NULL THEN 1 ELSE 0 END AS has_s2_session
           FROM evaluations e
           LEFT JOIN s2_sessions s ON s.s2_session_id = e.s2_session_id
           WHERE e.id = ? OR e.s2_session_id = ?
           ORDER BY CASE WHEN e.id = ? THEN 0 ELSE 1 END
           LIMIT 1`,
        )
        .get(cleanKey, cleanKey, cleanKey);
    } catch (err) {
      if (!isMissingS2TableError(err)) throw err;
      evalRow = db
        .prepare(
          `SELECT e.*, 0 AS has_s2_session
           FROM evaluations e
           WHERE e.id = ? OR e.s2_session_id = ?
           ORDER BY CASE WHEN e.id = ? THEN 0 ELSE 1 END
           LIMIT 1`,
        )
        .get(cleanKey, cleanKey, cleanKey);
    }

    if (!evalRow) return null;
    const evaluation = rowToNormalizedEvalEntry(evalRow);

    if (!evaluation.s2SessionID) {
      return {
        evaluation,
        s2Session: null,
      };
    }

    let s2Row: Record<string, SQLOutputValue> | undefined;
    try {
      s2Row = db
        .prepare(
          `SELECT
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
           LIMIT 1`,
        )
        .get(evaluation.s2SessionID);
    } catch (err) {
      if (isMissingS2TableError(err)) {
        return { evaluation, s2Session: null };
      }
      if (!isMissingPromptTemplateTableError(err)) {
        throw err;
      }
      s2Row = db
        .prepare(
          `SELECT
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
           LIMIT 1`,
        )
        .get(evaluation.s2SessionID);
    }

    if (!s2Row) {
      return {
        evaluation,
        s2Session: null,
      };
    }

    let parsedPayload: unknown = null;
    let decompressError: string | undefined;
    const rawBlob = s2Row.payload_zstd;
    if (rawBlob instanceof Uint8Array && rawBlob.byteLength > 0) {
      try {
        const decompressed = zstdDecompressSync(rawBlob, {
          maxOutputLength: MAX_S2_PAYLOAD_DECOMPRESSED_BYTES,
        }).toString("utf8");
        try {
          parsedPayload = JSON.parse(decompressed) as unknown;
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
    const directory =
      nonEmptyString(s2Row.directory) ?? nonEmptyString(extracted.info?.directory);
    const templateHash = nonEmptyString(s2Row.template_hash);
    const model =
      formatModelRef(s2Row.model_provider, s2Row.model_id) ??
      extractModelFromRecord(extracted.info) ??
      evaluation.model;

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
    const error = decompressError
      ? `Failed to decompress S2 payload: ${decompressError}`
      : extracted.error ?? evaluation.error;

    const s2Session: AutoGateS2SessionDetail = {
      s2SessionID: String(s2Row.s2_session_id ?? evaluation.s2SessionID),
      ...(targetSessionID ? { targetSessionID } : {}),
      ...(title ? { title } : {}),
      ...(agent ? { agent } : {}),
      ...(directory ? { directory } : {}),
      status: nonEmptyString(s2Row.status) ?? "completed",
      ...(templateHash ? { templateHash } : {}),
      ...(agentConfig ? { agentConfig } : {}),
      ...(model ? { model } : {}),
      ...(promptTokens !== null && promptTokens !== undefined ? { promptTokens } : {}),
      ...(outputTokens !== null && outputTokens !== undefined ? { outputTokens } : {}),
      ...(reasoningTokens !== null && reasoningTokens !== undefined ? { reasoningTokens } : {}),
      ...(cacheReadTokens !== null ? { cacheReadTokens } : {}),
      ...(cacheWriteTokens !== null ? { cacheWriteTokens } : {}),
      ...(cost !== null && cost !== undefined ? { cost } : {}),
      messageCount,
      ...(createdAt !== null ? { createdAt } : {}),
      ...(updatedAt !== null ? { updatedAt } : {}),
      ...(archivedAt !== null ? { archivedAt } : {}),
      rawBytes: finiteIntOrNull(s2Row.raw_bytes) ?? 0,
      compressedBytes: finiteIntOrNull(s2Row.compressed_bytes) ?? 0,
      ...(extracted.userPrompt ? { userPrompt: extracted.userPrompt } : {}),
      ...(extracted.codingUserPrompt ? { codingUserPrompt: extracted.codingUserPrompt } : {}),
      ...(extracted.subagentPrompt ? { subagentPrompt: extracted.subagentPrompt } : {}),
      ...(extracted.reasoning ? { reasoning: extracted.reasoning } : {}),
      ...(error ? { error } : {}),
      ...(extracted.durationMs !== undefined ? { durationMs: extracted.durationMs } : {}),
      messages: extracted.messages,
      toolCalls: extracted.toolCalls,
    };

    return {
      evaluation,
      s2Session,
      ...(systemPrompt ? { systemPrompt } : {}),
    };
  });
};

export const resolveSystemOneHealthUrl = (endpoint: string): string => {
  try {
    return new URL("/health", endpoint).toString();
  } catch {
    return "http://127.0.0.1:4006/health";
  }
};

export const defaultSystemOneProbe: SystemOneProbeFn = async (healthUrl, timeoutMs) => {
  const started = Date.now();
  try {
    const res = await fetch(healthUrl, {
      method: "GET",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const latencyMs = Math.max(0, Date.now() - started);
    return {
      reachable: res.ok,
      statusCode: res.status,
      latencyMs,
      ...(!res.ok ? { error: `HTTP ${res.status}` } : {}),
    };
  } catch (err) {
    return {
      reachable: false,
      latencyMs: Math.max(0, Date.now() - started),
      error: err instanceof Error ? err.message : String(err),
    };
  }
};

export class SystemOneHealthCache {
  private cache = new Map<string, { state: SystemOneHealthState; expiresAt: number }>();

  constructor(
    private readonly probeFn: SystemOneProbeFn = defaultSystemOneProbe,
    private readonly ttlMs: number = SYSTEM_ONE_HEALTH_CACHE_TTL_MS,
    private readonly timeoutMs: number = SYSTEM_ONE_HEALTH_TIMEOUT_MS,
  ) {}

  async check(
    enabled: boolean,
    mode: SystemOneExecutionMode,
    endpoint: string,
    now: number = Date.now(),
  ): Promise<SystemOneHealthState> {
    const healthUrl = resolveSystemOneHealthUrl(endpoint);
    if (!enabled) {
      return {
        enabled: false,
        mode,
        endpoint,
        healthUrl,
        reachable: false,
        checkedAt: now,
      };
    }

    const cached = this.cache.get(healthUrl);
    if (cached && now < cached.expiresAt) {
      return {
        ...cached.state,
        enabled,
        mode,
        endpoint,
      };
    }

    const result = await this.probeFn(healthUrl, this.timeoutMs);
    const checkedAt = Date.now();
    const state: SystemOneHealthState = {
      enabled,
      mode,
      endpoint,
      healthUrl,
      reachable: result.reachable,
      checkedAt,
      ...(result.latencyMs !== undefined ? { latencyMs: result.latencyMs } : {}),
      ...(result.statusCode !== undefined ? { statusCode: result.statusCode } : {}),
      ...(result.error ? { error: result.error } : {}),
    };
    this.cache.set(healthUrl, { state, expiresAt: checkedAt + this.ttlMs });
    return state;
  }

  clear(): void {
    this.cache.clear();
  }
}

const emptyEvalStats = (): EvalStatsSummary => ({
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
  totalCost: 0,
});

const computeEvalStatsWithDb = (db: DatabaseSync): EvalStatsSummary => {
  const row = db
    .prepare(
      `SELECT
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
       FROM evaluations`,
    )
    .get();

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
    s1FastPathPct: total > 0 ? Math.round((s1FastPathCount / total) * 100) : 0,
    s2SessionCount,
    promptTemplateCount,
    totalPromptTokens: finiteIntOrNull(row?.total_prompt_tokens) ?? 0,
    totalOutputTokens: finiteIntOrNull(row?.total_output_tokens) ?? 0,
    totalReasoningTokens: finiteIntOrNull(row?.total_reasoning_tokens) ?? 0,
    totalCost: finiteNumberOrNull(row?.total_cost) ?? 0,
  };
};

const computeEvalStatsFromEntries = (entries: readonly NormalizedEvalEntry[]): EvalStatsSummary => {
  let allow = 0;
  let block = 0;
  let unsure = 0;
  let latencySum = 0;
  let s1FastPathCount = 0;

  for (const entry of entries) {
    if (entry.verdict === "ALLOW") allow += 1;
    else if (entry.verdict === "BLOCK") block += 1;
    else unsure += 1;

    latencySum += entry.durationMs;
    if (entry.cascade?.winner === "system1") {
      s1FastPathCount += 1;
    }
  }

  const total = entries.length;
  const avgLatencyMs = total > 0 ? Math.round(latencySum / total) : 0;
  const s1FastPathPct = total > 0 ? Math.round((s1FastPathCount / total) * 100) : 0;

  return {
    total,
    allow,
    block,
    unsure,
    avgLatencyMs,
    s1FastPathCount,
    s1FastPathPct,
  };
};

export function computeEvalStats(dbPath: string): EvalStatsSummary;
export function computeEvalStats(entries: readonly NormalizedEvalEntry[]): EvalStatsSummary;
export function computeEvalStats(
  source: string | readonly NormalizedEvalEntry[],
): EvalStatsSummary {
  if (typeof source === "string") {
    return withReadonlyDb(source, emptyEvalStats(), computeEvalStatsWithDb);
  }
  return computeEvalStatsFromEntries(source);
}

export const RECENT_SESSIONS_MAX = 12;
export const SESSION_ITEMS_MAX = 8;

export interface BuildRecentSessionsOptions {
  now?: number;
  trackerState?: OpenCodeTrackerState;
  runtimes?: readonly LiveRuntimeState[];
}

const pickNewestDbEvalBySession = (
  evaluations: readonly NormalizedEvalEntry[],
): Map<string, NormalizedEvalEntry> => {
  const map = new Map<string, NormalizedEvalEntry>();
  for (const entry of evaluations) {
    const sid = entry.sessionID.trim();
    if (!sid) continue;
    const prev = map.get(sid);
    if (!prev) {
      map.set(sid, entry);
      continue;
    }
    const entryCompleted = evalCompletedAt(entry);
    const prevCompleted = evalCompletedAt(prev);
    if (
      entryCompleted > prevCompleted ||
      (entryCompleted === prevCompleted && entry.timestamp > prev.timestamp)
    ) {
      map.set(sid, entry);
    }
  }
  return map;
};

export const buildRecentSessions = (
  evaluations: readonly NormalizedEvalEntry[],
  inFlight: readonly RuntimeInFlightItem[],
  options: BuildRecentSessionsOptions = {},
): AutoGateSessionSummary[] => {
  const now = options.now ?? Date.now();
  const runtimes = options.runtimes ?? [];
  const bySession = new Map<
    string,
    { evals: NormalizedEvalEntry[]; inFlight: RuntimeInFlightItem[] }
  >();

  const ensureBucket = (sessionID: string) => {
    let bucket = bySession.get(sessionID);
    if (!bucket) {
      bucket = { evals: [], inFlight: [] };
      bySession.set(sessionID, bucket);
    }
    return bucket;
  };

  for (const entry of evaluations) {
    const sid = entry.sessionID.trim();
    if (!sid) continue;
    ensureBucket(sid).evals.push(entry);
  }

  for (const item of inFlight) {
    const sid = item.sessionID.trim();
    if (!sid) continue;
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
      if (
        sid &&
        sid !== "default-session" &&
        ses.lastRuntimeVerdict &&
        now - ses.lastRuntimeVerdict.timestamp <= MARK_STALE_WINDOW_MS
      ) {
        ensureBucket(sid);
      }
    }
  }

  const summaries: AutoGateSessionSummary[] = [];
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
    const effectiveVerdict = resolveEffectiveSessionVerdict(
      sessionID,
      newestEval,
      runtimes,
      options.trackerState,
    );

    let maxInFlightAt = 0;
    for (const item of sortedInFlight) {
      if (typeof item.startedAt === "number" && item.startedAt > maxInFlightAt) {
        maxInFlightAt = item.startedAt;
      }
    }
    const latestAt = Math.max(
      effectiveVerdict?.timestamp ?? 0,
      newestEval?.timestamp ?? 0,
      maxInFlightAt,
    );

    let latestToolName = "permission";
    let latestCommandPreview = "";
    if (
      newestInFlight &&
      (!newestEval || (newestInFlight.startedAt ?? Number.MAX_SAFE_INTEGER) >= newestEval.timestamp)
    ) {
      latestToolName = newestInFlight.toolName;
      latestCommandPreview =
        formatCommandPreview(newestInFlight.commandString ?? "") || newestInFlight.toolName;
    } else if (effectiveVerdict?.fromRuntimeOnly) {
      latestToolName = effectiveVerdict.toolName || newestEval?.toolName || "permission";
      latestCommandPreview =
        formatCommandPreview(effectiveVerdict.commandString ?? "") ||
        newestEval?.commandPreview ||
        latestToolName;
    } else if (newestEval) {
      latestToolName = newestEval.toolName;
      latestCommandPreview =
        newestEval.commandPreview ||
        formatCommandPreview(newestEval.commandString) ||
        newestEval.toolName;
    }

    const openUnsureCount = countOpenUnsurePermissions(
      sessionID,
      sortedEvals,
      options.trackerState,
      now,
      MARK_STALE_WINDOW_MS,
    );
    const latestVerdictActive = effectiveVerdict
      ? isEvaluationActive(effectiveVerdict, options.trackerState, now, MARK_STALE_WINDOW_MS)
      : false;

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
      recentEvaluations: sortedEvals.slice(0, SESSION_ITEMS_MAX),
    });
  }

  summaries.sort((a, b) => {
    const aActive = a.inFlightCount > 0 ? 1 : 0;
    const bActive = b.inFlightCount > 0 ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    if (b.latestAt !== a.latestAt) return b.latestAt - a.latestAt;
    return a.sessionID.localeCompare(b.sessionID);
  });

  return summaries.slice(0, RECENT_SESSIONS_MAX);
};

const selectMatchingRuntimes = (
  runtimes: readonly LiveRuntimeState[],
  directory: string | null,
): LiveRuntimeState[] => {
  if (!directory || !directory.trim()) return [...runtimes];
  const resolvedDir = path.resolve(directory.trim());
  const matched = runtimes.filter((rt) => {
    if (!rt.workspaceRoot) return false;
    const rtRoot = path.resolve(rt.workspaceRoot);
    return resolvedDir === rtRoot || resolvedDir.startsWith(rtRoot + path.sep);
  });
  return matched.length > 0 ? matched : [...runtimes];
};

export const resolveEffectiveEvalDbFile = (
  env: AutoGateEnv = process.env,
  directory: string | null = null,
  pidChecker: (pid: unknown) => boolean = isPidAlive,
): string => {
  const config = loadSanitizedConfig(env);
  const allRuntimes = loadLiveRuntimes(env, pidChecker);
  const relevantRuntimes = selectMatchingRuntimes(allRuntimes, directory);
  return relevantRuntimes.find((rt) => rt.evalDbFile)?.evalDbFile || config.evalDbFile;
};

export interface BuildSnapshotOptions {
  env?: AutoGateEnv;
  directory?: string | null;
  sessionId?: string | null;
  verdict?: string | null;
  query?: string | null;
  healthCache?: SystemOneHealthCache;
  pidChecker?: (pid: unknown) => boolean;
  now?: number;
  trackerState?: OpenCodeTrackerState;
  includeSystemOneHealth?: boolean;
}

export const collectAutoGateSnapshot = async (
  options: BuildSnapshotOptions = {},
): Promise<AutoGateStateSnapshot> => {
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now();
  const config = loadSanitizedConfig(env);
  const allRuntimes = loadLiveRuntimes(env, options.pidChecker);
  const relevantRuntimes = selectMatchingRuntimes(allRuntimes, options.directory ?? null);
  const resetAt = readControlResetAt(env);

  const effectiveEvalDbFile =
    relevantRuntimes.find((rt) => rt.evalDbFile)?.evalDbFile || config.evalDbFile;

  const sessionFilter = nonEmptyString(options.sessionId);
  const verdictFilter = options.verdict ? normalizeVerdict(options.verdict) : null;
  const queryFilter = nonEmptyString(options.query);
  const hasFilters = Boolean(sessionFilter || verdictFilter || queryFilter);

  const dbSnapshot = withReadonlyDb(
    effectiveEvalDbFile,
    {
      allEvaluations: [] as NormalizedEvalEntry[],
      filteredEvaluations: [] as NormalizedEvalEntry[],
      stats: emptyEvalStats(),
    },
    (db) => {
      const allEvaluations = queryEvaluationsWithDb(db, { limit: EVAL_MAX_ENTRIES });
      const filteredEvaluations = hasFilters
        ? queryEvaluationsWithDb(db, {
            sessionId: sessionFilter,
            verdict: verdictFilter,
            query: queryFilter,
            limit: EVAL_MAX_ENTRIES,
          })
        : allEvaluations;
      const stats = computeEvalStatsWithDb(db);
      return { allEvaluations, filteredEvaluations, stats };
    },
  );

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

  const s1Enabled =
    config.systemOne.enabled || relevantRuntimes.some((rt) => rt.systemOneEnabled);
  const s1Mode =
    relevantRuntimes.find((rt) => rt.systemOneEnabled)?.systemOneMode ??
    config.systemOne.executionMode;

  const systemOneHealth: SystemOneHealthState =
    options.includeSystemOneHealth === false
      ? {
          enabled: s1Enabled,
          mode: s1Mode,
          endpoint: config.systemOne.endpoint,
          healthUrl: resolveSystemOneHealthUrl(config.systemOne.endpoint),
          reachable: false,
          checkedAt: now,
        }
      : await (options.healthCache ?? new SystemOneHealthCache()).check(
          s1Enabled,
          s1Mode,
          config.systemOne.endpoint,
          now,
        );

  let consecutiveBlocks = 0;
  let threshold = config.consecutiveBlockThreshold;
  for (const rt of relevantRuntimes) {
    threshold = rt.consecutiveBlockThreshold || threshold;
    const clearedByControl = resetAt !== null && rt.updatedAt > 0 && resetAt >= rt.updatedAt;
    const rtBlocks = clearedByControl ? 0 : rt.consecutiveBlocks;
    if (rtBlocks > consecutiveBlocks) consecutiveBlocks = rtBlocks;
  }

  const breaker: CircuitBreakerState = {
    consecutiveBlocks,
    threshold,
    tripped: consecutiveBlocks >= threshold,
    resetCircuitBreakerAt: resetAt,
  };

  const inFlight: RuntimeInFlightItem[] = [];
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
    runtimes: relevantRuntimes,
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
    recentSessions,
  };
};

const verdictTone = (verdict: ClassifierVerdict): GuestStatusTone => {
  if (verdict === "ALLOW") return "success";
  if (verdict === "BLOCK") return "error";
  return "warning";
};

export const buildStatusView = (snapshot: AutoGateStateSnapshot): GuestStatusView => {
  const { config, runtimes, breaker, systemOneHealth, inFlight, stats, evaluations } = snapshot;

  const autoMode = config.autoMode;
  const fallbackMode = config.reviewFallbackMode;
  const liveCount = runtimes.length;

  const rows: GuestStatusRow[] = [];

  rows.push({
    kind: "line",
    id: "mode",
    label: "Auto Mode",
    dot: autoMode ? "success" : "warning",
    value: autoMode ? "Active" : "Manual",
    valueTone: autoMode ? "success" : "warning",
    badge: {
      label: liveCount > 0 ? `${liveCount} live` : "Config",
      tone: liveCount > 0 ? "info" : "muted",
    },
    actions: [
      {
        kind: "switch",
        id: "toggle-automode",
        label: "Auto Mode",
        checked: autoMode,
      },
    ],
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
        { value: "native", label: "native" },
      ],
    },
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
        { value: "archive", label: "archive" },
      ],
    },
  });

  const s1Dot: GuestStatusTone = !systemOneHealth.enabled
    ? "muted"
    : systemOneHealth.reachable
      ? "success"
      : "error";
  const s1Value = !systemOneHealth.enabled
    ? "disabled"
    : systemOneHealth.reachable
      ? `${systemOneHealth.mode} · reachable`
      : "unreachable";

  rows.push({
    kind: "line",
    id: "system1",
    label: "System 1",
    dot: s1Dot,
    value: truncateText(s1Value, 80),
    valueTone: s1Dot,
    tooltip: truncateText(
      systemOneHealth.enabled
        ? `${systemOneHealth.endpoint} (${systemOneHealth.mode})${systemOneHealth.latencyMs !== undefined ? ` · ${systemOneHealth.latencyMs}ms` : ""}`
        : `System 1 disabled (${systemOneHealth.endpoint})`,
      200,
    ),
  });

  const breakerDot: GuestStatusTone = breaker.tripped
    ? "error"
    : breaker.consecutiveBlocks > 0
      ? "warning"
      : "success";

  rows.push({
    kind: "line",
    id: "breaker",
    label: "Breaker",
    dot: breakerDot,
    value: `${breaker.consecutiveBlocks}/${breaker.threshold}`,
    valueTone: breaker.consecutiveBlocks > 0 ? breakerDot : "muted",
    ...(breaker.consecutiveBlocks > 0
      ? {
          actions: [
            {
              kind: "button",
              id: "reset-breaker",
              label: "Reset",
              variant: "outline",
            },
          ],
        }
      : {}),
  });

  if (inFlight.length > 0) {
    const awaitingCount = inFlight.filter((item) => item.awaitingReview).length;
    const firstItem = inFlight[0];
    const summaryText = firstItem
      ? truncateText(
          `${firstItem.toolName}${firstItem.commandString ? `: ${firstItem.commandString}` : ""}`,
          200,
        )
      : `${inFlight.length} active`;
    rows.push({
      kind: "line",
      id: "inflight",
      label: "In Flight",
      dot: "warning",
      content: {
        kind: "text",
        text: summaryText || "Awaiting review",
        tone: "warning",
      },
      value: truncateText(
        awaitingCount > 0 ? `${awaitingCount} awaiting` : `${inFlight.length} active`,
        80,
      ),
      valueTone: "warning",
    });
  }

  rows.push({
    kind: "line",
    id: "stats",
    label: "Recent",
    ...(stats.total > 0
      ? {
          content: {
            kind: "text",
            text: truncateText(`avg ${stats.avgLatencyMs}ms · S1 ${stats.s1FastPathPct}%`, 200),
            tone: "muted",
          },
          value: truncateText(`${stats.allow}A · ${stats.block}B · ${stats.unsure}U`, 80),
          valueTone: stats.block > 0 ? "warning" : "muted",
          tooltip: truncateText(
            `${stats.total} evaluations · ${stats.allow} ALLOW, ${stats.block} BLOCK, ${stats.unsure} UNSURE · ${stats.s1FastPathCount} via System 1`,
            200,
          ),
        }
      : {
          value: "No evals",
          valueTone: "muted",
        }),
  });

  const recentSlice = evaluations.slice(0, 4);
  for (let i = 0; i < recentSlice.length; i += 1) {
    const item = recentSlice[i];
    if (!item) continue;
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
      ...(rowTooltip ? { tooltip: rowTooltip } : {}),
    });
  }

  return {
    rows: rows.slice(0, 16),
  };
};

export const computeSessionMarks = (
  snapshot: AutoGateStateSnapshot,
  previouslyMarkedSessionIds: Iterable<string>,
  now: number = Date.now(),
  trackerState?: OpenCodeTrackerState,
): Map<string, ServiceMark | null> => {
  const prevSet = new Set(previouslyMarkedSessionIds);
  const result = new Map<string, ServiceMark | null>();
  const awaitingSessions = new Set<string>();

  for (const item of snapshot.inFlight) {
    if (item.sessionID && item.awaitingReview && !isInFlightItemResolved(item, trackerState)) {
      awaitingSessions.add(item.sessionID);
    }
  }

  const newestDbBySession = pickNewestDbEvalBySession(snapshot.evaluations);
  const candidateSessionIds = new Set<string>([
    ...previouslyMarkedSessionIds,
    ...awaitingSessions,
    ...newestDbBySession.keys(),
  ]);
  for (const rt of snapshot.runtimes) {
    const sid = rt.lastVerdict?.sessionID?.trim();
    if (sid) candidateSessionIds.add(sid);
  }
  if (trackerState) {
    for (const sid of trackerState.sessions.keys()) {
      if (sid) candidateSessionIds.add(sid);
    }
  }

  for (const sessionID of candidateSessionIds) {
    if (!sessionID || sessionID === "default-session") continue;

    if (awaitingSessions.has(sessionID)) {
      result.set(sessionID, {
        icon: "shield",
        tone: "warning",
        text: "Awaiting AutoGate review",
      });
      continue;
    }

    if (
      hasOpenUnsurePermission(
        sessionID,
        snapshot.evaluations,
        trackerState,
        now,
        MARK_STALE_WINDOW_MS,
      )
    ) {
      result.set(sessionID, {
        icon: "alert",
        tone: "warning",
        text: "Flagged UNSURE by AutoGate",
      });
      continue;
    }

    const effective = resolveEffectiveSessionVerdict(
      sessionID,
      newestDbBySession.get(sessionID),
      snapshot.runtimes,
      trackerState,
    );
    if (effective && isEvaluationActive(effective, trackerState, now, MARK_STALE_WINDOW_MS)) {
      if (effective.verdict === "BLOCK") {
        result.set(sessionID, {
          icon: "close-circle",
          tone: "error",
          text: "Blocked by AutoGate",
        });
        continue;
      }
      if (effective.verdict === "UNSURE") {
        result.set(sessionID, {
          icon: "alert",
          tone: "warning",
          text: "Flagged UNSURE by AutoGate",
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
