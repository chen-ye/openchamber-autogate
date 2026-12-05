export type ClassifierVerdict = "ALLOW" | "BLOCK" | "UNSURE";
export type ReviewFallbackMode = "native" | "ntfy";
export type EvalSessionCleanupMode = "export-and-delete" | "archive";
export type SystemOneExecutionMode = "race" | "cascade";

export interface SanitizedSystemOneConfig {
  enabled: boolean;
  executionMode: SystemOneExecutionMode;
  endpoint: string;
  model: string;
  timeoutMs: number;
  hasApiKey: boolean;
}

export interface SanitizedAutoGateConfig {
  configPath: string;
  configDir: string;
  configExists: boolean;
  autoMode: boolean;
  reviewFallbackMode: ReviewFallbackMode;
  classifierModel: string;
  classifierTimeout: number;
  consecutiveBlockThreshold: number;
  notifyOnVerdict: boolean;
  ntfyServer: string;
  ntfyTopic: string;
  hasNtfyToken: boolean;
  evalDbFile: string;
  evalSessionCleanup: EvalSessionCleanupMode;
  systemOne: SanitizedSystemOneConfig;
}

export type RuntimeInFlightItem = {
  id: string;
  sessionID: string;
  toolName: string;
  commandString?: string;
  workspaceRoot?: string;
  reason?: string;
  awaitingReview: boolean;
  status?: string;
  startedAt?: number;
};

export interface RuntimeLastVerdict {
  timestamp: number;
  sessionID?: string;
  toolName?: string;
  commandString?: string;
  verdict: ClassifierVerdict;
  reason?: string;
  riskLevel?: string;
  durationMs?: number;
}

export interface LiveRuntimeState {
  version: number;
  pid: number;
  workspaceRoot: string;
  startedAt: number;
  updatedAt: number;
  autoMode: boolean;
  reviewFallbackMode: ReviewFallbackMode;
  remoteReviewEnabled: boolean;
  consecutiveBlocks: number;
  consecutiveBlockThreshold: number;
  classifierModel: string;
  systemOneEnabled: boolean;
  systemOneMode: SystemOneExecutionMode;
  evalDbFile: string;
  evalSessionCleanup: EvalSessionCleanupMode;
  inFlight: RuntimeInFlightItem[];
  lastVerdict: RuntimeLastVerdict | null;
}

export type NormalizedCascadeTrace = {
  mode?: string;
  winner?: "system1" | "system2";
  escalationReason?: string;
  s1LatencyMs?: number;
  s2LatencyMs?: number;
  s2Aborted?: boolean;
  s1Probs?: Record<string, number>;
  inScopeScore?: number;
  injectionScore?: number;
};

export type NormalizedEvalEntry = {
  id: string;
  timestamp: number;
  sessionID: string;
  s2SessionID?: string;
  actionId?: string;
  toolName: string;
  commandString: string;
  commandPreview: string;
  targetPath?: string;
  workspaceRoot?: string;
  userPrompt?: string;
  reasoning?: string;
  thinking?: string;
  verdict: ClassifierVerdict;
  riskLevel?: string;
  userAuthorization?: string;
  durationMs: number;
  sourceFormat: "opencode" | "opencode1" | "omp" | (string & {});
  model?: string;
  promptTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  cost?: number;
  attempts?: number;
  error?: string;
  s2Aborted?: boolean;
  sourceOrigin?: string;
  hasS2Session?: boolean;
  cascade?: NormalizedCascadeTrace;
};

export interface AutoGateS2ToolCall {
  id?: string;
  name: string;
  status?: string;
  input?: unknown;
  output?: unknown;
}

export interface AutoGateS2Message {
  role: string;
  text?: string;
  reasoning?: string;
  toolCalls?: AutoGateS2ToolCall[];
  model?: string;
  timestamp?: number;
}

export interface AutoGateS2SessionDetail {
  s2SessionID: string;
  targetSessionID?: string;
  title?: string;
  agent?: string;
  directory?: string;
  status: string;
  templateHash?: string;
  agentConfig?: string;
  model?: string;
  promptTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  cost?: number;
  messageCount: number;
  createdAt?: number;
  updatedAt?: number;
  archivedAt?: number;
  rawBytes: number;
  compressedBytes: number;
  userPrompt?: string;
  codingUserPrompt?: string;
  subagentPrompt?: string;
  reasoning?: string;
  error?: string;
  durationMs?: number;
  messages: AutoGateS2Message[];
  toolCalls: AutoGateS2ToolCall[];
}

export interface AutoGateEvalDetail {
  evaluation: NormalizedEvalEntry;
  s2Session: AutoGateS2SessionDetail | null;
  systemPrompt?: string;
}

export interface SystemOneHealthState {
  enabled: boolean;
  mode: SystemOneExecutionMode;
  endpoint: string;
  healthUrl: string;
  reachable: boolean;
  checkedAt: number;
  latencyMs?: number;
  statusCode?: number;
  error?: string;
}

export interface CircuitBreakerState {
  consecutiveBlocks: number;
  threshold: number;
  tripped: boolean;
  resetCircuitBreakerAt: number | null;
}

export interface EvalStatsSummary {
  total: number;
  allow: number;
  block: number;
  unsure: number;
  avgLatencyMs: number;
  s1FastPathCount: number;
  s1FastPathPct: number;
  s2SessionCount?: number;
  promptTemplateCount?: number;
  totalPromptTokens?: number;
  totalOutputTokens?: number;
  totalReasoningTokens?: number;
  totalCost?: number;
}

export interface AutoGateSessionSummary {
  sessionID: string;
  latestAt: number;
  totalCount: number;
  allowCount: number;
  blockCount: number;
  unsureCount: number;
  avgLatencyMs: number;
  s1FastPathPct: number;
  latestVerdict: ClassifierVerdict | null;
  latestVerdictActive?: boolean;
  openUnsureCount?: number;
  latestToolName: string;
  latestCommandPreview: string;
  inFlightCount: number;
  awaitingReviewCount: number;
  inFlight: RuntimeInFlightItem[];
  recentEvaluations: NormalizedEvalEntry[];
}

export type AutoGateSessionPopoverData = {
  sessionID: string;
  title: string | null;
  latestAt: number;
  totalCount: number;
  allowCount: number;
  blockCount: number;
  unsureCount: number;
  avgLatencyMs: number;
  s1FastPathPct: number;
  latestVerdict: ClassifierVerdict | null;
  latestVerdictActive?: boolean;
  openUnsureCount?: number;
  inFlightCount: number;
  awaitingReviewCount: number;
  inFlight: RuntimeInFlightItem[];
  recentEvaluations: NormalizedEvalEntry[];
};

export interface AutoGateStateSnapshot {
  generatedAt: number;
  config: SanitizedAutoGateConfig;
  runtimes: LiveRuntimeState[];
  breaker: CircuitBreakerState;
  systemOneHealth: SystemOneHealthState;
  inFlight: RuntimeInFlightItem[];
  stats: EvalStatsSummary;
  evaluations: NormalizedEvalEntry[];
  recentSessions: AutoGateSessionSummary[];
}

export type AutoGateActionRequest =
  | { action: "setAutoMode"; enabled: boolean }
  | { action: "setFallbackMode"; mode: ReviewFallbackMode }
  | { action: "setEvalSessionCleanup"; mode: EvalSessionCleanupMode }
  | { action: "resetBreaker" };

export interface AutoGateActionResponse {
  ok: boolean;
  message?: string;
  state: AutoGateStateSnapshot;
}
