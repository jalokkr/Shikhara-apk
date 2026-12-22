import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { API_URL } from '@/core/config';
import { formatAgeShort } from '@/core/format';
import { useAuthStore } from '@/features/auth/authStore';
import { useSyncStore } from '@/features/sync/syncService';

export default function NetworkStatusScreen() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const isOnline = useSyncStore((s) => s.isOnline);
  const isSyncing = useSyncStore((s) => s.isSyncing);
  const outboxCount = useSyncStore((s) => s.outboxCount);
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt);
  const lastError = useSyncStore((s) => s.lastError);
  const refreshStats = useSyncStore((s) => s.refreshStats);
  const syncNow = useSyncStore((s) => s.syncNow);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Sync & Connectivity</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Connection</Text>
          <Text style={[styles.value, { color: isOnline ? '#15803d' : '#b45309' }]}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Queued Outbox Items</Text>
          <Text style={styles.value}>{outboxCount}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Last Sync</Text>
          <Text style={styles.value}>
            {lastSyncAt
              ? `${formatAgeShort(lastSyncAt)} (${new Date(lastSyncAt).toLocaleTimeString()})`
              : 'Never'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Server URL</Text>
          <Text style={styles.mono}>{API_URL}</Text>
        </View>

        {lastError && <Text style={styles.error}>Last error: {lastError}</Text>}

        <Pressable
          style={[styles.syncBtn, isSyncing && styles.disabled]}
          onPress={() => void syncNow()}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.syncBtnText}>Sync now</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Account</Text>
        <Text style={styles.meta}>Phone: {user?.phone ?? 'Not signed in'}</Text>
        <Pressable style={styles.logoutBtn} onPress={() => void logout()}>
          <Text style={styles.logoutText}>Sign out</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, backgroundColor: '#f8fafc', flexGrow: 1 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 18, gap: 10 },
  title: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 14, color: '#475569' },
  value: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  mono: { fontSize: 12, color: '#334155', maxWidth: '60%' },
  meta: { fontSize: 14, color: '#334155' },
  error: { color: '#b91c1c', fontSize: 13 },
  syncBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  disabled: { opacity: 0.6 },
  syncBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  logoutBtn: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutText: { color: '#b91c1c', fontWeight: '700' },
});
