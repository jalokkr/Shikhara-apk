import { MATCH_RADIUS_METERS } from './config';
import { haversineMeters } from './geo';
import type { Category, ConfidenceBucket, EventType } from './types';

export const HALF_LIVES_HOURS: Record<Category, number> = {
  RIVER_LEVEL: 4,
  SHELTER_CAMP: 6,
  SNOW_ICE: 18,
  WATER_SOURCE: 72,
  LANDSLIDE_BLOCKED: 168,
  BRIDGE: 720,
};

const DENY_PENALTY_WEIGHT = 0.6;

export interface ConfidenceEvent {
  id: string;
  type: EventType;
  category: Category;
  author_id: string;
  observed_at: string;
  lat: number;
  lon: number;
  ref_id?: string | null;
}

export interface ConfidenceResult {
  support: number;
  deny: number;
  confidence: number;
  bucket: ConfidenceBucket;
  confirm_count: number;
  deny_count: number;
  newest_age_hours: number;
}

export function decayWeight(ageHours: number, halfLifeHours: number): number {
  if (halfLifeHours <= 0) {
    throw new Error('halfLifeHours must be positive');
  }
  const clampedAge = Math.max(0, ageHours);
  return 0.5 ** (clampedAge / halfLifeHours);
}

export function confidenceBucket(confidence: number): ConfidenceBucket {
  if (confidence < 0.35) return 'Low';
  if (confidence < 0.7) return 'Medium';
  return 'High';
}

export function eventsMatchReport(
  report: ConfidenceEvent,
  candidate: ConfidenceEvent
): boolean {
  if (candidate.type !== 'CONFIRM' && candidate.type !== 'DENY') return false;
  if (candidate.category !== report.category) return false;
  if (candidate.author_id === report.author_id) return false;
  return (
    haversineMeters(report.lat, report.lon, candidate.lat, candidate.lon) <=
    MATCH_RADIUS_METERS
  );
}

export function computeConfidence(
  report: ConfidenceEvent,
  candidates: ConfidenceEvent[],
  nowIso: string
): ConfidenceResult {
  const halfLife = HALF_LIVES_HOURS[report.category];
  if (!halfLife) {
    throw new Error(`Unknown category: ${report.category}`);
  }
  const nowMs = Date.parse(nowIso);
  const reportAgeH = Math.max(0, (nowMs - Date.parse(report.observed_at)) / 3_600_000);

  let supportProduct = 1 - decayWeight(reportAgeH, halfLife);
  let denyProduct = 1;
  let confirmCount = 0;
  let denyCount = 0;
  let newestAgeH = reportAgeH;

  for (const ev of candidates) {
    if (ev.id === report.id) continue;
    if (!eventsMatchReport(report, ev)) continue;
    const ageH = Math.max(0, (nowMs - Date.parse(ev.observed_at)) / 3_600_000);
    const w = decayWeight(ageH, halfLife);
    if (ev.type === 'CONFIRM') {
      supportProduct *= 1 - w;
      confirmCount += 1;
      newestAgeH = Math.min(newestAgeH, ageH);
    } else if (ev.type === 'DENY') {
      denyProduct *= 1 - w;
      denyCount += 1;
      newestAgeH = Math.min(newestAgeH, ageH);
    }
  }

  const support = 1 - supportProduct;
  const deny = 1 - denyProduct;
  const confidence = Math.max(0, support - DENY_PENALTY_WEIGHT * deny);

  return {
    support,
    deny,
    confidence,
    bucket: confidenceBucket(confidence),
    confirm_count: confirmCount,
    deny_count: denyCount,
    newest_age_hours: newestAgeH,
  };
}
