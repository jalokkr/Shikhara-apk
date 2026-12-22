import { OfflineManager, type OfflinePack } from '@maplibre/maplibre-react-native';

/**
 * Abstraction over map tile providers so online OSM dev tiles can be swapped
 * cleanly for offline MBTiles/PMTiles packs or MapLibre OfflineManager packs.
 */
export type TileSourceMode = 'online_osm_dev' | 'offline_pack' | 'offline_manager';

export interface TileSourceConfig {
  mode: TileSourceMode;
  label: string;
  attribution: string;
  /** MapLibre Style JSON object. */
  styleJson: Record<string, unknown>;
}

export const OSM_DEV_STYLE_URL = 'https://demotiles.maplibre.org/style.json';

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

/**
 * Fallback offline downloader using MapLibre's native OfflineManager.
 * Use this if native pmtiles:// / mbtiles:// archive loading is unavailable
 * on a given Android device build.
 */
export async function downloadOfflinePackWithManager(
  regionId: string,
  bounds: [number, number, number, number],
  options: {
    mapStyle?: string;
    minZoom?: number;
    maxZoom?: number;
    onProgress?: (percentage: number) => void;
    onError?: (message: string) => void;
  } = {}
): Promise<OfflinePack> {
  const mapStyle = options.mapStyle ?? OSM_DEV_STYLE_URL;
  return OfflineManager.createPack(
    {
      mapStyle,
      bounds,
      minZoom: options.minZoom ?? 10,
      maxZoom: options.maxZoom ?? 14,
      metadata: { regionId },
    },
    (_pack, status) => {
      if (typeof status.percentage === 'number') {
        options.onProgress?.(status.percentage);
      }
    },
    (_pack, err) => {
      options.onError?.(err.message);
    }
  );
}

export async function listMapLibreOfflinePacks(): Promise<OfflinePack[]> {
  try {
    return await OfflineManager.getPacks();
  } catch {
    return [];
  }
}
