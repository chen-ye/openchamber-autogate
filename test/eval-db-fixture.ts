import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { zstdCompressSync } from "node:zlib";

export const EVAL_DB_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS prompt_templates (
  hash TEXT PRIMARY KEY,
  system_prompt TEXT NOT NULL,
  agent_config TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS s2_sessions (
  s2_session_id TEXT PRIMARY KEY,
  target_session_id TEXT,
  title TEXT,
  agent TEXT,
  directory TEXT,
  status TEXT NOT NULL,
  template_hash TEXT REFERENCES prompt_templates(hash),
  model_id TEXT,
  model_provider TEXT,
  prompt_tokens INTEGER,
  output_tokens INTEGER,
  reasoning_tokens INTEGER,
  cache_read_tokens INTEGER,
  cache_write_tokens INTEGER,
  cost REAL,
  message_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER,
  updated_at INTEGER,
  archived_at INTEGER,
  payload_zstd BLOB NOT NULL,
  raw_bytes INTEGER NOT NULL,
  compressed_bytes INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS evaluations (
  id TEXT PRIMARY KEY,
  source_format TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  session_id TEXT NOT NULL,
  s2_session_id TEXT UNIQUE,
  action_id TEXT,
  tool_name TEXT NOT NULL,
  command_string TEXT NOT NULL,
  target_path TEXT,
  workspace_root TEXT,
  user_prompt TEXT NOT NULL DEFAULT '',
  reasoning TEXT,
  thinking TEXT,
  verdict TEXT NOT NULL,
  risk_level TEXT,
  user_authorization TEXT,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  model_id TEXT,
  model_provider TEXT,
  prompt_tokens INTEGER,
  output_tokens INTEGER,
  reasoning_tokens INTEGER,
  cost REAL,
  attempts INTEGER,
  error TEXT,
  cascade_json TEXT,
  cascade_winner TEXT,
  s2_aborted INTEGER NOT NULL DEFAULT 0,
  source_origin TEXT NOT NULL DEFAULT 'live'
);

CREATE INDEX IF NOT EXISTS idx_evaluations_timestamp ON evaluations(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_evaluations_session_timestamp ON evaluations(session_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_evaluations_verdict_timestamp ON evaluations(verdict, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_s2_sessions_target_created ON s2_sessions(target_session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_s2_sessions_created ON s2_sessions(created_at DESC);
`;

export interface FixturePromptTemplateInput {
  hash?: string;
  systemPrompt: string;
  agentConfig?: string | Record<string, unknown> | null;
  createdAt?: number;
}

export interface FixtureS2SessionInput {
  s2SessionId: string;
  targetSessionId?: string | null;
  title?: string | null;
  agent?: string | null;
  directory?: string | null;
  status?: string;
  systemPrompt?: string | null;
  agentConfig?: string | Record<string, unknown> | null;
  templateHash?: string | null;
  modelId?: string | null;
  modelProvider?: string | null;
  promptTokens?: number | null;
  outputTokens?: number | null;
  reasoningTokens?: number | null;
  cacheReadTokens?: number | null;
  cacheWriteTokens?: number | null;
  cost?: number | null;
  messageCount?: number | null;
  createdAt?: number | null;
  updatedAt?: number | null;
  archivedAt?: number | null;
  payload: unknown;
}

export interface FixtureEvaluationInput {
  id: string;
  sourceFormat?: string;
  timestamp: number;
  sessionId: string;
  s2SessionId?: string | null;
  actionId?: string | null;
  toolName: string;
  commandString?: string;
  targetPath?: string | null;
  workspaceRoot?: string | null;
  userPrompt?: string;
  reasoning?: string | null;
  thinking?: string | null;
  verdict: string;
  riskLevel?: string | null;
  userAuthorization?: string | null;
  durationMs?: number;
  modelId?: string | null;
  modelProvider?: string | null;
  promptTokens?: number | null;
  outputTokens?: number | null;
  reasoningTokens?: number | null;
  cost?: number | null;
  attempts?: number | null;
  error?: string | null;
  cascade?: Record<string, unknown> | null;
  cascadeWinner?: string | null;
  s2Aborted?: boolean;
  sourceOrigin?: string;
}

export interface TestEvalDbHandle {
  dbPath: string;
  db: DatabaseSync;
  insertPromptTemplate: (input: FixturePromptTemplateInput) => string;
  insertS2Session: (input: FixtureS2SessionInput) => void;
  insertEvaluation: (input: FixtureEvaluationInput) => void;
  close: () => void;
}

function serializeAgentConfig(cfg?: string | Record<string, unknown> | null): string | null {
  if (cfg === undefined || cfg === null) return null;
  if (typeof cfg === "string") return cfg;
  const sortedKeys = Object.keys(cfg).sort();
  const ordered: Record<string, unknown> = {};
  for (const key of sortedKeys) {
    ordered[key] = cfg[key];
  }
  return JSON.stringify(ordered);
}

export function computeTemplateHash(
  systemPrompt: string,
  agentConfig?: string | Record<string, unknown> | null,
): string {
  const normCfg = serializeAgentConfig(agentConfig);
  const hash = createHash("sha256");
  hash.update(systemPrompt);
  if (normCfg !== null) {
    hash.update("\0");
    hash.update(normCfg);
  }
  return hash.digest("hex");
}

export function createTestEvalDb(dbPath: string): TestEvalDbHandle {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath, { timeout: 5000 });
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(EVAL_DB_SCHEMA_SQL);

  const insertPromptTemplate = (input: FixturePromptTemplateInput): string => {
    const normCfg = serializeAgentConfig(input.agentConfig);
    const hash = input.hash ?? computeTemplateHash(input.systemPrompt, normCfg);
    db.prepare(
      `INSERT INTO prompt_templates (hash, system_prompt, agent_config, created_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(hash) DO NOTHING`,
    ).run(hash, input.systemPrompt, normCfg, input.createdAt ?? Date.now());
    return hash;
  };

  const insertS2Session = (input: FixtureS2SessionInput): void => {
    let templateHash = input.templateHash ?? null;
    if (input.systemPrompt) {
      templateHash = insertPromptTemplate({
        hash: templateHash ?? undefined,
        systemPrompt: input.systemPrompt,
        agentConfig: input.agentConfig,
        createdAt: input.createdAt ?? Date.now(),
      });
    }

    const rawBuf = Buffer.from(JSON.stringify(input.payload), "utf8");
    const payloadZstd = zstdCompressSync(rawBuf);
    const inferredMsgs =
      typeof input.payload === "object" &&
      input.payload !== null &&
      Array.isArray((input.payload as { messages?: unknown[] }).messages)
        ? (input.payload as { messages: unknown[] }).messages.length
        : 0;

    db.prepare(
      `INSERT INTO s2_sessions (
         s2_session_id, target_session_id, title, agent, directory,
         status, template_hash, model_id, model_provider,
         prompt_tokens, output_tokens, reasoning_tokens,
         cache_read_tokens, cache_write_tokens, cost,
         message_count, created_at, updated_at, archived_at,
         payload_zstd, raw_bytes, compressed_bytes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      input.s2SessionId,
      input.targetSessionId ?? null,
      input.title ?? null,
      input.agent ?? "auto-gate-eval",
      input.directory ?? "/tmp/opencode-auto-gate/sandbox",
      input.status ?? "completed",
      templateHash,
      input.modelId ?? null,
      input.modelProvider ?? null,
      input.promptTokens ?? null,
      input.outputTokens ?? null,
      input.reasoningTokens ?? null,
      input.cacheReadTokens ?? null,
      input.cacheWriteTokens ?? null,
      input.cost ?? null,
      input.messageCount ?? inferredMsgs,
      input.createdAt ?? Date.now(),
      input.updatedAt ?? Date.now(),
      input.archivedAt ?? Date.now(),
      payloadZstd,
      rawBuf.byteLength,
      payloadZstd.byteLength,
    );
  };

  const insertEvaluation = (input: FixtureEvaluationInput): void => {
    const cascadeJson = input.cascade ? JSON.stringify(input.cascade) : null;
    const cascadeWinner =
      input.cascadeWinner ??
      (typeof input.cascade?.winner === "string" ? input.cascade.winner : null);
    const s2Aborted =
      input.s2Aborted !== undefined
        ? input.s2Aborted
          ? 1
          : 0
        : input.cascade?.s2Aborted
          ? 1
          : 0;

    db.prepare(
      `INSERT INTO evaluations (
         id, source_format, timestamp, session_id, s2_session_id,
         action_id, tool_name, command_string, target_path, workspace_root,
         user_prompt, reasoning, thinking, verdict, risk_level,
         user_authorization, duration_ms, model_id, model_provider,
         prompt_tokens, output_tokens, reasoning_tokens, cost, attempts,
         error, cascade_json, cascade_winner, s2_aborted, source_origin
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      input.id,
      input.sourceFormat ?? "opencode",
      input.timestamp,
      input.sessionId,
      input.s2SessionId ?? null,
      input.actionId ?? null,
      input.toolName,
      input.commandString ?? "",
      input.targetPath ?? null,
      input.workspaceRoot ?? null,
      input.userPrompt ?? "",
      input.reasoning ?? null,
      input.thinking ?? null,
      input.verdict,
      input.riskLevel ?? null,
      input.userAuthorization ?? null,
      input.durationMs ?? 0,
      input.modelId ?? null,
      input.modelProvider ?? null,
      input.promptTokens ?? null,
      input.outputTokens ?? null,
      input.reasoningTokens ?? null,
      input.cost ?? null,
      input.attempts ?? null,
      input.error ?? null,
      cascadeJson,
      cascadeWinner,
      s2Aborted,
      input.sourceOrigin ?? "live",
    );
  };

  return {
    dbPath,
    db,
    insertPromptTemplate,
    insertS2Session,
    insertEvaluation,
    close: () => {
      if (db.isOpen) db.close();
    },
  };
}
