import { and, desc, eq, isNotNull } from 'drizzle-orm';

import { db } from '../client';
import { events } from '../schema';
import type { Category, EventOrigin, EventType, ServerEvent, ShikharaEvent } from '@/core/types';

function rowToEvent(row: typeof events.$inferSelect): ShikharaEvent {
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(row.payload) as Record<string, unknown>;
  } catch {
    parsed = {};
  }
  return {
    id: row.id,
    type: row.type as EventType,
    category: row.category as Category,
    author_id: row.authorId,
    device_id: row.deviceId,
    observed_at: row.observedAt,
    lat: row.lat,
    lon: row.lon,
    alt: row.alt,
    ref_id: row.refId,
    payload: parsed,
    local_photo_uri: row.localPhotoUri,
    origin: row.origin as EventOrigin,
    uploaded: row.uploaded === 1,
  };
}

export function listLocalEvents(): ShikharaEvent[] {
  const rows = db.select().from(events).orderBy(desc(events.observedAt)).all();
  return rows.map(rowToEvent);
}

export function getLocalEventById(id: string): ShikharaEvent | null {
  const row = db.select().from(events).where(eq(events.id, id)).get();
  return row ? rowToEvent(row) : null;
}

export function insertLocalEvent(ev: ShikharaEvent): void {
  db.insert(events)
    .values({
      id: ev.id,
      type: ev.type,
      category: ev.category,
      authorId: ev.author_id,
      deviceId: ev.device_id,
      observedAt: ev.observed_at,
      lat: ev.lat,
      lon: ev.lon,
      alt: ev.alt,
      refId: ev.ref_id,
      payload: JSON.stringify(ev.payload),
      localPhotoUri: ev.local_photo_uri ?? null,
      origin: ev.origin,
      uploaded: ev.uploaded ? 1 : 0,
    })
    .onConflictDoNothing()
    .run();
}

export function upsertCloudEvents(items: ServerEvent[]): void {
  for (const item of items) {
    db.insert(events)
      .values({
        id: item.id,
        type: item.type,
        category: item.category,
        authorId: item.author_id,
        deviceId: item.device_id,
        observedAt: item.observed_at,
        lat: item.lat,
        lon: item.lon,
        alt: item.alt,
        refId: item.ref_id,
        payload: JSON.stringify(item.payload ?? {}),
        localPhotoUri: null,
        origin: 'cloud',
        uploaded: 1,
      })
      .onConflictDoUpdate({
        target: events.id,
        set: { uploaded: 1 },
      })
      .run();
  }
}

export function markEventsUploaded(ids: string[]): void {
  for (const id of ids) {
    db.update(events).set({ uploaded: 1 }).where(eq(events.id, id)).run();
  }
}

export function listEventsPendingPhotoUpload(): ShikharaEvent[] {
  return db
    .select()
    .from(events)
    .where(and(eq(events.uploaded, 1), isNotNull(events.localPhotoUri)))
    .all()
    .map(rowToEvent)
    .filter((ev) => ev.local_photo_uri && !ev.payload.photo_url);
}

export function setEventPhotoUrl(eventId: string, photoUrl: string): void {
  const existing = getLocalEventById(eventId);
  if (!existing) return;
  const nextPayload = { ...existing.payload, photo_url: photoUrl };
  db.update(events)
    .set({ payload: JSON.stringify(nextPayload) })
    .where(eq(events.id, eventId))
    .run();
}
