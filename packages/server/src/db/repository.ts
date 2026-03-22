import { db } from './connection.js';
import { v4 as uuid } from 'uuid';
import type { ResearchSession, ResearchConfig, ResearchStatus, Source, UploadedFile, FollowUpEntry } from '@deep-research/shared';
import type { AgentLogEntry } from '@deep-research/shared';
import { DEFAULT_CONFIG } from '@deep-research/shared';

interface SessionRow {
  id: string;
  query: string;
  status: string;
  model: string | null;
  config: string | null;
  report: string | null;
  sources: string;
  agent_logs: string;
  files: string;
  follow_ups: string;
  plan: string | null;
  created_at: string;
  updated_at: string;
}

function safeJsonParse<T>(value: string, fallback: T, label: string): T {
  try {
    return JSON.parse(value);
  } catch (err) {
    console.warn(`Corrupted JSON in "${label}" column, using default:`, err);
    return fallback;
  }
}

function rowToSession(row: SessionRow): ResearchSession {
  return {
    id: row.id,
    query: row.query,
    status: row.status as ResearchStatus,
    model: row.model,
    config: row.config ? safeJsonParse(row.config, DEFAULT_CONFIG, 'config') : DEFAULT_CONFIG,
    report: row.report,
    sources: safeJsonParse(row.sources, [], 'sources'),
    agentLogs: safeJsonParse(row.agent_logs, [], 'agent_logs'),
    files: safeJsonParse(row.files, [], 'files'),
    followUps: safeJsonParse(row.follow_ups, [], 'follow_ups'),
    plan: row.plan ? safeJsonParse(row.plan, null, 'plan') : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createSession(query: string, model: string, config?: Partial<ResearchConfig>): ResearchSession {
  const id = uuid();
  const fullConfig = { ...DEFAULT_CONFIG, ...config };

  const stmt = db.prepare(`
    INSERT INTO research_sessions (id, query, model, config)
    VALUES (?, ?, ?, ?)
  `);
  stmt.run(id, query, model, JSON.stringify(fullConfig));

  return getSession(id)!;
}

export function getSession(id: string): ResearchSession | null {
  const row = db.prepare('SELECT * FROM research_sessions WHERE id = ?').get(id) as SessionRow | undefined;
  return row ? rowToSession(row) : null;
}

export function listSessions(page: number = 1, limit: number = 20): { sessions: ResearchSession[]; total: number } {
  const offset = (page - 1) * limit;
  const rows = db.prepare('SELECT * FROM research_sessions ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset) as SessionRow[];
  const countRow = db.prepare('SELECT COUNT(*) as count FROM research_sessions').get() as { count: number };
  return {
    sessions: rows.map(rowToSession),
    total: countRow.count,
  };
}

export function updateSession(
  id: string,
  updates: {
    status?: ResearchStatus;
    report?: string;
    sources?: Source[];
    agentLogs?: AgentLogEntry[];
    files?: UploadedFile[];
    followUps?: FollowUpEntry[];
    plan?: unknown;
  },
): ResearchSession | null {
  const parts: string[] = ["updated_at = datetime('now')"];
  const values: unknown[] = [];

  if (updates.status !== undefined) {
    parts.push('status = ?');
    values.push(updates.status);
  }
  if (updates.report !== undefined) {
    parts.push('report = ?');
    values.push(updates.report);
  }
  if (updates.sources !== undefined) {
    parts.push('sources = ?');
    values.push(JSON.stringify(updates.sources));
  }
  if (updates.agentLogs !== undefined) {
    parts.push('agent_logs = ?');
    values.push(JSON.stringify(updates.agentLogs));
  }
  if (updates.files !== undefined) {
    parts.push('files = ?');
    values.push(JSON.stringify(updates.files));
  }
  if (updates.followUps !== undefined) {
    parts.push('follow_ups = ?');
    values.push(JSON.stringify(updates.followUps));
  }
  if (updates.plan !== undefined) {
    parts.push('plan = ?');
    values.push(JSON.stringify(updates.plan));
  }

  values.push(id);
  db.prepare(`UPDATE research_sessions SET ${parts.join(', ')} WHERE id = ?`).run(...values);
  return getSession(id);
}

export function deleteSession(id: string): boolean {
  const result = db.prepare('DELETE FROM research_sessions WHERE id = ?').run(id);
  return result.changes > 0;
}

// Settings helpers
export function getSetting(key: string): string | null {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
}

export function getAllSettings(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const result: Record<string, string> = {};
  for (const row of rows) {
    result[row.key] = row.value;
  }
  return result;
}
