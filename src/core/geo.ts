const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const dPhi = toRadians(lat2 - lat1);
  const dLambda = toRadians(lon2 - lon1);
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

export interface GeoJsonLineFeatureCollection {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: { name: string };
    geometry: {
      type: 'LineString';
      coordinates: [number, number][];
    };
  }[];
}

/**
 * Lightweight GPX -> GeoJSON LineString converter using regex parsing so it works
 * identically in React Native and Jest without a DOMParser dependency.
 */
export function gpxToGeoJson(gpxXml: string): GeoJsonLineFeatureCollection {
  const nameMatch = gpxXml.match(/<name>([\s\S]*?)<\/name>/i);
  const name = nameMatch?.[1]?.trim() || 'Trail Route';

  const coords: [number, number][] = [];
  const trkptRegex = /<trkpt[^>]*lat=["']([^"']+)["'][^>]*lon=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null = trkptRegex.exec(gpxXml);
  while (match !== null) {
    const lat = Number(match[1]);
    const lon = Number(match[2]);
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      coords.push([lon, lat]);
    }
    match = trkptRegex.exec(gpxXml);
  }

  // Handle reversed attribute order (lon before lat).
  if (coords.length === 0) {
    const revRegex = /<trkpt[^>]*lon=["']([^"']+)["'][^>]*lat=["']([^"']+)["']/gi;
    let revMatch: RegExpExecArray | null = revRegex.exec(gpxXml);
    while (revMatch !== null) {
      const lon = Number(revMatch[1]);
      const lat = Number(revMatch[2]);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        coords.push([lon, lat]);
      }
      revMatch = revRegex.exec(gpxXml);
    }
  }

  return {
    type: 'FeatureCollection',
    features:
      coords.length >= 2
        ? [
            {
              type: 'Feature',
              properties: { name },
              geometry: { type: 'LineString', coordinates: coords },
            },
          ]
        : [],
  };
}
