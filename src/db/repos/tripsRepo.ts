import { and, desc, eq } from 'drizzle-orm';

import { db } from '../client';
import { trackPoints, trips } from '../schema';
import type { EmergencyContact, LocalTrip, TripStatus } from '@/core/types';

function rowToTrip(row: typeof trips.$inferSelect): LocalTrip {
  let parsedContacts: EmergencyContact[] = [];
  try {
    parsedContacts = JSON.parse(row.contacts) as EmergencyContact[];
  } catch {
    parsedContacts = [];
  }
  return {
    id: row.id,
    route_name: row.routeName,
    expected_return: row.expectedReturn,
    grace_minutes: row.graceMinutes,
    status: row.status as TripStatus,
    share_token: row.shareToken,
    family_link: row.familyLink,
    contacts: parsedContacts,
    last_lat: row.lastLat,
    last_lon: row.lastLon,
    last_seen: row.lastSeen,
    started_at: row.startedAt,
  };
}

export function upsertLocalTrip(trip: LocalTrip): void {
  db.insert(trips)
    .values({
      id: trip.id,
      routeName: trip.route_name,
      expectedReturn: trip.expected_return,
      graceMinutes: trip.grace_minutes,
      status: trip.status,
      shareToken: trip.share_token,
      familyLink: trip.family_link,
      contacts: JSON.stringify(trip.contacts),
      lastLat: trip.last_lat,
      lastLon: trip.last_lon,
      lastSeen: trip.last_seen,
      startedAt: trip.started_at,
    })
    .onConflictDoUpdate({
      target: trips.id,
      set: {
        status: trip.status,
        lastLat: trip.last_lat,
        lastLon: trip.last_lon,
        lastSeen: trip.last_seen,
        startedAt: trip.started_at,
        familyLink: trip.family_link,
      },
    })
    .run();
}

export function listLocalTrips(): LocalTrip[] {
  return db.select().from(trips).orderBy(desc(trips.expectedReturn)).all().map(rowToTrip);
}

export function getActiveTrip(): LocalTrip | null {
  const row = db.select().from(trips).where(eq(trips.status, 'active')).get();
  return row ? rowToTrip(row) : null;
}

export interface TrackPointRecord {
  id: string;
  trip_id: string;
  recorded_at: string;
  lat: number;
  lon: number;
  alt: number | null;
  accuracy_m: number | null;
}

export function insertTrackPoint(pt: TrackPointRecord): void {
  db.insert(trackPoints)
    .values({
      id: pt.id,
      tripId: pt.trip_id,
      recordedAt: pt.recorded_at,
      lat: pt.lat,
      lon: pt.lon,
      alt: pt.alt,
      accuracyM: pt.accuracy_m,
      uploaded: 0,
    })
    .onConflictDoNothing()
    .run();
}

export function listUnuploadedTrackPoints(tripId: string, limit = 100): TrackPointRecord[] {
  return db
    .select()
    .from(trackPoints)
    .where(and(eq(trackPoints.tripId, tripId), eq(trackPoints.uploaded, 0)))
    .limit(limit)
    .all()
    .map((r) => ({
      id: r.id,
      trip_id: r.tripId,
      recorded_at: r.recordedAt,
      lat: r.lat,
      lon: r.lon,
      alt: r.alt,
      accuracy_m: r.accuracyM,
    }));
}

export function markTrackPointsUploaded(ids: string[]): void {
  for (const id of ids) {
    db.update(trackPoints).set({ uploaded: 1 }).where(eq(trackPoints.id, id)).run();
  }
}
