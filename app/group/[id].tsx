import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { formatAgeShort } from '@/core/format';
import {
  getGroupDetail,
  leaveGroup,
  shareLocationWithGroup,
  type GroupDetail,
} from '@/features/groups/groupsService';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    getGroupDetail(id)
      .then((detail) => {
        if (!cancelled) {
          setGroup(detail);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          Alert.alert('Error', err instanceof Error ? err.message : 'Could not load group');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleShareLocation = async () => {
    if (!group) return;
    setBusy(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Allow location to share your last fix with the group.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const updated = await shareLocationWithGroup(
        group.id,
        pos.coords.latitude,
        pos.coords.longitude
      );
      setGroup(updated);
      Alert.alert('Shared', 'Your position was updated for group members.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not update location');
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!group) return;
    setBusy(true);
    try {
      await leaveGroup(group.id);
      router.back();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not leave group');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0f766e" />
      </View>
    );
  }
  if (!group) {
    return (
      <View style={styles.center}>
        <Text style={styles.meta}>Group not available.</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{group.name}</Text>
        <Text style={styles.codeLabel}>Join Code: {group.join_code}</Text>
        <View style={styles.qrBox}>
          <QRCode value={group.qr_payload} size={180} />
        </View>
        <Text style={styles.meta}>Show this QR code to teammates so they can join.</Text>
      </View>

      <Pressable
        style={styles.shareBtn}
        onPress={() => void handleShareLocation()}
        disabled={busy}
      >
        <Text style={styles.btnText}>Share My Current Position</Text>
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.heading}>Members ({group.members.length})</Text>
        {group.members.map((m) => (
          <View key={m.user_id} style={styles.memberRow}>
            <View>
              <Text style={styles.memberName}>
                {m.display_name || m.phone} ({m.role})
              </Text>
              <Text style={styles.meta}>
                {m.last_lat !== null && m.last_lon !== null && m.last_seen
                  ? `${m.last_lat.toFixed(4)}, ${m.last_lon.toFixed(4)} · ${formatAgeShort(m.last_seen)}`
                  : 'No position shared yet'}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <Pressable style={styles.leaveBtn} onPress={() => void handleLeave()} disabled={busy}>
        <Text style={styles.leaveText}>Leave Group</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { padding: 16, gap: 14, backgroundColor: '#f8fafc', flexGrow: 1 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 18, gap: 10, alignItems: 'stretch' },
  title: { fontSize: 22, fontWeight: '800', color: '#0f172a', textAlign: 'center' },
  heading: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  codeLabel: { fontSize: 16, fontWeight: '700', color: '#0f766e', textAlign: 'center', letterSpacing: 2 },
  qrBox: { alignItems: 'center', paddingVertical: 10 },
  meta: { fontSize: 13, color: '#475569', textAlign: 'left' },
  memberRow: { borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 10 },
  memberName: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
  shareBtn: { backgroundColor: '#0284c7', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  leaveBtn: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  leaveText: { color: '#b91c1c', fontWeight: '700' },
});
