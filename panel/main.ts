import { connectHost } from "@openchamber/sdk";
import {
  applyHostReady,
  mountBadge,
  mountBanner,
  mountButton,
  mountEmpty,
  mountList,
  mountSearchField,
  mountSelect,
  mountSeparator,
  mountSwitch,
  mountTabs,
  type BadgeHandle,
  type BannerHandle,
  type ButtonHandle,
  type CheckboxHandle,
  type EmptyHandle,
  type ListHandle,
  type ListItem,
  type SearchFieldHandle,
  type SelectHandle,
  type TabsHandle,
  type Tone,
} from "@openchamber/sdk/ui";
import type {
  AutoGateActionRequest,
  AutoGateActionResponse,
  AutoGateEvalDetail,
  AutoGateS2Message,
  AutoGateS2ToolCall,
  AutoGateStateSnapshot,
  ClassifierVerdict,
  EvalSessionCleanupMode,
  NormalizedEvalEntry,
  ReviewFallbackMode,
} from "../shared/types.ts";

const PANEL_STYLES = `
*, *::before, *::after {
  box-sizing: border-box;
}
[hidden] {
  display: none !important;
}
html, body {
  margin: 0;
  padding: 0;
  overflow-x: hidden;
  background: var(--surface-background, var(--oc-bg, transparent));
  color: var(--surface-foreground, var(--oc-fg, inherit));
  font-family: var(--font-sans, var(--oc-font, system-ui, sans-serif));
  line-height: 1.4;
}
#root {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.75rem;
  min-block-size: 100vh;
}
.ag-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-title-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.ag-header-actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.ag-card {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  min-inline-size: 0;
  padding: 0.65rem 0.75rem;
  border-radius: var(--radius, var(--oc-radius, 9px));
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.22)));
  background: var(--surface-elevated, var(--oc-elevated, rgba(128, 128, 128, 0.06)));
}
.ag-controls-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 0.6rem;
  align-items: center;
}
.ag-controls-grid > * {
  min-inline-size: 0;
}
.ag-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-badges-wrap {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
  min-inline-size: 0;
  max-width: 100%;
}
.ag-badges-wrap .oc-sdk-badge {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}
.ag-stats-line {
  font-size: 0.76rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  font-variant-numeric: tabular-nums;
}
.ag-db-line {
  font-size: 0.71rem;
  font-family: var(--font-mono, var(--oc-mono, ui-monospace, monospace));
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ag-filters {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.ag-filter-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-search-wrap {
  flex: 1 1 11rem;
  min-inline-size: 0;
}
.ag-list-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  max-block-size: 19rem;
  overflow-y: auto;
}
.ag-inspector {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  min-inline-size: 0;
  padding: 0.75rem;
  border-radius: var(--radius, var(--oc-radius, 9px));
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.22)));
  background: var(--surface-elevated, var(--oc-elevated, rgba(128, 128, 128, 0.05)));
}
.ag-inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-inspector-meta {
  font-size: 0.75rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  font-variant-numeric: tabular-nums;
}
.ag-field-block {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.ag-field-label {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
}
.ag-code-box {
  margin: 0;
  padding: 0.5rem 0.6rem;
  border-radius: calc(var(--radius, var(--oc-radius, 9px)) - 2px);
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.2)));
  background: var(--surface-background, var(--oc-bg, transparent));
  font-family: var(--font-mono, var(--oc-mono, ui-monospace, monospace));
  font-size: 0.76rem;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  max-block-size: 9rem;
  overflow-y: auto;
}
.ag-prose-box {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.48;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
}
.ag-kv-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
  gap: 0.45rem 0.75rem;
  font-size: 0.76rem;
}
.ag-kv-item {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-inline-size: 0;
}
.ag-kv-key {
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
}
.ag-kv-val {
  font-family: var(--font-mono, var(--oc-mono, ui-monospace, monospace));
  overflow-wrap: anywhere;
}
.ag-s2-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 0.55rem;
  border-top: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.2)));
}
.ag-s2-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-s2-meta {
  font-size: 0.72rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  font-variant-numeric: tabular-nums;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.ag-details {
  min-inline-size: 0;
  border-radius: calc(var(--radius, var(--oc-radius, 9px)) - 2px);
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.2)));
  background: var(--surface-background, var(--oc-bg, transparent));
  padding: 0.4rem 0.55rem;
}
.ag-details-summary {
  cursor: pointer;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--surface-foreground, var(--oc-fg, inherit));
  user-select: none;
}
.ag-details[open] > .ag-details-summary {
  margin-bottom: 0.4rem;
}
.ag-code-tall {
  max-block-size: 14rem;
}
.ag-s2-messages {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}
.ag-s2-msg {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-inline-size: 0;
  padding: 0.45rem 0.55rem;
  border-radius: calc(var(--radius, var(--oc-radius, 9px)) - 2px);
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.2)));
  background: var(--surface-background, var(--oc-bg, transparent));
}
.ag-s2-msg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
  flex-wrap: wrap;
  font-size: 0.71rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
}
.ag-s2-msg-role {
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--surface-foreground, var(--oc-fg, inherit));
}
.ag-tool-call {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-inline-size: 0;
  padding: 0.35rem 0.45rem;
  border-radius: calc(var(--radius, var(--oc-radius, 9px)) - 3px);
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.18)));
  background: var(--surface-elevated, var(--oc-elevated, rgba(128, 128, 128, 0.05)));
}
.ag-tool-call-head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}
.ag-tool-name {
  font-family: var(--font-mono, var(--oc-mono, ui-monospace, monospace));
  font-size: 0.74rem;
  font-weight: 600;
}
@media (pointer: coarse) {
  .ag-details-summary {
    min-block-size: 2.25rem;
    display: flex;
    align-items: center;
  }
}
`;

const host = connectHost();
const root = document.querySelector<HTMLElement>("#root")!;

const styleEl = document.createElement("style");
styleEl.textContent = PANEL_STYLES;
document.head.appendChild(styleEl);

let mounted = false;
let currentDirectory: string | null = null;
let currentSessionId: string | null = null;
let snapshot: AutoGateStateSnapshot | null = null;
let loadError: string | null = null;
let actionBusy = false;

let activeVerdictTab: "ALL" | ClassifierVerdict = "ALL";
let searchQuery = "";
let onlyCurrentSession = false;
let selectedEvalId: string | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let lastInspectorSignature: string | null = null;
let fetchSeq = 0;
let detailCacheEpoch = 0;

const EVAL_DETAIL_CACHE_MAX = 50;
const evalDetailCache = new Map<string, AutoGateEvalDetail>();
const evalDetailStatus = new Map<string, "loading" | "error">();
const evalDetailErrors = new Map<string, string>();
const evalDetailSeenHasS2 = new Map<string, boolean>();

// UI Handles
let runtimeBadge: BadgeHandle;
let refreshBtn: ButtonHandle;
let autoModeSwitch: CheckboxHandle;
let fallbackSelect: SelectHandle;
let cleanupSelect: SelectHandle;
let system1Badge: BadgeHandle;
let breakerBadge: BadgeHandle;
let resetBreakerBtn: ButtonHandle;
let resetBreakerWrap: HTMLDivElement;
let statsLineEl: HTMLDivElement;
let dbLineEl: HTMLDivElement;

let bannerHostEl: HTMLDivElement;
let bannerHandle: BannerHandle | null = null;

let tabsHandle: TabsHandle;
let searchHandle: SearchFieldHandle;
let sessionFilterWrap: HTMLDivElement;
let sessionFilterSwitch: CheckboxHandle;

let listWrapEl: HTMLDivElement;
let listHandle: ListHandle;
let emptyWrapEl: HTMLDivElement;
let emptyHandle: EmptyHandle | null = null;

let inspectorSectionEl: HTMLDivElement;
let inspectorBodyEl: HTMLDivElement;

async function callService<T>(
  method: "GET" | "POST",
  reqPath: string,
  body?: unknown,
): Promise<T> {
  const res = await host.serviceRequest({
    method,
    path: reqPath,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const parsed = res.body
    ? (JSON.parse(res.body) as T & { message?: string })
    : ({} as T & { message?: string });
  if (res.status >= 400) {
    throw new Error(parsed.message || `Service request ${reqPath} failed (${res.status})`);
  }
  return parsed;
}

function verdictTone(verdict: ClassifierVerdict): Tone {
  if (verdict === "ALLOW") return "success";
  if (verdict === "BLOCK") return "error";
  return "warning";
}

function riskTone(risk?: string): Tone {
  switch (risk?.toUpperCase()) {
    case "LOW":
      return "success";
    case "MEDIUM":
      return "warning";
    case "HIGH":
    case "CRITICAL":
      return "error";
    default:
      return "neutral";
  }
}

function formatTime(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return "unknown";
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return String(ts);
  }
}

function formatRelative(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return "";
  const deltaSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (deltaSec < 60) return `${deltaSec}s ago`;
  const mins = Math.round(deltaSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function formatCost(cost: number): string {
  if (!Number.isFinite(cost)) return "";
  if (cost === 0) return "$0";
  return cost < 0.01 ? `$${cost.toFixed(5)}` : `$${cost.toFixed(4)}`;
}

function formatTokensSummary(
  promptTokens?: number,
  outputTokens?: number,
  reasoningTokens?: number,
): string | null {
  const parts: string[] = [];
  if (promptTokens !== undefined) parts.push(`${promptTokens} in`);
  if (outputTokens !== undefined) parts.push(`${outputTokens} out`);
  if (reasoningTokens !== undefined && reasoningTokens > 0) parts.push(`${reasoningTokens} reason`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0B";
  if (bytes < 1024) return `${bytes}B`;
  return `${(bytes / 1024).toFixed(1)}KB`;
}

function s2StatusTone(status: string): Tone {
  switch (status.toLowerCase()) {
    case "completed":
      return "success";
    case "aborted":
    case "partial":
    case "timeout":
      return "warning";
    case "error":
      return "error";
    default:
      return "neutral";
  }
}

function formatToolPayload(val: unknown): string {
  if (typeof val === "string") return val;
  try {
    return JSON.stringify(val, null, 2);
  } catch {
    return String(val);
  }
}

function getFilteredEvaluations(): NormalizedEvalEntry[] {
  const all = snapshot?.evaluations ?? [];
  const q = searchQuery.trim().toLowerCase();
  return all.filter((entry) => {
    if (onlyCurrentSession && currentSessionId && entry.sessionID !== currentSessionId) {
      return false;
    }
    if (activeVerdictTab !== "ALL" && entry.verdict !== activeVerdictTab) {
      return false;
    }
    if (q) {
      const matches =
        entry.toolName.toLowerCase().includes(q) ||
        entry.commandPreview.toLowerCase().includes(q) ||
        entry.commandString.toLowerCase().includes(q) ||
        (entry.reasoning?.toLowerCase().includes(q) ?? false) ||
        (entry.thinking?.toLowerCase().includes(q) ?? false) ||
        (entry.userPrompt?.toLowerCase().includes(q) ?? false) ||
        (entry.model?.toLowerCase().includes(q) ?? false) ||
        (entry.s2SessionID?.toLowerCase().includes(q) ?? false) ||
        entry.sessionID.toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });
}

function ensureEvalDetail(evalId: string, hasS2Hint: boolean): void {
  const prevHasS2 = evalDetailSeenHasS2.get(evalId);
  const status = evalDetailStatus.get(evalId);
  if ((evalDetailCache.has(evalId) || status === "error") && prevHasS2 === hasS2Hint) {
    return;
  }
  if (status === "loading" && prevHasS2 === hasS2Hint) {
    return;
  }

  const epoch = detailCacheEpoch;
  evalDetailSeenHasS2.set(evalId, hasS2Hint);
  evalDetailStatus.set(evalId, "loading");
  evalDetailErrors.delete(evalId);

  const params = new URLSearchParams({ id: evalId });
  if (currentDirectory) params.set("directory", currentDirectory);

  void callService<{ ok: boolean; detail: AutoGateEvalDetail }>(
    "GET",
    `/api/eval?${params.toString()}`,
  )
    .then((res) => {
      if (epoch !== detailCacheEpoch) return;
      if (res?.detail) {
        if (!evalDetailCache.has(evalId)) {
          while (evalDetailCache.size >= EVAL_DETAIL_CACHE_MAX) {
            const oldestKey = evalDetailCache.keys().next().value;
            if (oldestKey === undefined) break;
            evalDetailCache.delete(oldestKey);
            evalDetailSeenHasS2.delete(oldestKey);
          }
        }
        evalDetailCache.set(evalId, res.detail);
        evalDetailStatus.delete(evalId);
        evalDetailErrors.delete(evalId);
      } else {
        evalDetailStatus.set(evalId, "error");
        evalDetailErrors.set(evalId, "Evaluation detail missing in response.");
      }
    })
    .catch((err) => {
      if (epoch !== detailCacheEpoch) return;
      evalDetailStatus.set(evalId, "error");
      evalDetailErrors.set(evalId, err instanceof Error ? err.message : String(err));
    })
    .finally(() => {
      if (epoch !== detailCacheEpoch) return;
      if (mounted && selectedEvalId === evalId) {
        renderInspector(getFilteredEvaluations());
      }
    });
}

async function fetchState(): Promise<void> {
  const seq = ++fetchSeq;
  const params = new URLSearchParams();
  if (currentDirectory) params.set("directory", currentDirectory);
  const qs = params.toString();
  try {
    const next = await callService<AutoGateStateSnapshot>(
      "GET",
      `/api/state${qs ? `?${qs}` : ""}`,
    );
    if (seq !== fetchSeq) return;
    snapshot = next;
    loadError = null;
  } catch (err) {
    if (seq !== fetchSeq) return;
    loadError = err instanceof Error ? err.message : String(err);
  }
  render();
}

async function performAction(req: AutoGateActionRequest, toastMsg: string): Promise<void> {
  if (actionBusy) return;
  actionBusy = true;
  const seq = ++fetchSeq;
  render();
  try {
    const params = new URLSearchParams();
    if (currentDirectory) params.set("directory", currentDirectory);
    const qs = params.toString();
    const res = await callService<AutoGateActionResponse>(
      "POST",
      `/api/action${qs ? `?${qs}` : ""}`,
      req,
    );
    if (seq === fetchSeq) {
      snapshot = res.state;
      loadError = null;
    }
    await host.toast({ kind: "success", message: toastMsg });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await host.toast({ kind: "error", message });
  } finally {
    actionBusy = false;
    render();
  }
}

function renderBanner(): void {
  if (bannerHandle) {
    bannerHandle.dispose();
    bannerHandle = null;
  }
  bannerHostEl.innerHTML = "";

  if (loadError) {
    bannerHandle = mountBanner(bannerHostEl, {
      tone: "error",
      title: "AutoGate service error",
      body: loadError,
      action: {
        label: "Retry",
        onClick: () => void fetchState(),
      },
    });
    return;
  }

  if (!snapshot) return;

  const awaiting = snapshot.inFlight.filter((item) => item.awaitingReview);
  if (awaiting.length > 0) {
    const first = awaiting[0]!;
    bannerHandle = mountBanner(bannerHostEl, {
      tone: "warning",
      title: `${awaiting.length} action${awaiting.length === 1 ? "" : "s"} awaiting review`,
      body: `${first.toolName}${first.commandString ? `: ${first.commandString}` : ""}`,
    });
    return;
  }

  if (snapshot.breaker.tripped) {
    bannerHandle = mountBanner(bannerHostEl, {
      tone: "error",
      title: `Circuit breaker tripped (${snapshot.breaker.consecutiveBlocks}/${snapshot.breaker.threshold})`,
      body: "Consecutive blocks reached threshold. Actions will route to manual review until reset.",
      action: {
        label: "Reset Breaker",
        onClick: () => void performAction({ action: "resetBreaker" }, "Circuit breaker reset"),
      },
    });
  }
}

function renderToolCallCard(parent: HTMLElement, tc: AutoGateS2ToolCall): void {
  const card = document.createElement("div");
  card.className = "ag-tool-call";

  const head = document.createElement("div");
  head.className = "ag-tool-call-head";
  const nameEl = document.createElement("span");
  nameEl.className = "ag-tool-name";
  nameEl.textContent = tc.name;
  head.appendChild(nameEl);

  if (tc.status) {
    mountBadge(head, {
      label: tc.status,
      tone: tc.status === "completed" ? "success" : tc.status === "error" ? "error" : "neutral",
    });
  }
  card.appendChild(head);

  if (tc.input !== undefined) {
    const inputPre = document.createElement("pre");
    inputPre.className = "ag-code-box";
    inputPre.textContent = formatToolPayload(tc.input);
    card.appendChild(inputPre);
  }
  if (tc.output !== undefined) {
    const outLabel = document.createElement("span");
    outLabel.className = "ag-field-label";
    outLabel.textContent = "Tool Output";
    const outPre = document.createElement("pre");
    outPre.className = "ag-code-box";
    outPre.textContent = formatToolPayload(tc.output);
    card.append(outLabel, outPre);
  }

  parent.appendChild(card);
}

function renderS2MessageCard(parent: HTMLElement, msg: AutoGateS2Message): void {
  const msgEl = document.createElement("div");
  msgEl.className = "ag-s2-msg";
  msgEl.dataset.role = msg.role;

  const head = document.createElement("div");
  head.className = "ag-s2-msg-head";
  const roleEl = document.createElement("span");
  roleEl.className = "ag-s2-msg-role";
  roleEl.textContent = msg.role;

  const rightParts: string[] = [];
  if (msg.model) rightParts.push(msg.model);
  if (msg.timestamp) rightParts.push(formatTime(msg.timestamp));
  const metaEl = document.createElement("span");
  metaEl.textContent = rightParts.join(" · ");

  head.append(roleEl, metaEl);
  msgEl.appendChild(head);

  if (msg.reasoning) {
    const thinkLabel = document.createElement("span");
    thinkLabel.className = "ag-field-label";
    thinkLabel.textContent = "Thinking / Reasoning";
    const thinkPre = document.createElement("pre");
    thinkPre.className = "ag-code-box";
    thinkPre.textContent = msg.reasoning;
    msgEl.append(thinkLabel, thinkPre);
  }

  if (msg.text) {
    const textEl = document.createElement("p");
    textEl.className = "ag-prose-box";
    textEl.textContent = msg.text;
    msgEl.appendChild(textEl);
  }

  if (msg.toolCalls && msg.toolCalls.length > 0) {
    for (const tc of msg.toolCalls) {
      renderToolCallCard(msgEl, tc);
    }
  }

  parent.appendChild(msgEl);
}

function renderInspector(filtered: NormalizedEvalEntry[]): void {
  if (filtered.length === 0) {
    inspectorBodyEl.innerHTML = "";
    inspectorSectionEl.hidden = true;
    lastInspectorSignature = null;
    return;
  }
  inspectorSectionEl.hidden = false;

  const selected =
    filtered.find((e) => e.id === selectedEvalId) ?? filtered[0] ?? null;
  if (!selected) {
    inspectorBodyEl.innerHTML = "";
    inspectorSectionEl.hidden = true;
    lastInspectorSignature = null;
    return;
  }
  selectedEvalId = selected.id;

  ensureEvalDetail(selected.id, Boolean(selected.hasS2Session));

  const detail = evalDetailCache.get(selected.id) ?? null;
  const detailStatus = evalDetailStatus.get(selected.id) ?? "idle";
  const detailError = evalDetailErrors.get(selected.id) ?? "";

  const inspectorSignature = JSON.stringify({
    id: selected.id,
    verdict: selected.verdict,
    dur: selected.durationMs,
    hasS2: Boolean(selected.hasS2Session),
    s2Id: selected.s2SessionID ?? null,
    model: selected.model ?? null,
    pt: selected.promptTokens ?? null,
    ot: selected.outputTokens ?? null,
    rt: selected.reasoningTokens ?? null,
    cost: selected.cost ?? null,
    ds: detailStatus,
    de: detailError,
    s2Status: detail?.s2Session?.status ?? null,
    s2Msgs: detail?.s2Session?.messages.length ?? 0,
    sysLen: detail?.systemPrompt?.length ?? 0,
  });

  if (inspectorSignature === lastInspectorSignature) {
    return;
  }
  lastInspectorSignature = inspectorSignature;
  inspectorBodyEl.innerHTML = "";

  const effectiveEval = detail?.evaluation ?? selected;
  const s2 = detail?.s2Session ?? null;

  const head = document.createElement("div");
  head.className = "ag-inspector-head";

  const badges = document.createElement("div");
  badges.className = "ag-badges-wrap";
  mountBadge(badges, { label: effectiveEval.verdict, tone: verdictTone(effectiveEval.verdict) });
  if (effectiveEval.riskLevel) {
    mountBadge(badges, {
      label: `Risk: ${effectiveEval.riskLevel}`,
      tone: riskTone(effectiveEval.riskLevel),
    });
  }
  if (effectiveEval.userAuthorization) {
    mountBadge(badges, {
      label: `Auth: ${effectiveEval.userAuthorization}`,
      tone: "info",
    });
  }
  if (effectiveEval.cascade?.winner) {
    mountBadge(badges, {
      label:
        effectiveEval.cascade.winner === "system1"
          ? "System 1 fast-path"
          : "System 2 escalated",
      tone: effectiveEval.cascade.winner === "system1" ? "primary" : "neutral",
    });
  }
  if (s2) {
    mountBadge(badges, {
      label: `S2: ${s2.status}`,
      tone: s2StatusTone(s2.status),
    });
  }

  const meta = document.createElement("span");
  meta.className = "ag-inspector-meta";
  meta.textContent = `${formatTime(effectiveEval.timestamp)} · ${effectiveEval.durationMs}ms · ${effectiveEval.sourceFormat}`;

  head.append(badges, meta);
  inspectorBodyEl.appendChild(head);

  const cmdBlock = document.createElement("div");
  cmdBlock.className = "ag-field-block";
  const cmdLabel = document.createElement("span");
  cmdLabel.className = "ag-field-label";
  cmdLabel.textContent = `Command / Action (${effectiveEval.toolName})`;
  const cmdPre = document.createElement("pre");
  cmdPre.className = "ag-code-box";
  cmdPre.textContent =
    effectiveEval.commandString || effectiveEval.commandPreview || effectiveEval.toolName;
  cmdBlock.append(cmdLabel, cmdPre);
  inspectorBodyEl.appendChild(cmdBlock);

  if (effectiveEval.reasoning) {
    const reasonBlock = document.createElement("div");
    reasonBlock.className = "ag-field-block";
    const reasonLabel = document.createElement("span");
    reasonLabel.className = "ag-field-label";
    reasonLabel.textContent = "Reasoning";
    const reasonText = document.createElement("p");
    reasonText.className = "ag-prose-box";
    reasonText.textContent = effectiveEval.reasoning;
    reasonBlock.append(reasonLabel, reasonText);
    inspectorBodyEl.appendChild(reasonBlock);
  }

  if (effectiveEval.thinking && !s2) {
    const thinkBlock = document.createElement("div");
    thinkBlock.className = "ag-field-block";
    const thinkLabel = document.createElement("span");
    thinkLabel.className = "ag-field-label";
    thinkLabel.textContent = "Thinking";
    const thinkPre = document.createElement("pre");
    thinkPre.className = "ag-code-box";
    thinkPre.textContent = effectiveEval.thinking;
    thinkBlock.append(thinkLabel, thinkPre);
    inspectorBodyEl.appendChild(thinkBlock);
  }

  if (effectiveEval.userPrompt) {
    const promptBlock = document.createElement("div");
    promptBlock.className = "ag-field-block";
    const promptLabel = document.createElement("span");
    promptLabel.className = "ag-field-label";
    promptLabel.textContent = "User Prompt";
    const promptText = document.createElement("p");
    promptText.className = "ag-prose-box";
    promptText.textContent = effectiveEval.userPrompt;
    promptBlock.append(promptLabel, promptText);
    inspectorBodyEl.appendChild(promptBlock);
  }

  const kvGrid = document.createElement("div");
  kvGrid.className = "ag-kv-grid";
  const addKv = (k: string, v: string): void => {
    const cell = document.createElement("div");
    cell.className = "ag-kv-item";
    const kEl = document.createElement("span");
    kEl.className = "ag-kv-key";
    kEl.textContent = k;
    const vEl = document.createElement("span");
    vEl.className = "ag-kv-val";
    vEl.textContent = v;
    vEl.title = v;
    cell.append(kEl, vEl);
    kvGrid.appendChild(cell);
  };

  addKv("Session", effectiveEval.sessionID || "n/a");
  const s2SessionId = s2?.s2SessionID ?? effectiveEval.s2SessionID;
  if (s2SessionId) addKv("S2 Session", s2SessionId);
  addKv("Latency", `${effectiveEval.durationMs} ms`);
  const effectiveModel = effectiveEval.model ?? s2?.model;
  if (effectiveModel) addKv("Model", effectiveModel);

  const tokensSummary = formatTokensSummary(
    s2?.promptTokens ?? effectiveEval.promptTokens,
    s2?.outputTokens ?? effectiveEval.outputTokens,
    s2?.reasoningTokens ?? effectiveEval.reasoningTokens,
  );
  if (tokensSummary) addKv("Tokens", tokensSummary);
  if (
    s2 &&
    ((s2.cacheReadTokens !== undefined && s2.cacheReadTokens > 0) ||
      (s2.cacheWriteTokens !== undefined && s2.cacheWriteTokens > 0))
  ) {
    addKv(
      "Cache Tokens",
      `${s2.cacheReadTokens ?? 0} read · ${s2.cacheWriteTokens ?? 0} write`,
    );
  }
  const effectiveCost = s2?.cost ?? effectiveEval.cost;
  if (effectiveCost !== undefined) addKv("Cost", formatCost(effectiveCost));
  if (effectiveEval.attempts !== undefined) addKv("Attempts", String(effectiveEval.attempts));
  if (effectiveEval.targetPath) addKv("Target Path", effectiveEval.targetPath);
  const effectiveError = s2?.error ?? effectiveEval.error;
  if (effectiveError) addKv("Error", effectiveError);

  if (effectiveEval.cascade) {
    const c = effectiveEval.cascade;
    if (c.mode) addKv("Cascade Mode", c.mode);
    if (c.winner) addKv("Winner", c.winner);
    if (c.escalationReason) addKv("Escalation", c.escalationReason);
    if (c.s1LatencyMs !== undefined) addKv("S1 Latency", `${c.s1LatencyMs} ms`);
    if (c.s2LatencyMs !== undefined) addKv("S2 Latency", `${c.s2LatencyMs} ms`);
    if (c.s2Aborted !== undefined) addKv("S2 Aborted", String(c.s2Aborted));
    if (c.inScopeScore !== undefined) addKv("In-Scope", c.inScopeScore.toFixed(3));
    if (c.injectionScore !== undefined) addKv("Injection", c.injectionScore.toFixed(3));
    if (c.s1Probs) {
      const probsSummary = Object.entries(c.s1Probs)
        .map(([k, v]) => `${k}:${v.toFixed(2)}`)
        .join(" ");
      if (probsSummary) addKv("S1 Probs", probsSummary);
    }
  }

  inspectorBodyEl.appendChild(kvGrid);

  if (detailStatus === "loading") {
    const s2Section = document.createElement("div");
    s2Section.className = "ag-s2-section";
    s2Section.dataset.s2Loading = "true";
    const loadingEl = document.createElement("span");
    loadingEl.className = "ag-s2-meta";
    loadingEl.textContent =
      selected.hasS2Session || selected.s2SessionID
        ? "Loading S2 transcript…"
        : "Loading evaluation details…";
    s2Section.appendChild(loadingEl);
    inspectorBodyEl.appendChild(s2Section);
    return;
  }

  if (detailStatus === "error") {
    const s2Section = document.createElement("div");
    s2Section.className = "ag-s2-section";
    s2Section.dataset.s2Error = "true";
    const errHead = document.createElement("div");
    errHead.className = "ag-s2-head";
    const errEl = document.createElement("span");
    errEl.className = "ag-s2-meta";
    errEl.textContent = `Could not load evaluation detail: ${detailError}`;
    const retryWrap = document.createElement("div");
    mountButton(retryWrap, {
      label: "Retry",
      variant: "outline",
      size: "xs",
      onClick: () => {
        evalDetailStatus.delete(selected.id);
        evalDetailErrors.delete(selected.id);
        evalDetailSeenHasS2.delete(selected.id);
        lastInspectorSignature = null;
        renderInspector(getFilteredEvaluations());
      },
    });
    errHead.append(errEl, retryWrap);
    s2Section.appendChild(errHead);
    inspectorBodyEl.appendChild(s2Section);
    return;
  }

  if (s2) {
    const s2Section = document.createElement("div");
    s2Section.className = "ag-s2-section";
    s2Section.dataset.s2Loaded = "true";

    const s2Head = document.createElement("div");
    s2Head.className = "ag-s2-head";
    const s2Title = document.createElement("span");
    s2Title.className = "ag-field-label";
    s2Title.textContent = "System 2 Transcript";

    const s2Meta = document.createElement("span");
    s2Meta.className = "ag-s2-meta";
    const metaParts = [`${s2.messageCount} msgs`];
    if (s2.rawBytes > 0) {
      metaParts.push(`${formatBytes(s2.compressedBytes)} / ${formatBytes(s2.rawBytes)} zstd`);
    }
    if (s2.durationMs !== undefined) {
      metaParts.push(`${s2.durationMs}ms`);
    }
    s2Meta.textContent = metaParts.join(" · ");
    s2Head.append(s2Title, s2Meta);
    s2Section.appendChild(s2Head);

    if (detail?.systemPrompt) {
      const sysDetails = document.createElement("details");
      sysDetails.className = "ag-details";
      sysDetails.dataset.s2Part = "system-prompt";

      const summary = document.createElement("summary");
      summary.className = "ag-details-summary";
      summary.textContent = s2.templateHash
        ? `System Prompt Template (${s2.templateHash.slice(0, 10)})`
        : "System Prompt Template";
      sysDetails.appendChild(summary);

      if (s2.agentConfig) {
        const cfgPre = document.createElement("pre");
        cfgPre.className = "ag-code-box";
        cfgPre.textContent = `Agent Config: ${s2.agentConfig}`;
        sysDetails.appendChild(cfgPre);
      }

      const sysPre = document.createElement("pre");
      sysPre.className = "ag-code-box ag-code-tall";
      sysPre.textContent = detail.systemPrompt;
      sysDetails.appendChild(sysPre);
      s2Section.appendChild(sysDetails);
    }

    if (s2.userPrompt) {
      const userDetails = document.createElement("details");
      userDetails.className = "ag-details";
      userDetails.open = true;
      userDetails.dataset.s2Part = "user-prompt";

      const summary = document.createElement("summary");
      summary.className = "ag-details-summary";
      summary.textContent = "Classifier User Prompt";
      userDetails.appendChild(summary);

      const promptPre = document.createElement("pre");
      promptPre.className = "ag-code-box ag-code-tall";
      promptPre.textContent = s2.userPrompt;
      userDetails.appendChild(promptPre);
      s2Section.appendChild(userDetails);
    }

    if (s2.messages.length > 0) {
      const msgsWrap = document.createElement("div");
      msgsWrap.className = "ag-s2-messages";
      for (const msg of s2.messages) {
        renderS2MessageCard(msgsWrap, msg);
      }
      s2Section.appendChild(msgsWrap);
    } else if (s2.toolCalls.length > 0 || s2.reasoning) {
      if (s2.reasoning) {
        const rLabel = document.createElement("span");
        rLabel.className = "ag-field-label";
        rLabel.textContent = "S2 Reasoning / Thinking";
        const rPre = document.createElement("pre");
        rPre.className = "ag-code-box";
        rPre.textContent = s2.reasoning;
        s2Section.append(rLabel, rPre);
      }
      for (const tc of s2.toolCalls) {
        renderToolCallCard(s2Section, tc);
      }
    } else {
      const emptyNote = document.createElement("p");
      emptyNote.className = "ag-s2-meta";
      emptyNote.textContent =
        s2.status === "aborted"
          ? "S2 session was aborted before producing assistant messages."
          : "No S2 transcript messages recorded.";
      s2Section.appendChild(emptyNote);
    }

    inspectorBodyEl.appendChild(s2Section);
  }
}

function render(): void {
  if (!mounted) return;

  const cfg = snapshot?.config;
  const runtimesCount = snapshot?.runtimes.length ?? 0;

  runtimeBadge.update({
    label: runtimesCount > 0 ? `${runtimesCount} live` : "Config",
    tone: runtimesCount > 0 ? "info" : "neutral",
  });

  refreshBtn.update({ disabled: actionBusy });

  autoModeSwitch.update({
    checked: cfg?.autoMode ?? true,
    disabled: actionBusy,
  });

  fallbackSelect.update({
    value: cfg?.reviewFallbackMode ?? "ntfy",
    disabled: actionBusy,
  });

  cleanupSelect.update({
    value: cfg?.evalSessionCleanup ?? "export-and-delete",
    disabled: actionBusy,
  });

  const s1 = snapshot?.systemOneHealth;
  if (!s1 || !s1.enabled) {
    system1Badge.update({ label: "System 1: disabled", tone: "neutral" });
  } else if (s1.reachable) {
    system1Badge.update({
      label: `System 1: ${s1.mode} · reachable`,
      tone: "success",
    });
  } else {
    system1Badge.update({
      label: `System 1: ${s1.mode} · unreachable`,
      tone: "error",
    });
  }

  const breaker = snapshot?.breaker;
  const blocks = breaker?.consecutiveBlocks ?? 0;
  const threshold = breaker?.threshold ?? 3;
  breakerBadge.update({
    label: `Breaker: ${blocks}/${threshold}`,
    tone: breaker?.tripped ? "error" : blocks > 0 ? "warning" : "success",
  });
  resetBreakerWrap.hidden = blocks === 0;
  resetBreakerBtn.update({ disabled: actionBusy || blocks === 0 });

  const stats = snapshot?.stats;
  if (stats && stats.total > 0) {
    const extras: string[] = [];
    if (stats.s2SessionCount && stats.s2SessionCount > 0) {
      extras.push(`${stats.s2SessionCount} S2`);
    }
    if (stats.totalCost && stats.totalCost > 0) {
      extras.push(formatCost(stats.totalCost));
    }
    statsLineEl.textContent = `${stats.total} evals · ${stats.allow} ALLOW · ${stats.block} BLOCK · ${stats.unsure} UNSURE · avg ${stats.avgLatencyMs}ms · S1 ${stats.s1FastPathPct}%${extras.length > 0 ? ` · ${extras.join(" · ")}` : ""}`;
    dbLineEl.hidden = !cfg;
    dbLineEl.textContent = cfg ? `DB: ${cfg.evalDbFile} · Model: ${cfg.classifierModel}` : "";
    dbLineEl.title = dbLineEl.textContent;
  } else {
    statsLineEl.textContent = cfg
      ? `DB: ${cfg.evalDbFile} · Model: ${cfg.classifierModel}`
      : "Loading AutoGate state…";
    dbLineEl.hidden = true;
    dbLineEl.textContent = "";
  }

  renderBanner();

  const sessionScopedAll = (snapshot?.evaluations ?? []).filter(
    (e) => !onlyCurrentSession || !currentSessionId || e.sessionID === currentSessionId,
  );
  const allowCount = sessionScopedAll.filter((e) => e.verdict === "ALLOW").length;
  const blockCount = sessionScopedAll.filter((e) => e.verdict === "BLOCK").length;
  const unsureCount = sessionScopedAll.filter((e) => e.verdict === "UNSURE").length;

  tabsHandle.update({
    activeId: activeVerdictTab,
    items: [
      { id: "ALL", label: "All", count: sessionScopedAll.length },
      { id: "ALLOW", label: "ALLOW", count: allowCount },
      { id: "BLOCK", label: "BLOCK", count: blockCount },
      { id: "UNSURE", label: "UNSURE", count: unsureCount },
    ],
  });

  sessionFilterWrap.hidden = !currentSessionId;
  sessionFilterSwitch.update({
    checked: onlyCurrentSession && Boolean(currentSessionId),
    disabled: !currentSessionId,
  });

  const filtered = getFilteredEvaluations();

  if (filtered.length === 0) {
    listWrapEl.hidden = true;
    emptyWrapEl.hidden = false;
    if (emptyHandle) {
      emptyHandle.dispose();
      emptyHandle = null;
    }
    const hasFilters = activeVerdictTab !== "ALL" || searchQuery.trim().length > 0 || onlyCurrentSession;
    emptyHandle = mountEmpty(emptyWrapEl, {
      title: snapshot ? "No matching evaluations" : "Loading evaluations…",
      body: hasFilters
        ? "Adjust the verdict tabs, search query, or session toggle to see more entries."
        : "AutoGate evaluation decisions will appear here once permissions are evaluated.",
      ...(hasFilters
        ? {
            action: {
              label: "Clear filters",
              onClick: () => {
                activeVerdictTab = "ALL";
                searchQuery = "";
                onlyCurrentSession = false;
                searchHandle.update({ value: "" });
                render();
              },
            },
          }
        : {}),
    });
  } else {
    emptyWrapEl.hidden = true;
    listWrapEl.hidden = false;
    if (!filtered.some((e) => e.id === selectedEvalId)) {
      selectedEvalId = filtered[0]?.id ?? null;
    }
    const listItems: ListItem[] = filtered.map((entry) => ({
      id: entry.id,
      leading: entry.toolName,
      title: entry.commandPreview || entry.toolName,
      subtitle: `${formatRelative(entry.timestamp)}${entry.cascade?.winner ? ` · ${entry.cascade.winner === "system1" ? "S1" : "S2"}` : ""}${entry.reasoning ? ` · ${entry.reasoning}` : ""}`,
      badge: {
        label: entry.verdict,
        tone: verdictTone(entry.verdict),
      },
      meta: `${entry.durationMs}ms`,
    }));
    listHandle.update({
      items: listItems,
      selectedId: selectedEvalId,
    });
  }

  renderInspector(filtered);
}

function buildDomOnce(): void {
  const header = document.createElement("div");
  header.className = "ag-header";

  const titleGroup = document.createElement("div");
  titleGroup.className = "ag-title-group";
  const h1 = document.createElement("h1");
  h1.className = "ag-title";
  h1.textContent = "AutoGate";
  const badgeWrap = document.createElement("span");
  runtimeBadge = mountBadge(badgeWrap, { label: "Config", tone: "neutral" });
  titleGroup.append(h1, badgeWrap);

  const headerActions = document.createElement("div");
  headerActions.className = "ag-header-actions";
  refreshBtn = mountButton(headerActions, {
    label: "Refresh",
    variant: "outline",
    size: "xs",
    onClick: () => {
      detailCacheEpoch += 1;
      evalDetailCache.clear();
      evalDetailStatus.clear();
      evalDetailErrors.clear();
      evalDetailSeenHasS2.clear();
      lastInspectorSignature = null;
      void fetchState();
    },
  });

  header.append(titleGroup, headerActions);

  const statusCard = document.createElement("div");
  statusCard.className = "ag-card";

  const controlsGrid = document.createElement("div");
  controlsGrid.className = "ag-controls-grid";

  const switchSlot = document.createElement("div");
  autoModeSwitch = mountSwitch(switchSlot, {
    label: "Auto Mode",
    checked: true,
    onChange: (checked) => {
      autoModeSwitch.update({ checked });
      void performAction(
        { action: "setAutoMode", enabled: checked },
        checked ? "Auto Mode enabled" : "Auto Mode set to Manual",
      );
    },
  });

  const selectSlot = document.createElement("div");
  selectSlot.dataset.control = "fallback-select";
  fallbackSelect = mountSelect(selectSlot, {
    label: "Fallback",
    value: "ntfy",
    options: [
      { id: "ntfy", label: "ntfy (Remote)", hint: "Mobile review" },
      { id: "native", label: "native (Terminal)", hint: "Local prompt" },
    ],
    onChange: (nextVal) => {
      const mode: ReviewFallbackMode = nextVal === "native" ? "native" : "ntfy";
      fallbackSelect.update({ value: mode });
      void performAction(
        { action: "setFallbackMode", mode },
        `Fallback set to ${mode}`,
      );
    },
  });

  const cleanupSlot = document.createElement("div");
  cleanupSlot.dataset.control = "cleanup-select";
  cleanupSelect = mountSelect(cleanupSlot, {
    label: "S2 Cleanup",
    value: "export-and-delete",
    options: [
      { id: "export-and-delete", label: "Export & Delete", hint: "Save DB & remove" },
      { id: "archive", label: "Archive", hint: "Save DB & keep" },
    ],
    onChange: (nextVal) => {
      const mode: EvalSessionCleanupMode =
        nextVal === "archive" ? "archive" : "export-and-delete";
      cleanupSelect.update({ value: mode });
      void performAction(
        { action: "setEvalSessionCleanup", mode },
        `S2 cleanup set to ${mode === "archive" ? "Archive" : "Export & Delete"}`,
      );
    },
  });

  controlsGrid.append(switchSlot, selectSlot, cleanupSlot);

  const statusRow = document.createElement("div");
  statusRow.className = "ag-status-row";

  const statusBadges = document.createElement("div");
  statusBadges.className = "ag-badges-wrap";
  system1Badge = mountBadge(statusBadges, { label: "System 1: disabled", tone: "neutral" });
  breakerBadge = mountBadge(statusBadges, { label: "Breaker: 0/3", tone: "success" });

  resetBreakerWrap = document.createElement("div");
  resetBreakerWrap.hidden = true;
  resetBreakerBtn = mountButton(resetBreakerWrap, {
    label: "Reset Breaker",
    variant: "outline",
    size: "xs",
    onClick: () => void performAction({ action: "resetBreaker" }, "Circuit breaker reset"),
  });

  statusRow.append(statusBadges, resetBreakerWrap);

  statsLineEl = document.createElement("div");
  statsLineEl.className = "ag-stats-line";

  dbLineEl = document.createElement("div");
  dbLineEl.className = "ag-db-line";
  dbLineEl.hidden = true;

  statusCard.append(controlsGrid, statusRow, statsLineEl, dbLineEl);

  bannerHostEl = document.createElement("div");

  const filters = document.createElement("div");
  filters.className = "ag-filters";

  const tabsWrap = document.createElement("div");
  tabsHandle = mountTabs(tabsWrap, {
    items: [
      { id: "ALL", label: "All", count: 0 },
      { id: "ALLOW", label: "ALLOW", count: 0 },
      { id: "BLOCK", label: "BLOCK", count: 0 },
      { id: "UNSURE", label: "UNSURE", count: 0 },
    ],
    activeId: "ALL",
    trackBackground: true,
    onChange: (nextId) => {
      activeVerdictTab =
        nextId === "ALLOW" || nextId === "BLOCK" || nextId === "UNSURE" ? nextId : "ALL";
      render();
    },
  });

  const filterRow = document.createElement("div");
  filterRow.className = "ag-filter-row";

  const searchWrap = document.createElement("div");
  searchWrap.className = "ag-search-wrap";
  searchHandle = mountSearchField(searchWrap, {
    value: "",
    placeholder: "Search tool, command, reason, session…",
    label: "Filter evaluations",
    onChange: (nextValue) => {
      searchQuery = nextValue;
      searchHandle.update({ value: nextValue });
      render();
    },
  });

  sessionFilterWrap = document.createElement("div");
  sessionFilterWrap.hidden = true;
  sessionFilterSwitch = mountSwitch(sessionFilterWrap, {
    label: "Current session",
    checked: false,
    onChange: (checked) => {
      onlyCurrentSession = checked;
      render();
    },
  });

  filterRow.append(searchWrap, sessionFilterWrap);
  filters.append(tabsWrap, filterRow);

  listWrapEl = document.createElement("div");
  listWrapEl.className = "ag-list-wrap";
  listHandle = mountList(listWrapEl, {
    items: [],
    selectedId: null,
    ariaLabel: "AutoGate evaluation history",
    emptyText: "No evaluations found",
    onSelect: (id) => {
      selectedEvalId = id;
      render();
    },
  });

  emptyWrapEl = document.createElement("div");
  emptyWrapEl.hidden = true;

  inspectorSectionEl = document.createElement("div");
  inspectorSectionEl.hidden = true;
  const sepWrap = document.createElement("div");
  mountSeparator(sepWrap, { label: "Evaluation Detail" });
  inspectorBodyEl = document.createElement("div");
  inspectorBodyEl.className = "ag-inspector";
  inspectorSectionEl.append(sepWrap, inspectorBodyEl);

  root.append(
    header,
    statusCard,
    bannerHostEl,
    filters,
    listWrapEl,
    emptyWrapEl,
    inspectorSectionEl,
  );
}

host.onReady((ctx) => {
  applyHostReady(ctx, document.documentElement);
  currentDirectory = ctx.directory;
  currentSessionId = ctx.session?.id ?? null;

  if (!mounted) {
    mounted = true;
    buildDomOnce();
    void fetchState();
    pollTimer = setInterval(() => {
      void fetchState();
    }, 2500);
  } else {
    render();
  }
});

host.onDirectory((dir) => {
  currentDirectory = dir;
  detailCacheEpoch += 1;
  ++fetchSeq;
  evalDetailCache.clear();
  evalDetailStatus.clear();
  evalDetailErrors.clear();
  evalDetailSeenHasS2.clear();
  lastInspectorSignature = null;
  void fetchState();
});

host.onSession((session) => {
  currentSessionId = session?.id ?? null;
  render();
});

window.addEventListener("pagehide", () => {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});
