import { asc, eq, lte } from 'drizzle-orm';

import { db } from '../client';
import { outbox } from '../schema';
import type { OutboxItem, OutboxKind } from '@/core/types';

export const OUTBOX_PRIORITY: Record<OutboxKind, number> = {
  sos: 0,
  checkin: 1,
  trip_pos: 2,
  report: 3,
  confirm: 3,
  deny: 3,
};

function rowToItem(row: typeof outbox.$inferSelect): OutboxItem {
  return {
    id: row.id,
    kind: row.kind as OutboxKind,
    priority: row.priority,
    payload: row.payload,
    attempts: row.attempts,
    next_retry_at: row.nextRetryAt,
    created_at: row.createdAt,
  };
}

export function enqueueOutbox(
  id: string,
  kind: OutboxKind,
  payloadObj: unknown,
  nowMs: number = Date.now()
): void {
  db.insert(outbox)
    .values({
      id,
      kind,
      priority: OUTBOX_PRIORITY[kind],
      payload: JSON.stringify(payloadObj),
      attempts: 0,
      nextRetryAt: 0,
      createdAt: nowMs,
    })
    .onConflictDoNothing()
    .run();
}

export function listDueOutbox(limit: number, nowMs: number = Date.now()): OutboxItem[] {
  const rows = db
    .select()
    .from(outbox)
    .where(lte(outbox.nextRetryAt, nowMs))
    .orderBy(asc(outbox.priority), asc(outbox.createdAt))
    .limit(limit)
    .all();
  return rows.map(rowToItem);
}

export function countOutbox(): number {
  return db.select({ id: outbox.id }).from(outbox).all().length;
}

export function removeOutboxIds(ids: string[]): void {
  for (const id of ids) {
    db.delete(outbox).where(eq(outbox.id, id)).run();
  }
}

export function scheduleOutboxRetry(
  ids: string[],
  attempts: number,
  nextRetryAt: number
): void {
  for (const id of ids) {
    db.update(outbox)
      .set({ attempts, nextRetryAt })
      .where(eq(outbox.id, id))
      .run();
  }
}
