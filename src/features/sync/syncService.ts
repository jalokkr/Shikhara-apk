import { create } from 'zustand';

import { apiRequest } from '@/core/api';
import { DEFAULT_SAMPLE_REGION_ID, SYNC_BATCH_SIZE } from '@/core/config';
import {
  listEventsPendingPhotoUpload,
  markEventsUploaded,
  setEventPhotoUrl,
  upsertCloudEvents,
} from '@/db/repos/eventsRepo';
import {
  countOutbox,
  listDueOutbox,
  removeOutboxIds,
  scheduleOutboxRetry,
} from '@/db/repos/outboxRepo';
import {
  getLastSyncAt,
  getSyncCursor,
  setLastSyncAt,
  setSyncCursor,
} from '@/db/repos/settingsRepo';
import {
  getActiveTrip,
  listUnuploadedTrackPoints,
  markTrackPointsUploaded,
} from '@/db/repos/tripsRepo';
import { useAuthStore } from '@/features/auth/authStore';
import { uploadEventPhoto } from '@/features/reports/photoUpload';
import { runSyncCycle, type SyncPullResponse, type SyncPushResponse, type SyncStore, type SyncTransport } from './engine';

interface SyncUiState {
  isSyncing: boolean;
  isOnline: boolean;
  outboxCount: number;
  lastSyncAt: string | null;
  lastError: string | null;
  refreshStats: () => void;
  setOnline: (online: boolean) => void;
  syncNow: () => Promise<void>;
}

const sqliteStore: SyncStore = {
  listDueOutbox,
  removeOutboxIds,
  markEventsUploaded,
  scheduleRetry: scheduleOutboxRetry,
  getCursor: getSyncCursor,
  setCursor: setSyncCursor,
  savePulledEvents: upsertCloudEvents,
  setLastSyncAt,
};

function makeTransport(token: string): SyncTransport {
  return {
    pushEvents: (events) =>
      apiRequest<SyncPushResponse>('/v1/sync/push', {
        method: 'POST',
        token,
        body: { events },
      }),
    sendCheckin: async (tripId: string) => {
      await apiRequest(`/v1/trips/${tripId}/checkin`, {
        method: 'POST',
        token,
      });
    },
    pullEvents: (region, cursor) =>
      apiRequest<SyncPullResponse>(
        `/v1/sync/pull?region=${encodeURIComponent(region)}&cursor=${cursor}`,
        { method: 'GET', token }
      ),
  };
}

async function flushActiveTripPositions(token: string): Promise<void> {
  const active = getActiveTrip();
  if (!active) return;
  const points = listUnuploadedTrackPoints(active.id, 100);
  if (points.length === 0) return;

  await apiRequest(`/v1/trips/${active.id}/positions`, {
    method: 'POST',
    token,
    body: {
      positions: points.map((p) => ({
        recorded_at: p.recorded_at,
        lat: p.lat,
        lon: p.lon,
        alt: p.alt,
        accuracy_m: p.accuracy_m,
      })),
    },
  });
  markTrackPointsUploaded(points.map((p) => p.id));
}

async function flushPendingEventPhotos(token: string): Promise<void> {
  const pending = listEventsPendingPhotoUpload();
  for (const ev of pending) {
    if (!ev.local_photo_uri) continue;
    const uploaded = await uploadEventPhoto(ev.id, ev.local_photo_uri, token);
    setEventPhotoUrl(ev.id, uploaded.photo_url);
  }
}

export const useSyncStore = create<SyncUiState>((set, get) => ({
  isSyncing: false,
  isOnline: true,
  outboxCount: 0,
  lastSyncAt: null,
  lastError: null,

  refreshStats: () => {
    set({
      outboxCount: countOutbox(),
      lastSyncAt: getLastSyncAt(),
    });
  },

  setOnline: (online: boolean) => {
    set({ isOnline: online });
  },

  syncNow: async () => {
    if (get().isSyncing) return;
    const token = useAuthStore.getState().token;
    if (!token) {
      get().refreshStats();
      return;
    }

    set({ isSyncing: true, lastError: null });
    try {
      const result = await runSyncCycle(
        sqliteStore,
        makeTransport(token),
        DEFAULT_SAMPLE_REGION_ID,
        { batchSize: SYNC_BATCH_SIZE }
      );
      try {
        await flushActiveTripPositions(token);
      } catch (err) {
        result.errors.push(
          err instanceof Error ? err.message : 'Position upload failed'
        );
      }
      try {
        await flushPendingEventPhotos(token);
      } catch (err) {
        result.errors.push(
          err instanceof Error ? err.message : 'Photo upload failed'
        );
      }
      set({
        outboxCount: countOutbox(),
        lastSyncAt: getLastSyncAt(),
        lastError: result.errors.length > 0 ? result.errors.join('; ') : null,
      });
    } catch (err) {
      set({
        lastError: err instanceof Error ? err.message : 'Sync failed',
        outboxCount: countOutbox(),
      });
    } finally {
      set({ isSyncing: false });
    }
  },
}));
