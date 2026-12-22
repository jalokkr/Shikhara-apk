import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const events = sqliteTable('events', {
  id: text('id').primaryKey(),
  type: text('type').notNull(), // REPORT | CONFIRM | DENY
  category: text('category').notNull(),
  authorId: text('author_id').notNull(),
  deviceId: text('device_id').notNull(),
  observedAt: text('observed_at').notNull(),
  lat: real('lat').notNull(),
  lon: real('lon').notNull(),
  alt: real('alt'),
  refId: text('ref_id'),
  payload: text('payload').notNull().default('{}'),
  localPhotoUri: text('local_photo_uri'),
  origin: text('origin').notNull().default('local'), // local | cloud
  uploaded: integer('uploaded').notNull().default(0),
});

export const outbox = sqliteTable('outbox', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(), // sos | checkin | trip_pos | report | confirm | deny
  priority: integer('priority').notNull(), // lower = higher priority
  payload: text('payload').notNull(),
  attempts: integer('attempts').notNull().default(0),
  nextRetryAt: integer('next_retry_at').notNull().default(0),
  createdAt: integer('created_at').notNull(),
});

export const trackPoints = sqliteTable('track_points', {
  id: text('id').primaryKey(),
  tripId: text('trip_id').notNull(),
  recordedAt: text('recorded_at').notNull(),
  lat: real('lat').notNull(),
  lon: real('lon').notNull(),
  alt: real('alt'),
  accuracyM: real('accuracy_m'),
  uploaded: integer('uploaded').notNull().default(0),
});

export const trips = sqliteTable('trips', {
  id: text('id').primaryKey(),
  routeName: text('route_name').notNull(),
  expectedReturn: text('expected_return').notNull(),
  graceMinutes: integer('grace_minutes').notNull().default(60),
  status: text('status').notNull().default('planned'),
  shareToken: text('share_token').notNull(),
  familyLink: text('family_link').notNull().default(''),
  contacts: text('contacts').notNull().default('[]'),
  lastLat: real('last_lat'),
  lastLon: real('last_lon'),
  lastSeen: text('last_seen'),
  startedAt: text('started_at'),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
