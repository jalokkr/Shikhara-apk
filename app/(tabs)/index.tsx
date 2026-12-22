import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';

import { PermissionPrimerModal } from '@/components/PermissionPrimerModal';
import { SyncStatusChip } from '@/components/SyncStatusChip';
import { gpxToGeoJson, type GeoJsonLineFeatureCollection } from '@/core/geo';
import { useAuthStore } from '@/features/auth/authStore';
import { ShikharaMap } from '@/features/map/ShikharaMap';
import { createOsmDevTileSource } from '@/features/map/tileSource';
import { findNearbyReportForPrompt } from '@/features/reports/nearby';
import { getCategoryMeta } from '@/features/reports/categories';
import { useReportsStore } from '@/features/reports/reportStore';
import { useSyncStore } from '@/features/sync/syncService';

const FALLBACK_GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1">
  <trk><name>Triund Sample Trail</name><trkseg>
    <trkpt lat="32.2432" lon="76.3213"/>
    <trkpt lat="32.2491" lon="76.3368"/>
    <trkpt lat="32.2564" lon="76.3489"/>
  </trkseg></trk>
</gpx>`;

export default function MapHomeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const events = useReportsStore((s) => s.events);
  const refreshReports = useReportsStore((s) => s.refresh);
  const outboxCount = useSyncStore((s) => s.outboxCount);
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt);
  const isOnline = useSyncStore((s) => s.isOnline);
  const isSyncing = useSyncStore((s) => s.isSyncing);

  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [showPrimer, setShowPrimer] = useState(false);
  const promptedIdsRef = useRef<Set<string>>(new Set());
  const [nearbyPromptId, setNearbyPromptId] = useState<string | null>(null);

  const tileSource = useMemo(() => createOsmDevTileSource(), []);
  const routeGeoJson: GeoJsonLineFeatureCollection = useMemo(
    () => gpxToGeoJson(FALLBACK_GPX),
    []
  );

  useEffect(() => {
    refreshReports();
    void (async () => {
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted) {
        setShowPrimer(true);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
    })();
  }, [refreshReports]);

  // Auto-prompt when within ~100 m of an existing report from another trekker.
  useEffect(() => {
    if (!userLocation || !user) return;
    const candidate = findNearbyReportForPrompt(
      events,
      userLocation.latitude,
      userLocation.longitude,
      user.id
    );
    if (candidate && !promptedIdsRef.current.has(candidate.id)) {
      promptedIdsRef.current.add(candidate.id);
      setNearbyPromptId(candidate.id);
    }
  }, [events, userLocation, user]);

  const handleGrantPermissions = async () => {
    setShowPrimer(false);
    const fg = await Location.requestForegroundPermissionsAsync();
    if (fg.granted) {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      await Location.requestBackgroundPermissionsAsync();
    }
  };

  const nearbyEvent = nearbyPromptId
    ? events.find((e) => e.id === nearbyPromptId) ?? null
    : null;

  return (
    <View style={styles.root}>
      <ShikharaMap
        tileSource={tileSource}
        routeGeoJson={routeGeoJson}
        events={events}
        userLocation={userLocation}
        onSelectSpot={(id) => router.push(`/spot/${id}`)}
      />

      <SafeAreaView style={styles.topOverlay} pointerEvents="box-none">
        <SyncStatusChip
          outboxCount={outboxCount}
          lastSyncAt={lastSyncAt}
          isOnline={isOnline}
          isSyncing={isSyncing}
          onPress={() => router.push('/(tabs)/network')}
        />
        <View style={styles.sourceBadge}>
          <Text style={styles.sourceBadgeText}>{tileSource.label}</Text>
        </View>
      </SafeAreaView>

      {nearbyEvent && (
        <View style={styles.nearbyBanner}>
          <Text style={styles.nearbyTitle}>
            Nearby: {getCategoryMeta(nearbyEvent.category).icon}{' '}
            {getCategoryMeta(nearbyEvent.category).label}
          </Text>
          <View style={styles.nearbyRow}>
            <Pressable
              style={styles.nearbyBtn}
              onPress={() => {
                const id = nearbyEvent.id;
                setNearbyPromptId(null);
                router.push(`/spot/${id}`);
              }}
            >
              <Text style={styles.nearbyBtnText}>Still true? Review</Text>
            </Pressable>
            <Pressable onPress={() => setNearbyPromptId(null)}>
              <Text style={styles.dismissText}>Dismiss</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.bottomBar} pointerEvents="box-none">
        <Pressable
          style={styles.reportButton}
          onPress={() =>
            router.push({
              pathname: '/report/new',
              params: userLocation
                ? {
                    lat: String(userLocation.latitude),
                    lon: String(userLocation.longitude),
                  }
                : undefined,
            })
          }
        >
          <Text style={styles.reportButtonText}>+ REPORT</Text>
        </Pressable>
      </View>

      <PermissionPrimerModal
        visible={showPrimer}
        onCancel={() => setShowPrimer(false)}
        onContinue={() => void handleGrantPermissions()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topOverlay: {
    position: 'absolute',
    top: 16,
    left: 12,
    right: 12,
    alignItems: 'center',
    gap: 6,
  },
  sourceBadge: {
    backgroundColor: 'rgba(15,23,42,0.72)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  sourceBadgeText: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '600',
  },
  nearbyBanner: {
    position: 'absolute',
    bottom: 104,
    left: 16,
    right: 16,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  nearbyTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  nearbyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nearbyBtn: {
    backgroundColor: '#0f766e',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  nearbyBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  dismissText: {
    color: '#cbd5e1',
    fontWeight: '600',
    paddingHorizontal: 8,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  reportButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 34,
    paddingVertical: 16,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  reportButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
