import { create } from 'zustand';

import { insertLocalEvent, listLocalEvents } from '@/db/repos/eventsRepo';
import { enqueueOutbox } from '@/db/repos/outboxRepo';
import { getOrCreateDeviceId } from '@/db/repos/settingsRepo';
import { useAuthStore } from '@/features/auth/authStore';
import { useSyncStore } from '@/features/sync/syncService';
import { newId } from '@/core/uuid';
import type { Category, EventType, ShikharaEvent } from '@/core/types';

interface CreateReportInput {
  category: Category;
  choice: string;
  lat: number;
  lon: number;
  alt?: number | null;
  localPhotoUri?: string | null;
}

interface CreateReactionInput {
  refEvent: ShikharaEvent;
  type: Extract<EventType, 'CONFIRM' | 'DENY'>;
  lat: number;
  lon: number;
  alt?: number | null;
}

interface ReportsState {
  events: ShikharaEvent[];
  refresh: () => void;
  saveReport: (input: CreateReportInput) => ShikharaEvent;
  saveReaction: (input: CreateReactionInput) => ShikharaEvent;
}

function enqueueEvent(ev: ShikharaEvent): void {
  const kind =
    ev.type === 'REPORT' ? 'report' : ev.type === 'CONFIRM' ? 'confirm' : 'deny';
  insertLocalEvent(ev);
  enqueueOutbox(ev.id, kind, {
    id: ev.id,
    type: ev.type,
    category: ev.category,
    device_id: ev.device_id,
    observed_at: ev.observed_at,
    lat: ev.lat,
    lon: ev.lon,
    alt: ev.alt,
    ref_id: ev.ref_id,
    payload: ev.payload,
  });
}

export const useReportsStore = create<ReportsState>((set) => ({
  events: [],

  refresh: () => {
    set({ events: listLocalEvents() });
  },

  saveReport: (input) => {
    const userId = useAuthStore.getState().user?.id ?? 'local-user';
    const deviceId = getOrCreateDeviceId();
    const ev: ShikharaEvent = {
      id: newId(),
      type: 'REPORT',
      category: input.category,
      author_id: userId,
      device_id: deviceId,
      observed_at: new Date().toISOString(),
      lat: input.lat,
      lon: input.lon,
      alt: input.alt ?? null,
      ref_id: null,
      payload: { choice: input.choice },
      local_photo_uri: input.localPhotoUri ?? null,
      origin: 'local',
      uploaded: false,
    };
    enqueueEvent(ev);
    set({ events: listLocalEvents() });
    useSyncStore.getState().refreshStats();
    return ev;
  },

  saveReaction: (input) => {
    const userId = useAuthStore.getState().user?.id ?? 'local-user';
    const deviceId = getOrCreateDeviceId();
    const ev: ShikharaEvent = {
      id: newId(),
      type: input.type,
      category: input.refEvent.category,
      author_id: userId,
      device_id: deviceId,
      observed_at: new Date().toISOString(),
      lat: input.lat,
      lon: input.lon,
      alt: input.alt ?? null,
      ref_id: input.refEvent.id,
      payload: {},
      local_photo_uri: null,
      origin: 'local',
      uploaded: false,
    };
    enqueueEvent(ev);
    set({ events: listLocalEvents() });
    useSyncStore.getState().refreshStats();
    return ev;
  },
}));
