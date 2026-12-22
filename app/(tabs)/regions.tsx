import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatBytes } from '@/core/format';
import type { RegionSummary } from '@/core/types';
import { downloadOfflinePackWithManager } from '@/features/map/tileSource';
import {
  downloadRegionFileResumable,
  fetchRegionManifest,
  fetchRegions,
  getDownloadedRegions,
  markRegionDownloaded,
  type DownloadProgress,
} from '@/features/regions/regionsService';

export default function RegionsScreen() {
  const [regions, setRegions] = useState<RegionSummary[]>([]);
  const [downloaded, setDownloaded] = useState<Record<string, string>>(() =>
    getDownloadedRegions()
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);

  const loadRegions = useCallback(async () => {
    setLoading(true);
    setError(null);
    setDownloaded(getDownloadedRegions());
    try {
      const list = await fetchRegions();
      setRegions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchRegions()
      .then((list) => {
        if (!cancelled) {
          setRegions(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not reach server');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDownload = async (region: RegionSummary) => {
    setDownloadingId(region.id);
    setProgress(null);
    try {
      const manifest = await fetchRegionManifest(region.id);
      for (const file of manifest.files) {
        await downloadRegionFileResumable(region.id, file, setProgress);
      }
      markRegionDownloaded(region.id, manifest.version);
      setDownloaded(getDownloadedRegions());
      Alert.alert('Region ready', `${region.name} v${manifest.version} saved for offline use.`);
    } catch (err) {
      Alert.alert(
        'Download interrupted',
        `${err instanceof Error ? err.message : 'Network error'}. Tap Download again to resume.`
      );
    } finally {
      setDownloadingId(null);
      setProgress(null);
    }
  };

  const handleOfflineManagerCache = async (region: RegionSummary) => {
    setDownloadingId(region.id);
    try {
      await downloadOfflinePackWithManager(region.id, region.bbox, {
        minZoom: 10,
        maxZoom: 13,
      });
      Alert.alert(
        'Offline cache started',
        `MapLibre is caching ${region.name} tiles for offline use.`
      );
    } catch (err) {
      Alert.alert(
        'Offline cache failed',
        err instanceof Error ? err.message : 'Requires native MapLibre Android build'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.subtitle}>
        Download trail packs before leaving signal. Files resume if interrupted.
      </Text>

      {loading && <ActivityIndicator size="large" color="#0f766e" style={styles.spinner} />}
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void loadRegions()}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {regions.map((region) => {
        const installedVersion = downloaded[region.id];
        const isBusy = downloadingId === region.id;
        return (
          <View key={region.id} style={styles.card}>
            <Text style={styles.title}>{region.name}</Text>
            <Text style={styles.desc}>{region.description}</Text>
            <Text style={styles.meta}>
              Version {region.version} ·{' '}
              {installedVersion ? `Downloaded (v${installedVersion})` : 'Not downloaded'}
            </Text>

            {isBusy && progress && (
              <View style={styles.progressWrap}>
                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${Math.round(progress.fraction * 100)}%` },
                    ]}
                  />
                </View>
                <Text style={styles.meta}>
                  {progress.fileName}: {formatBytes(progress.bytesWritten)} /{' '}
                  {formatBytes(progress.bytesExpected)}
                </Text>
              </View>
            )}

            <Pressable
              style={[styles.dlBtn, isBusy && styles.disabled]}
              onPress={() => void handleDownload(region)}
              disabled={isBusy}
            >
              <Text style={styles.dlBtnText}>
                {isBusy
                  ? 'Downloading…'
                  : installedVersion
                    ? 'Re-download / Update'
                    : 'Download Pack'}
              </Text>
            </Pressable>

            <Pressable
              style={[styles.retryBtn, { backgroundColor: '#0284c7', alignSelf: 'stretch', alignItems: 'center' }]}
              onPress={() => void handleOfflineManagerCache(region)}
              disabled={isBusy}
            >
              <Text style={styles.retryText}>Cache Map Area (MapLibre Fallback)</Text>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, backgroundColor: '#f8fafc', flexGrow: 1 },
  subtitle: { fontSize: 14, color: '#475569' },
  spinner: { marginTop: 20 },
  errorBox: { backgroundColor: '#fee2e2', borderRadius: 12, padding: 14, gap: 8 },
  errorText: { color: '#991b1b', fontSize: 14 },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#991b1b',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: { color: '#fff', fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 8 },
  title: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  desc: { fontSize: 13, color: '#475569' },
  meta: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  progressWrap: { gap: 4, marginVertical: 4 },
  progressBarBg: { height: 8, backgroundColor: '#e2e8f0', borderRadius: 999, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#0f766e' },
  dlBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  disabled: { opacity: 0.6 },
  dlBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
