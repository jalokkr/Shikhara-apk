import {
  computeBackoffMs,
  runSyncCycle,
  sortOutboxByPriority,
  type SyncStore,
  type SyncTransport,
} from '@/features/sync/engine';
import type { OutboxItem, ServerEvent } from '@/core/types';

function makeMemoryStore(initialOutbox: OutboxItem[], initialCursor = 0) {
  let outbox = [...initialOutbox];
  let cursor = initialCursor;
  let lastSyncAt: string | null = null;
  const uploaded: string[] = [];
  const savedEvents: ServerEvent[] = [];
  const retries: { ids: string[]; attempts: number; nextRetryAt: number }[] = [];

  const store: SyncStore = {
    listDueOutbox: (limit, nowMs) =>
      outbox.filter((i) => i.next_retry_at <= nowMs).slice(0, limit),
    removeOutboxIds: (ids) => {
      outbox = outbox.filter((i) => !ids.includes(i.id));
    },
    markEventsUploaded: (ids) => {
      uploaded.push(...ids);
    },
    scheduleRetry: (ids, attempts, nextRetryAt) => {
      retries.push({ ids, attempts, nextRetryAt });
      outbox = outbox.map((i) =>
        ids.includes(i.id) ? { ...i, attempts, next_retry_at: nextRetryAt } : i
      );
    },
    getCursor: () => cursor,
    setCursor: (next) => {
      cursor = next;
    },
    savePulledEvents: (events) => {
      savedEvents.push(...events);
    },
    setLastSyncAt: (iso) => {
      lastSyncAt = iso;
    },
  };

  return {
    store,
    getOutbox: () => outbox,
    getCursor: () => cursor,
    getLastSyncAt: () => lastSyncAt,
    uploaded,
    savedEvents,
    retries,
  };
}

describe('sync engine', () => {
  test('orders check-ins and SOS ahead of reports', () => {
    const items: OutboxItem[] = [
      { id: 'r1', kind: 'report', priority: 3, payload: '{}', attempts: 0, next_retry_at: 0, created_at: 1 },
      { id: 'c1', kind: 'checkin', priority: 1, payload: '{}', attempts: 0, next_retry_at: 0, created_at: 2 },
      { id: 's1', kind: 'sos', priority: 0, payload: '{}', attempts: 0, next_retry_at: 0, created_at: 3 },
    ];
    expect(sortOutboxByPriority(items).map((i) => i.id)).toEqual(['s1', 'c1', 'r1']);
  });

  test('pushes check-in first, then reports, then pulls and advances cursor', async () => {
    const order: string[] = [];
    const mem = makeMemoryStore([
      {
        id: 'rep-1',
        kind: 'report',
        priority: 3,
        payload: JSON.stringify({
          id: 'rep-1',
          type: 'REPORT',
          category: 'RIVER_LEVEL',
          device_id: 'd1',
          observed_at: '2026-12-22T10:00:00Z',
          lat: 32.24,
          lon: 76.32,
          alt: null,
          ref_id: null,
          payload: { choice: 'knee' },
        }),
        attempts: 0,
        next_retry_at: 0,
        created_at: 1,
      },
      {
        id: 'chk-1',
        kind: 'checkin',
        priority: 1,
        payload: JSON.stringify({ trip_id: 'trip-9' }),
        attempts: 0,
        next_retry_at: 0,
        created_at: 2,
      },
    ]);

    const transport: SyncTransport = {
      sendCheckin: async (tripId) => {
        order.push(`checkin:${tripId}`);
      },
      pushEvents: async (events) => {
        order.push(`push:${events.map((e) => e.id).join(',')}`);
        return { accepted: events.map((e) => e.id), server_time: '2026-12-22T10:05:00Z' };
      },
      pullEvents: async (_region, cursor) => {
        order.push(`pull:${cursor}`);
        return {
          events: [
            {
              seq: 42,
              id: 'srv-1',
              type: 'REPORT',
              category: 'BRIDGE',
              author_id: 'u2',
              device_id: 'd2',
              observed_at: '2026-12-22T09:00:00Z',
              received_at: '2026-12-22T10:00:00Z',
              lat: 32.25,
              lon: 76.33,
              alt: null,
              ref_id: null,
              payload: { choice: 'intact' },
            },
          ],
          next_cursor: 42,
          has_more: false,
          server_time: '2026-12-22T10:05:00Z',
        };
      },
    };

    const res = await runSyncCycle(mem.store, transport, 'sample-valley', { nowMs: 1000 });
    expect(order).toEqual(['checkin:trip-9', 'push:rep-1', 'pull:0']);
    expect(res.pushedCount).toBe(2);
    expect(res.pulledCount).toBe(1);
    expect(mem.getOutbox()).toHaveLength(0);
    expect(mem.uploaded).toEqual(['rep-1']);
    expect(mem.getCursor()).toBe(42);
    expect(mem.savedEvents).toHaveLength(1);
  });

  test('does not advance cursor if saving pulled events throws', async () => {
    const mem = makeMemoryStore([], 7);
    mem.store.savePulledEvents = () => {
      throw new Error('SQLite disk full');
    };
    const transport: SyncTransport = {
      sendCheckin: async () => {},
      pushEvents: async () => ({ accepted: [], server_time: '2026-12-22T10:05:00Z' }),
      pullEvents: async () => ({
        events: [
          {
            seq: 12,
            id: 'srv-2',
            type: 'REPORT',
            category: 'SNOW_ICE',
            author_id: 'u2',
            device_id: 'd2',
            observed_at: '2026-12-22T09:00:00Z',
            received_at: '2026-12-22T10:00:00Z',
            lat: 32.25,
            lon: 76.33,
            alt: null,
            ref_id: null,
            payload: {},
          },
        ],
        next_cursor: 12,
        has_more: false,
        server_time: '2026-12-22T10:05:00Z',
      }),
    };

    const res = await runSyncCycle(mem.store, transport, 'sample-valley');
    expect(mem.getCursor()).toBe(7);
    expect(res.errors[0]).toContain('SQLite disk full');
  });

  test('schedules exponential backoff when push fails', async () => {
    const mem = makeMemoryStore([
      {
        id: 'rep-fail',
        kind: 'report',
        priority: 3,
        payload: JSON.stringify({ id: 'rep-fail' }),
        attempts: 1,
        next_retry_at: 0,
        created_at: 1,
      },
    ]);
    const transport: SyncTransport = {
      sendCheckin: async () => {},
      pushEvents: async () => {
        throw new Error('Network offline');
      },
      pullEvents: async () => ({
        events: [],
        next_cursor: 0,
        has_more: false,
        server_time: '2026-12-22T10:05:00Z',
      }),
    };

    const res = await runSyncCycle(mem.store, transport, 'sample-valley', { nowMs: 1_000 });
    expect(res.pushedCount).toBe(0);
    expect(mem.retries[0]?.attempts).toBe(2);
    expect(mem.retries[0]?.nextRetryAt).toBe(1_000 + computeBackoffMs(2));
    expect(mem.getOutbox()).toHaveLength(1);
  });

  test('caps exponential backoff at 5 minutes', () => {
    expect(computeBackoffMs(1)).toBe(5_000);
    expect(computeBackoffMs(2)).toBe(10_000);
    expect(computeBackoffMs(10)).toBe(300_000);
  });
});
