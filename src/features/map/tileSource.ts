/**
 * Abstraction over map tile providers so online OSM dev tiles can be swapped
 * cleanly for offline MBTiles/PMTiles packs without rewriting the map screen.
 */
export type TileSourceMode = 'online_osm_dev' | 'offline_pack';

export interface TileSourceConfig {
  mode: TileSourceMode;
  label: string;
  attribution: string;
  /** MapLibre Style JSON string or URL. */
  styleJson: Record<string, unknown>;
}

/**
 * Dev-only OpenStreetMap raster style. Respect OSM tile usage policy:
 * do not bulk-scrape or ship this as the production basemap.
 */
export function createOsmDevTileSource(): TileSourceConfig {
  return {
    mode: 'online_osm_dev',
    label: 'Online OSM (Dev Only)',
    attribution: '© OpenStreetMap contributors',
    styleJson: {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors',
          maxzoom: 18,
        },
      },
      layers: [
        {
          id: 'osm-raster',
          type: 'raster',
          source: 'osm',
          minzoom: 0,
          maxzoom: 19,
        },
      ],
    },
  };
}

/**
 * Offline pack TileSource adapter.
 * Targets a downloaded PMTiles/MBTiles archive placed in app storage by the Regions screen.
 * Fallback if native MBTiles/PMTiles URL scheme is unavailable on a given Android build:
 * use MapLibre's OfflineManager.createPack() while online before the trek.
 */
export function createOfflinePackTileSource(localFileUri: string): TileSourceConfig {
  const isPmtiles = localFileUri.toLowerCase().endsWith('.pmtiles');
  const sourceUrl = isPmtiles
    ? `pmtiles://${localFileUri}`
    : `mbtiles://${localFileUri}`;

  return {
    mode: 'offline_pack',
    label: isPmtiles ? 'Offline PMTiles Pack' : 'Offline MBTiles Pack',
    attribution: 'Offline trail pack · © OpenStreetMap contributors',
    styleJson: {
      version: 8,
      sources: {
        offline: {
          type: 'raster',
          url: sourceUrl,
          tileSize: 256,
        },
      },
      layers: [
        {
          id: 'offline-raster',
          type: 'raster',
          source: 'offline',
          minzoom: 0,
          maxzoom: 18,
        },
      ],
    },
  };
}
