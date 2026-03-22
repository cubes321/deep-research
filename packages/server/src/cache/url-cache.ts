import { db } from '../db/connection.js';

export interface CachedPage {
  url: string;
  title: string;
  content: string;
  fetchedAt: string;
}

export function getCachedUrl(url: string): CachedPage | null {
  const row = db
    .prepare(
      `SELECT url, title, content, fetched_at
       FROM url_cache
       WHERE url = ?
         AND datetime(fetched_at, '+' || ttl_hours || ' hours') > datetime('now')`,
    )
    .get(url) as { url: string; title: string; content: string; fetched_at: string } | undefined;

  if (!row) return null;

  return {
    url: row.url,
    title: row.title,
    content: row.content,
    fetchedAt: row.fetched_at,
  };
}

export function setCachedUrl(
  url: string,
  title: string,
  content: string,
  ttlHours: number = 24,
): void {
  db.prepare(
    `INSERT OR REPLACE INTO url_cache (url, title, content, fetched_at, ttl_hours)
     VALUES (?, ?, ?, datetime('now'), ?)`,
  ).run(url, title, content, ttlHours);
}

export function clearExpiredCache(): number {
  const result = db
    .prepare(
      `DELETE FROM url_cache
       WHERE datetime(fetched_at, '+' || ttl_hours || ' hours') <= datetime('now')`,
    )
    .run();
  return result.changes;
}
