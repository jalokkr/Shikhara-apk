import { NEARBY_PROMPT_RADIUS_METERS } from '@/core/config';
import { haversineMeters } from '@/core/geo';
import type { ShikharaEvent } from '@/core/types';

/** Returns the closest REPORT within ~100m that has not yet been confirmed/denied by this user. */
export function findNearbyReportForPrompt(
  events: ShikharaEvent[],
  lat: number,
  lon: number,
  currentUserId: string,
  radiusMeters: number = NEARBY_PROMPT_RADIUS_METERS
): ShikharaEvent | null {
  const respondedRefIds = new Set(
    events
      .filter(
        (e) =>
          (e.type === 'CONFIRM' || e.type === 'DENY') &&
          e.author_id === currentUserId &&
          e.ref_id
      )
      .map((e) => e.ref_id as string)
  );

  let closest: ShikharaEvent | null = null;
  let bestDist = Infinity;

  for (const ev of events) {
    if (ev.type !== 'REPORT') continue;
    if (ev.author_id === currentUserId) continue;
    if (respondedRefIds.has(ev.id)) continue;

    const dist = haversineMeters(lat, lon, ev.lat, ev.lon);
    if (dist <= radiusMeters && dist < bestDist) {
      bestDist = dist;
      closest = ev;
    }
  }
  return closest;
}
