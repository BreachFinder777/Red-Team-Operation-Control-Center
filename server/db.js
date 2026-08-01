// ============================================================
// SQLite Database Layer (Node built-in node:sqlite — no deps)
// Stores the full platform state durably on disk instead of
// relying on browser localStorage.
// ============================================================

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Allow overriding the data dir (e.g. a Docker volume) via REDTEAM_DATA_DIR.
const DATA_DIR = process.env.REDTEAM_DATA_DIR || join(__dirname, '..', 'data');
const DB_PATH = join(DATA_DIR, 'redteam.db');

mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// ── Schema ────────────────────────────────────────────────
// Each collection stores the frontend's exact object shape as
// JSON (data column), with id + engagementId columns for querying.
db.exec(`
  CREATE TABLE IF NOT EXISTS engagements (
    id            TEXT PRIMARY KEY,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS targets (
    id            TEXT PRIMARY KEY,
    engagement_id TEXT,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS findings (
    id            TEXT PRIMARY KEY,
    engagement_id TEXT,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS vulnerabilities (
    id            TEXT PRIMARY KEY,
    engagement_id TEXT,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS attack_paths (
    id            TEXT PRIMARY KEY,
    engagement_id TEXT,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS simulations (
    id            TEXT PRIMARY KEY,
    engagement_id TEXT,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tool_results (
    id            TEXT PRIMARY KEY,
    engagement_id TEXT,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activity_log (
    id            TEXT PRIMARY KEY,
    engagement_id TEXT,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS app_meta (
    key           TEXT PRIMARY KEY,
    value         TEXT
  );
`);

// ── Helpers ───────────────────────────────────────────────
function insertAll(table, rows, hasEngagementId) {
  if (!rows || rows.length === 0) return;
  const stmt = hasEngagementId
    ? db.prepare(`INSERT OR REPLACE INTO ${table} (id, engagement_id, data) VALUES (?, ?, ?)`)
    : db.prepare(`INSERT OR REPLACE INTO ${table} (id, data) VALUES (?, ?)`);
  for (const row of rows) {
    if (!row || typeof row.id !== 'string') continue;
    if (hasEngagementId) {
      stmt.run(row.id, row.engagementId || null, JSON.stringify(row));
    } else {
      stmt.run(row.id, JSON.stringify(row));
    }
  }
}

function readAll(table, hasEngagementId = true) {
  const rows = db.prepare(`SELECT data FROM ${table}`).all();
  return rows
    .map((r) => {
      try { return JSON.parse(r.data); } catch { return null; }
    })
    .filter(Boolean);
}

function clearTable(table) {
  db.exec(`DELETE FROM ${table}`);
}

// ── Public API ────────────────────────────────────────────
export function loadState() {
  try {
    return {
      engagements: readAll('engagements', false),
      targets: readAll('targets'),
      findings: readAll('findings'),
      vulnerabilities: readAll('vulnerabilities'),
      attackPaths: readAll('attack_paths'),
      simulations: readAll('simulations'),
      toolResults: readAll('tool_results'),
      activityLog: readAll('activity_log'),
      activeEngagementId: db.prepare(`SELECT value FROM app_meta WHERE key = 'activeEngagementId'`).get()?.value ?? null,
    };
  } catch (err) {
    console.error('Failed to load state from SQLite:', err.message);
    return null;
  }
}

export function saveState(state) {
  if (!state || typeof state !== 'object') return;
  db.exec('BEGIN');
  try {
    clearTable('engagements');
    clearTable('targets');
    clearTable('findings');
    clearTable('vulnerabilities');
    clearTable('attack_paths');
    clearTable('simulations');
    clearTable('tool_results');
    clearTable('activity_log');

    insertAll('engagements', state.engagements || [], false);
    insertAll('targets', state.targets || [], true);
    insertAll('findings', state.findings || [], true);
    insertAll('vulnerabilities', state.vulnerabilities || [], true);
    insertAll('attack_paths', state.attackPaths || [], true);
    insertAll('simulations', state.simulations || [], true);
    insertAll('tool_results', state.toolResults || [], true);
    insertAll('activity_log', state.activityLog || [], true);

    const meta = db.prepare(`INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)`);
    meta.run('activeEngagementId', state.activeEngagementId ?? '');

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('Failed to save state to SQLite:', err.message);
    throw err;
  }
}

export function clearState() {
  db.exec('BEGIN');
  try {
    clearTable('engagements');
    clearTable('targets');
    clearTable('findings');
    clearTable('vulnerabilities');
    clearTable('attack_paths');
    clearTable('simulations');
    clearTable('tool_results');
    clearTable('activity_log');
    db.exec(`DELETE FROM app_meta`);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getDbInfo() {
  const count = (t) => db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c;
  return {
    path: DB_PATH,
    counts: {
      engagements: count('engagements'),
      targets: count('targets'),
      findings: count('findings'),
      vulnerabilities: count('vulnerabilities'),
      attackPaths: count('attack_paths'),
      simulations: count('simulations'),
      toolResults: count('tool_results'),
      activityLog: count('activity_log'),
    },
  };
}

export default db;
