import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ConfidenceBucket } from '@/core/types';

interface Props {
  bucket: ConfidenceBucket;
  score?: number;
}

const COLORS: Record<ConfidenceBucket, { bg: string; fg: string }> = {
  High: { bg: '#dcfce7', fg: '#166534' },
  Medium: { bg: '#fef3c7', fg: '#92400e' },
  Low: { bg: '#fee2e2', fg: '#991b1b' },
};

export function ConfidenceChip({ bucket, score }: Props) {
  const palette = COLORS[bucket];
  const pct = score !== undefined ? ` ${Math.round(score * 100)}%` : '';
  return (
    <View style={[styles.chip, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.fg }]}>
        {bucket}
        {pct}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});
