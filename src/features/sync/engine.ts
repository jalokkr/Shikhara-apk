import type { OutboxItem, ServerEvent } from '@/core/types';

export interface SyncPushPayloadEvent {
  id: string;
  type: string;
  category: string;
  device_id: string;
  observed_at: string;
  lat: number;
  lon: number;
  alt: number | null;
  ref_id: string | null;
  payload: Record<string, unknown>;
}

export interface SyncPushResponse {
  accepted: string[];
  rejected?: { id: string; reason: string }[];
  server_time: string;
}

export interface SyncPullResponse {
  events: ServerEvent[];
  next_cursor: number;
  has_more: boolean;
  server_time: string;
}

export interface SyncStore {
  listDueOutbox(limit: number, nowMs: number): OutboxItem[];
  removeOutboxIds(ids: string[]): void;
  markEventsUploaded(ids: string[]): void;
  scheduleRetry(ids: string[], attempts: number, nextRetryAt: number): void;
  getCursor(): number;
  setCursor(cursor: number): void;
  savePulledEvents(events: ServerEvent[]): void;
  setLastSyncAt(iso: string): void;
}

export interface SyncTransport {
  pushEvents(events: SyncPushPayloadEvent[]): Promise<SyncPushResponse>;
  sendCheckin(tripId: string): Promise<void>;
  pullEvents(region: string, cursor: number): Promise<SyncPullResponse>;
}

export interface SyncResult {
  pushedCount: number;
  pulledCount: number;
  cursor: number;
  errors: string[];
}

export function computeBackoffMs(
  attempts: number,
  baseMs: number = 5_000,
  maxMs: number = 5 * 60_000
): number {
  const safeAttempts = Math.max(1, attempts);
  return Math.min(maxMs, baseMs * 2 ** (safeAttempts - 1));
}

export function sortOutboxByPriority(items: OutboxItem[]): OutboxItem[] {
  return [...items].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.created_at - b.created_at;
  });
}

/**
 * Pure, testable sync cycle:
 * 1. Push due outbox items in priority order (SOS/check-ins first, then reports/confirms/denies).
 * 2. Pull new events starting at stored cursor.
 * 3. Only advance the cursor AFTER savePulledEvents succeeds.
 */
export async function runSyncCycle(
  store: SyncStore,
  transport: SyncTransport,
  region: string,
  options: { batchSize?: number; nowMs?: number } = {}
): Promise<SyncResult> {
  const batchSize = options.batchSize ?? 50;
  const nowMs = options.nowMs ?? Date.now();
  const errors: string[] = [];
  let pushedCount = 0;
  let pulledCount = 0;

  const due = sortOutboxByPriority(store.listDueOutbox(batchSize, nowMs));

  // Push urgent check-ins before event batches.
  for (const item of due) {
    if (item.kind !== 'checkin' && item.kind !== 'sos') continue;
    try {
      const parsed = JSON.parse(item.payload) as { trip_id?: string };
      if (parsed.trip_id) {
        await transport.sendCheckin(parsed.trip_id);
      }
      store.removeOutboxIds([item.id]);
      pushedCount += 1;
    } catch (err) {
      const attempts = item.attempts + 1;
      store.scheduleRetry([item.id], attempts, nowMs + computeBackoffMs(attempts));
      errors.push(err instanceof Error ? err.message : 'Check-in push failed');
    }
  }

  const eventItems = due.filter(
    (item) => item.kind === 'report' || item.kind === 'confirm' || item.kind === 'deny'
  );
  if (eventItems.length > 0) {
    try {
      const payloadEvents = eventItems.map(
        (item) => JSON.parse(item.payload) as SyncPushPayloadEvent
      );
      const res = await transport.pushEvents(payloadEvents);
      if (res.accepted.length > 0) {
        store.removeOutboxIds(res.accepted);
        store.markEventsUploaded(res.accepted);
        pushedCount += res.accepted.length;
      }
      // Drop permanently rejected future-skew items? Keep them backed off so clock fix can retry.
      const rejectedIds = (res.rejected ?? []).map((r) => r.id);
      if (rejectedIds.length > 0) {
        store.scheduleRetry(rejectedIds, 1, nowMs + computeBackoffMs(1));
        errors.push(`${rejectedIds.length} event(s) rejected by server`);
      }
    } catch (err) {
      const ids = eventItems.map((i) => i.id);
      const maxAttempts = Math.max(...eventItems.map((i) => i.attempts)) + 1;
      store.scheduleRetry(ids, maxAttempts, nowMs + computeBackoffMs(maxAttempts));
      errors.push(err instanceof Error ? err.message : 'Event push failed');
    }
  }

  // Pull new events and advance cursor strictly after persistence succeeds.
  let cursor = store.getCursor();
  try {
    const pull = await transport.pullEvents(region, cursor);
    if (pull.events.length > 0) {
      store.savePulledEvents(pull.events);
      pulledCount += pull.events.length;
    }
    if (pull.next_cursor > cursor) {
      store.setCursor(pull.next_cursor);
      cursor = pull.next_cursor;
    }
    store.setLastSyncAt(pull.server_time || new Date(nowMs).toISOString());
  } catch (err) {
    errors.push(err instanceof Error ? err.message : 'Event pull failed');
  }

  return { pushedCount, pulledCount, cursor, errors };
}
