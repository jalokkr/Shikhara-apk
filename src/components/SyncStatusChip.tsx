import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAgeShort } from '@/core/format';

interface Props {
  outboxCount: number;
  lastSyncAt: string | null;
  isOnline: boolean;
  isSyncing: boolean;
  onPress?: () => void;
}

export function SyncStatusChip({
  outboxCount,
  lastSyncAt,
  isOnline,
  isSyncing,
  onPress,
}: Props) {
  const dotColor = isSyncing ? '#0284c7' : isOnline ? '#16a34a' : '#d97706';
  const lastLabel = lastSyncAt ? formatAgeShort(lastSyncAt) : 'never';

  return (
    <Pressable onPress={onPress} style={styles.container}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={styles.text}>
        {isSyncing ? 'Syncing…' : isOnline ? 'Online' : 'Offline'} · {outboxCount} queued ·{' '}
        {lastLabel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
});
