import { gpxToGeoJson, haversineMeters } from '@/core/geo';

describe('geo helpers', () => {
  test('converts GPX track points to GeoJSON LineString', () => {
    const gpx = `<?xml version="1.0"?>
      <gpx><trk><name>Triund Trail</name><trkseg>
        <trkpt lat="32.2432" lon="76.3213"><ele>2100</ele></trkpt>
        <trkpt lat="32.2491" lon="76.3368"><ele>2450</ele></trkpt>
      </trkseg></trk></gpx>`;
    const geo = gpxToGeoJson(gpx);
    expect(geo.type).toBe('FeatureCollection');
    expect(geo.features).toHaveLength(1);
    expect(geo.features[0]?.properties.name).toBe('Triund Trail');
    expect(geo.features[0]?.geometry.coordinates).toEqual([
      [76.3213, 32.2432],
      [76.3368, 32.2491],
    ]);
  });

  test('computes reasonable haversine distance', () => {
    expect(haversineMeters(32.2432, 76.3213, 32.2432, 76.3213)).toBeCloseTo(0, 2);
    const d = haversineMeters(32.2432, 76.3213, 32.2441, 76.3213);
    expect(d).toBeGreaterThan(95);
    expect(d).toBeLessThan(105);
  });
});
