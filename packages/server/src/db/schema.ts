import { db } from './connection.js';

function columnExists(table: string, column: string): boolean {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return columns.some((c) => c.name === column);
}

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS research_sessions (
      id            TEXT PRIMARY KEY,
      query         TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'pending',
      model         TEXT,
      config        TEXT,
      report        TEXT,
      sources       TEXT DEFAULT '[]',
      agent_logs    TEXT DEFAULT '[]',
      files         TEXT DEFAULT '[]',
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_created_at
      ON research_sessions(created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_sessions_status
      ON research_sessions(status);

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS url_cache (
      url         TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      content     TEXT NOT NULL,
      fetched_at  TEXT NOT NULL DEFAULT (datetime('now')),
      ttl_hours   INTEGER NOT NULL DEFAULT 24
    );
  `);

  // Migrations for columns added after initial schema
  if (!columnExists('research_sessions', 'follow_ups')) {
    db.exec(`ALTER TABLE research_sessions ADD COLUMN follow_ups TEXT DEFAULT '[]'`);
  }
  if (!columnExists('research_sessions', 'plan')) {
    db.exec(`ALTER TABLE research_sessions ADD COLUMN plan TEXT`);
  }
}
