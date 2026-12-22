import vectorsData from './vectors/confidence.json';
import {
  computeConfidence,
  confidenceBucket,
  decayWeight,
  type ConfidenceEvent,
} from '@/core/confidence';
import type { Category, EventType } from '@/core/types';

function toConfidenceEvent(raw: {
  id: string;
  type: string;
  category: string;
  author_id: string;
  observed_at: string;
  lat: number;
  lon: number;
  ref_id: string | null;
}): ConfidenceEvent {
  return {
    id: raw.id,
    type: raw.type as EventType,
    category: raw.category as Category,
    author_id: raw.author_id,
    observed_at: raw.observed_at,
    lat: raw.lat,
    lon: raw.lon,
    ref_id: raw.ref_id,
  };
}

describe('shared confidence test vectors', () => {
  const tol = vectorsData.tolerance;

  test.each(vectorsData.vectors)('$name', (vec) => {
    const report = toConfidenceEvent(vec.report);
    const candidates = vec.candidates.map(toConfidenceEvent);
    const result = computeConfidence(report, candidates, vec.now);

    expect(Math.abs(result.support - vec.expected.support)).toBeLessThanOrEqual(tol);
    expect(Math.abs(result.deny - vec.expected.deny)).toBeLessThanOrEqual(tol);
    expect(Math.abs(result.confidence - vec.expected.confidence)).toBeLessThanOrEqual(tol);
    expect(result.bucket).toBe(vec.expected.bucket);
    expect(result.confirm_count).toBe(vec.expected.confirm_count);
    expect(result.deny_count).toBe(vec.expected.deny_count);
    expect(Math.abs(result.newest_age_hours - vec.expected.newest_age_hours)).toBeLessThanOrEqual(
      tol
    );
  });

  test('bucket boundaries', () => {
    expect(confidenceBucket(0)).toBe('Low');
    expect(confidenceBucket(0.349)).toBe('Low');
    expect(confidenceBucket(0.35)).toBe('Medium');
    expect(confidenceBucket(0.699)).toBe('Medium');
    expect(confidenceBucket(0.7)).toBe('High');
    expect(confidenceBucket(1)).toBe('High');
  });

  test('rejects non-positive half life', () => {
    expect(() => decayWeight(1, 0)).toThrow();
  });
});
