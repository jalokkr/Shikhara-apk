import { eq } from 'drizzle-orm';

import { db } from '../client';
import { settings } from '../schema';
import { newId } from '@/core/uuid';

export function getSetting(key: string): string | null {
  const row = db.select().from(settings).where(eq(settings.key, key)).get();
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  db.insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value },
    })
    .run();
}

export function getSyncCursor(): number {
  const raw = getSetting('sync_cursor');
  const parsed = raw ? Number(raw) : 0;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function setSyncCursor(cursor: number): void {
  setSetting('sync_cursor', String(cursor));
}

export function getLastSyncAt(): string | null {
  return getSetting('last_sync_at');
}

export function setLastSyncAt(iso: string): void {
  setSetting('last_sync_at', iso);
}

export function getOrCreateDeviceId(): string {
  const existing = getSetting('device_id');
  if (existing) return existing;
  const created = newId();
  setSetting('device_id', created);
  return created;
}
