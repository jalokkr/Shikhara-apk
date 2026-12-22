import { rawSqlite } from './client';

/**
 * Idempotent local schema bootstrap executed on app startup (and safely from background task).
 */
export function ensureDatabaseReady(): void {
  rawSqlite.execSync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      author_id TEXT NOT NULL,
      device_id TEXT NOT NULL,
      observed_at TEXT NOT NULL,
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      alt REAL,
      ref_id TEXT,
      payload TEXT NOT NULL DEFAULT '{}',
      local_photo_uri TEXT,
      origin TEXT NOT NULL DEFAULT 'local',
      uploaded INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
    CREATE INDEX IF NOT EXISTS idx_events_observed_at ON events(observed_at);

    CREATE TABLE IF NOT EXISTS outbox (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL,
      priority INTEGER NOT NULL,
      payload TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      next_retry_at INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_outbox_priority_created ON outbox(priority, created_at);

    CREATE TABLE IF NOT EXISTS track_points (
      id TEXT PRIMARY KEY NOT NULL,
      trip_id TEXT NOT NULL,
      recorded_at TEXT NOT NULL,
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      alt REAL,
      accuracy_m REAL,
      uploaded INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_track_points_trip ON track_points(trip_id, uploaded);

    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY NOT NULL,
      route_name TEXT NOT NULL,
      expected_return TEXT NOT NULL,
      grace_minutes INTEGER NOT NULL DEFAULT 60,
      status TEXT NOT NULL DEFAULT 'planned',
      share_token TEXT NOT NULL,
      family_link TEXT NOT NULL DEFAULT '',
      contacts TEXT NOT NULL DEFAULT '[]',
      last_lat REAL,
      last_lon REAL,
      last_seen TEXT,
      started_at TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
}
