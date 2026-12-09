import { DatabaseSync } from "node:sqlite"
import { mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
export const DB_PATH = process.env.DB_PATH || resolve(ROOT, "data", "gonovum.db")
mkdirSync(dirname(DB_PATH), { recursive: true })

export const db = new DatabaseSync(DB_PATH)
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;")

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL DEFAULT '',
  pass_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS content (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS locations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  map_url TEXT NOT NULL DEFAULT '',
  phone_recruit TEXT NOT NULL DEFAULT '',
  phone_tollfree TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  transit_url TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS studies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL,
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  ongoing INTEGER NOT NULL DEFAULT 0,
  compensation TEXT NOT NULL DEFAULT '',
  criteria TEXT NOT NULL DEFAULT '[]',
  study_type TEXT NOT NULL DEFAULT '',
  drug_type TEXT NOT NULL DEFAULT '',
  screening_dates TEXT NOT NULL DEFAULT '',
  duration TEXT NOT NULL DEFAULT '',
  return_visits TEXT NOT NULL DEFAULT '[]',
  limited INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS referral_sites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Medical clinic',
  contact_name TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS referral_visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL COLLATE NOCASE,
  site_id INTEGER REFERENCES referral_sites(id) ON DELETE SET NULL,
  session_id TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  heard_about TEXT NOT NULL DEFAULT '',
  referral_code TEXT NOT NULL DEFAULT '' COLLATE NOCASE,
  referral_site_id INTEGER REFERENCES referral_sites(id) ON DELETE SET NULL,
  data TEXT NOT NULL DEFAULT '{}',
  page TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pages (
  key TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'custom',
  slug TEXT NOT NULL UNIQUE,
  data TEXT NOT NULL DEFAULT '{}',
  draft TEXT,
  status TEXT NOT NULL DEFAULT 'offline',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_sub_created ON submissions(created_at);
CREATE INDEX IF NOT EXISTS idx_sub_ref ON submissions(referral_code);
CREATE INDEX IF NOT EXISTS idx_visit_code ON referral_visits(code, created_at);
`)

// Migration: studies gained an "additional information" column.
if (!db.prepare("PRAGMA table_info(studies)").all().some((c) => c.name === "notes")) db.exec("ALTER TABLE studies ADD COLUMN notes TEXT NOT NULL DEFAULT ''")
// Migration: studies gained an optional card photo.
if (!db.prepare("PRAGMA table_info(studies)").all().some((c) => c.name === "image")) db.exec("ALTER TABLE studies ADD COLUMN image TEXT NOT NULL DEFAULT ''")

// Migration: content rows gained a draft column (unpublished edits).
if (!db.prepare("PRAGMA table_info(content)").all().some((c) => c.name === "draft")) db.exec("ALTER TABLE content ADD COLUMN draft TEXT")

export const all = (sql, ...p) => db.prepare(sql).all(...p)
export const get = (sql, ...p) => db.prepare(sql).get(...p)
export const run = (sql, ...p) => db.prepare(sql).run(...p)

export function getContent(key, fallback = null) {
  const row = get("SELECT value FROM content WHERE key = ?", key)
  return row ? JSON.parse(row.value) : fallback
}
/** Publish a content value (and drop any draft of it). */
export function setContent(key, value) {
  run(
    "INSERT INTO content (key, value, draft, updated_at) VALUES (?, ?, NULL, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, draft = NULL, updated_at = excluded.updated_at",
    key,
    JSON.stringify(value),
  )
}
/** Value including unpublished edits. */
export function getContentDraft(key, fallback = null) {
  const row = get("SELECT value, draft FROM content WHERE key = ?", key)
  return row ? JSON.parse(row.draft ?? row.value) : fallback
}

export const parseStudy = (s) =>
  s && { ...s, criteria: JSON.parse(s.criteria || "[]"), return_visits: JSON.parse(s.return_visits || "[]"), ongoing: !!s.ongoing, limited: !!s.limited }

export const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
