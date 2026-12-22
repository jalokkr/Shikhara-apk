import { apiRequest } from '@/core/api';
import type { EmergencyContact, LocalTrip } from '@/core/types';
import { newId } from '@/core/uuid';
import { enqueueOutbox } from '@/db/repos/outboxRepo';
import {
  listLocalTrips,
  listUnuploadedTrackPoints,
  markTrackPointsUploaded,
  upsertLocalTrip,
} from '@/db/repos/tripsRepo';
import { useAuthStore } from '@/features/auth/authStore';
import { useSyncStore } from '@/features/sync/syncService';
import { startTripBackgroundTracking, stopTripBackgroundTracking } from './trackingTask';

interface ServerTripResponse {
  id: string;
  owner_id: string;
  mode: 'solo' | 'group';
  route_name: string;
  start_at: string | null;
  expected_return: string;
  grace_minutes: number;
  status: LocalTrip['status'];
  share_token: string;
  family_link: string;
  contacts: EmergencyContact[];
  last_lat: number | null;
  last_lon: number | null;
  last_seen: string | null;
}

function toLocalTrip(res: ServerTripResponse): LocalTrip {
  return {
    id: res.id,
    route_name: res.route_name,
    expected_return: res.expected_return,
    grace_minutes: res.grace_minutes,
    status: res.status,
    share_token: res.share_token,
    family_link: res.family_link,
    contacts: res.contacts,
    last_lat: res.last_lat,
    last_lon: res.last_lon,
    last_seen: res.last_seen,
    started_at: res.start_at,
  };
}

export function getSavedTrips(): LocalTrip[] {
  return listLocalTrips();
}

export async function createSoloTrip(input: {
  mode?: 'solo' | 'group';
  routeName: string;
  expectedReturnIso: string;
  graceMinutes: number;
  contact: EmergencyContact;
}): Promise<LocalTrip> {
  const token = useAuthStore.getState().token;
  const res = await apiRequest<ServerTripResponse>('/v1/trips', {
    method: 'POST',
    token,
    body: {
      mode: input.mode ?? 'solo',
      route_name: input.routeName,
      expected_return: input.expectedReturnIso,
      grace_minutes: input.graceMinutes,
      contacts: [input.contact],
      allow_rescue_card: true,
    },
  });
  const local = toLocalTrip(res);
  upsertLocalTrip(local);
  return local;
}

export async function startTrip(tripId: string): Promise<LocalTrip> {
  const token = useAuthStore.getState().token;
  const res = await apiRequest<ServerTripResponse>(`/v1/trips/${tripId}/start`, {
    method: 'POST',
    token,
  });
  const local = toLocalTrip(res);
  upsertLocalTrip(local);
  await startTripBackgroundTracking();
  return local;
}

export async function checkinTrip(trip: LocalTrip): Promise<LocalTrip> {
  const token = useAuthStore.getState().token;
  try {
    const res = await apiRequest<ServerTripResponse>(`/v1/trips/${trip.id}/checkin`, {
      method: 'POST',
      token,
    });
    const local = toLocalTrip(res);
    upsertLocalTrip(local);
    return local;
  } catch {
    // Queue high-priority check-in when offline so it ships first on reconnect.
    enqueueOutbox(newId(), 'checkin', { trip_id: trip.id });
    useSyncStore.getState().refreshStats();
    return trip;
  }
}

export async function endTrip(tripId: string): Promise<LocalTrip> {
  await stopTripBackgroundTracking();
  const token = useAuthStore.getState().token;
  const res = await apiRequest<ServerTripResponse>(`/v1/trips/${tripId}/end`, {
    method: 'POST',
    token,
  });
  const local = toLocalTrip(res);
  upsertLocalTrip(local);
  return local;
}

export async function uploadTripPositions(tripId: string): Promise<number> {
  const token = useAuthStore.getState().token;
  const points = listUnuploadedTrackPoints(tripId, 200);
  if (points.length === 0) return 0;

  await apiRequest(`/v1/trips/${tripId}/positions`, {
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
  return points.length;
}
