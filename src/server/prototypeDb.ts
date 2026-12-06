import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { ShareCardRecord } from '../types/jammie.ts';

export type PrototypeMetricName =
  | 'results_generated'
  | 'shares_started'
  | 'waitlist_clicks';

export interface PrototypeMetricCounts {
  results_generated: number;
  shares_started: number;
  waitlist_clicks: number;
}

export interface StoredShareRow {
  record: ShareCardRecord;
  expiresAt: number;
}

export interface PrototypeDb {
  recordPrototypeMetric: (
    eventId: string,
    metric: PrototypeMetricName,
    shareId?: string
  ) => { incremented: boolean; counts: PrototypeMetricCounts };
  getPrototypeCounts: () => PrototypeMetricCounts;
  saveShareCard: (record: ShareCardRecord, expiresAt: number) => void;
  getShareCard: (id: string) => StoredShareRow | null;
  close: () => void;
}

const METRIC_KEYS: PrototypeMetricName[] = [
  'results_generated',
  'shares_started',
  'waitlist_clicks',
];

function createInMemoryPrototypeDb(): PrototypeDb {
  const counts: PrototypeMetricCounts = {
    results_generated: 0,
    shares_started: 0,
    waitlist_clicks: 0,
  };
  const seenEvents = new Set<string>();
  const shares = new Map<string, StoredShareRow>();

  return {
    recordPrototypeMetric(eventId, metric) {
      if (seenEvents.has(eventId)) {
        return { incremented: false, counts: { ...counts } };
      }
      seenEvents.add(eventId);
      if (seenEvents.size > 50_000) {
        const first = seenEvents.values().next().value;
        if (first) seenEvents.delete(first);
      }
      counts[metric] += 1;
      return { incremented: true, counts: { ...counts } };
    },
    getPrototypeCounts() {
      return { ...counts };
    },
    saveShareCard(record, expiresAt) {
      const now = Date.now();
      for (const [k, v] of shares.entries()) {
        if (v.expiresAt <= now) shares.delete(k);
      }
      if (shares.size >= 5000) {
        const oldest = shares.keys().next().value;
        if (oldest) shares.delete(oldest);
      }
      shares.set(record.id, { record, expiresAt });
    },
    getShareCard(id) {
      const entry = shares.get(id);
      if (!entry) return null;
      if (entry.expiresAt <= Date.now()) {
        shares.delete(id);
        return null;
      }
      return entry;
    },
    close() {
      // No-op for memory store
    },
  };
}

export function createPrototypeDb(dbPathInput?: string): PrototypeDb {
  const targetPath =
    dbPathInput ||
    process.env.JAMMIE_DB_PATH ||
    path.resolve(process.cwd(), 'data', 'jammie.db');

  try {
    if (targetPath !== ':memory:') {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    }
    const db = new DatabaseSync(targetPath);
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA busy_timeout = 3000;');
    db.exec(`
      CREATE TABLE IF NOT EXISTS prototype_counters (
        metric TEXT PRIMARY KEY,
        value INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS prototype_events (
        event_id TEXT PRIMARY KEY,
        metric TEXT NOT NULL,
        share_id TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS share_cards (
        id TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_share_cards_expires ON share_cards (expires_at);
    `);

    const seedStmt = db.prepare(
      'INSERT OR IGNORE INTO prototype_counters (metric, value) VALUES (?, 0)'
    );
    for (const metric of METRIC_KEYS) {
      seedStmt.run(metric);
    }

    const selectCountersStmt = db.prepare(
      'SELECT metric, value FROM prototype_counters'
    );
    const insertEventStmt = db.prepare(
      'INSERT OR IGNORE INTO prototype_events (event_id, metric, share_id, created_at) VALUES (?, ?, ?, ?)'
    );
    const incrementCounterStmt = db.prepare(
      'UPDATE prototype_counters SET value = value + 1 WHERE metric = ?'
    );
    const upsertShareStmt = db.prepare(
      'INSERT OR REPLACE INTO share_cards (id, payload, created_at, expires_at) VALUES (?, ?, ?, ?)'
    );
    const selectShareStmt = db.prepare(
      'SELECT payload, expires_at FROM share_cards WHERE id = ?'
    );
    const deleteShareStmt = db.prepare('DELETE FROM share_cards WHERE id = ?');
    const pruneExpiredSharesStmt = db.prepare(
      'DELETE FROM share_cards WHERE expires_at <= ?'
    );

    const getCounts = (): PrototypeMetricCounts => {
      const counts: PrototypeMetricCounts = {
        results_generated: 0,
        shares_started: 0,
        waitlist_clicks: 0,
      };
      const rows = selectCountersStmt.all() as Array<{
        metric: string;
        value: number;
      }>;
      for (const row of rows) {
        if (
          row.metric === 'results_generated' ||
          row.metric === 'shares_started' ||
          row.metric === 'waitlist_clicks'
        ) {
          counts[row.metric] = Number(row.value) || 0;
        }
      }
      return counts;
    };

    return {
      recordPrototypeMetric(eventId, metric, shareId) {
        const nowIso = new Date().toISOString();
        let incremented = false;
        db.exec('BEGIN IMMEDIATE');
        try {
          const result = insertEventStmt.run(
            eventId,
            metric,
            shareId ?? null,
            nowIso
          );
          if (Number(result.changes) > 0) {
            incrementCounterStmt.run(metric);
            incremented = true;
          }
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        return { incremented, counts: getCounts() };
      },

      getPrototypeCounts() {
        return getCounts();
      },

      saveShareCard(record, expiresAt) {
        pruneExpiredSharesStmt.run(Date.now());
        upsertShareStmt.run(
          record.id,
          JSON.stringify(record),
          record.createdAt,
          expiresAt
        );
      },

      getShareCard(id) {
        const row = selectShareStmt.get(id) as
          | { payload: string; expires_at: number }
          | undefined;
        if (!row) return null;
        if (Number(row.expires_at) <= Date.now()) {
          deleteShareStmt.run(id);
          return null;
        }
        try {
          const parsed = JSON.parse(row.payload) as ShareCardRecord;
          return {
            record: parsed,
            expiresAt: Number(row.expires_at),
          };
        } catch {
          return null;
        }
      },

      close() {
        try {
          db.close();
        } catch {
          // Ignore close errors
        }
      },
    };
  } catch (err) {
    console.warn(
      '[prototypeDb] Falling back to in-memory store:',
      err instanceof Error ? err.message : 'SQLite unavailable'
    );
    return createInMemoryPrototypeDb();
  }
}
