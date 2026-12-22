import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  UserLocation,
} from '@maplibre/maplibre-react-native';

import { ConfidenceChip } from '@/components/ConfidenceChip';
import { SAMPLE_CENTER } from '@/core/config';
import { computeConfidence } from '@/core/confidence';
import { formatAgeShort } from '@/core/format';
import type { GeoJsonLineFeatureCollection } from '@/core/geo';
import type { ShikharaEvent } from '@/core/types';
import type { TileSourceConfig } from '@/features/map/tileSource';
import { getCategoryMeta } from '@/features/reports/categories';

interface Props {
  tileSource: TileSourceConfig;
  routeGeoJson: GeoJsonLineFeatureCollection | null;
  events: ShikharaEvent[];
  userLocation: { latitude: number; longitude: number } | null;
  onSelectSpot: (eventId: string) => void;
}

export function ShikharaMap({
  tileSource,
  routeGeoJson,
  events,
  userLocation,
  onSelectSpot,
}: Props) {
  const nowIso = new Date().toISOString();
  const reports = events.filter((e) => e.type === 'REPORT');
  const center = userLocation ?? SAMPLE_CENTER;

  return (
    <Map
      style={styles.map}
      mapStyle={JSON.stringify(tileSource.styleJson)}
    >
      <Camera
        zoom={13}
        center={[center.longitude, center.latitude]}
        easing="fly"
        duration={500}
      />

      <UserLocation />

      {routeGeoJson && routeGeoJson.features.length > 0 && (
        <GeoJSONSource id="trail-route" data={routeGeoJson}>
          <Layer
            id="trail-route-line"
            type="line"
            layout={{
              'line-cap': 'round',
              'line-join': 'round',
            }}
            paint={{
              'line-color': '#0f766e',
              'line-width': 4,
            }}
          />
        </GeoJSONSource>
      )}

      {reports.map((report) => {
        const meta = getCategoryMeta(report.category);
        const score = computeConfidence(report, events, nowIso);
        return (
          <Marker
            key={report.id}
            id={report.id}
            lngLat={[report.lon, report.lat]}
            onPress={() => onSelectSpot(report.id)}
          >
            <Pressable style={styles.pinCard} onPress={() => onSelectSpot(report.id)}>
              <View style={styles.pinRow}>
                <Text style={styles.pinIcon}>{meta.icon}</Text>
                <Text style={styles.pinAge}>{formatAgeShort(report.observed_at)}</Text>
              </View>
              <ConfidenceChip bucket={score.bucket} />
            </Pressable>
          </Marker>
        );
      })}
    </Map>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  pinCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 2,
  },
  pinIcon: {
    fontSize: 13,
  },
  pinAge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
  },
});
