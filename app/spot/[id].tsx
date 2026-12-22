import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ConfidenceChip } from '@/components/ConfidenceChip';
import { computeConfidence } from '@/core/confidence';
import { formatAgeShort } from '@/core/format';
import { getCategoryMeta } from '@/features/reports/categories';
import { useReportsStore } from '@/features/reports/reportStore';

export default function SpotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const events = useReportsStore((s) => s.events);
  const saveReaction = useReportsStore((s) => s.saveReaction);

  const report = events.find((e) => e.id === id);
  if (!report) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Report not found locally.</Text>
      </View>
    );
  }

  const meta = getCategoryMeta(report.category);
  const score = computeConfidence(report, events, new Date().toISOString());
  const choice = String(report.payload?.choice ?? 'reported');

  const handleRespond = (type: 'CONFIRM' | 'DENY') => {
    saveReaction({
      refEvent: report,
      type,
      lat: report.lat,
      lon: report.lon,
      alt: report.alt,
    });
    Alert.alert(
      'Saved on this phone',
      type === 'CONFIRM' ? 'Confirmation queued.' : 'Denial queued.'
    );
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>
          {meta.icon} {meta.label}
        </Text>
        <Text style={styles.status}>Condition: {choice.replace(/_/g, ' ')}</Text>

        <View style={styles.row}>
          <ConfidenceChip bucket={score.bucket} score={score.confidence} />
          <Text style={styles.age}>Updated {formatAgeShort(report.observed_at)}</Text>
        </View>

        <Text style={styles.metaText}>
          Confirmations: {score.confirm_count} · Denials: {score.deny_count}
        </Text>
        <Text style={styles.metaText}>
          Coords: {report.lat.toFixed(5)}, {report.lon.toFixed(5)}
        </Text>
        <Text style={styles.metaText}>
          Sync: {report.uploaded ? 'Uploaded' : 'Waiting to upload (local)'}
        </Text>

        {(report.local_photo_uri || typeof report.payload?.photo_url === 'string') && (
          <Image
            source={{
              uri:
                report.local_photo_uri ??
                (report.payload.photo_url as string),
            }}
            style={styles.photo}
          />
        )}
      </View>

      <View style={styles.promptCard}>
        <Text style={styles.promptTitle}>Still true?</Text>
        <Text style={styles.promptSub}>
          Your answer updates confidence locally right away and syncs when online.
        </Text>
        <View style={styles.btnRow}>
          <Pressable
            style={[styles.btn, styles.yesBtn]}
            onPress={() => handleRespond('CONFIRM')}
          >
            <Text style={styles.btnText}>Yes (Confirm)</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.noBtn]}
            onPress={() => handleRespond('DENY')}
          >
            <Text style={styles.btnText}>No (Deny)</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16, backgroundColor: '#f8fafc', flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#475569' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 18, gap: 8 },
  title: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
  status: { fontSize: 16, fontWeight: '600', color: '#1e293b', textTransform: 'capitalize' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  age: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  metaText: { fontSize: 13, color: '#475569' },
  photo: { width: '100%', height: 200, borderRadius: 10, marginTop: 8 },
  promptCard: { backgroundColor: '#fff', borderRadius: 14, padding: 18, gap: 10 },
  promptTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  promptSub: { fontSize: 13, color: '#475569' },
  btnRow: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  yesBtn: { backgroundColor: '#15803d' },
  noBtn: { backgroundColor: '#b91c1c' },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
