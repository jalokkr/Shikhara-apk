import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createGroup,
  joinGroup,
  listMyGroups,
  parseJoinQrPayload,
  type GroupSummary,
} from '@/features/groups/groupsService';

export default function GroupsScreen() {
  const router = useRouter();
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const refresh = async () => {
    try {
      const list = await listMyGroups();
      setGroups(list);
    } catch (err) {
      Alert.alert('Offline', err instanceof Error ? err.message : 'Could not load groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    listMyGroups()
      .then((list) => {
        if (!cancelled) {
          setGroups(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async () => {
    if (!newName.trim()) {
      Alert.alert('Missing name', 'Enter a group name.');
      return;
    }
    setBusy(true);
    try {
      const detail = await createGroup(newName);
      setNewName('');
      await refresh();
      router.push(`/group/${detail.id}`);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not create group');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinWithPayload = async (raw: string) => {
    const parsed = parseJoinQrPayload(raw);
    setBusy(true);
    try {
      const detail = await joinGroup(parsed);
      setJoinCode('');
      await refresh();
      router.push(`/group/${detail.id}`);
    } catch (err) {
      Alert.alert('Join failed', err instanceof Error ? err.message : 'Invalid code or QR');
    } finally {
      setBusy(false);
    }
  };

  const openScanner = async () => {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert('Camera denied', 'Enter the 6-character join code manually instead.');
        return;
      }
    }
    setScanned(false);
    setScannerOpen(true);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.heading}>Create Trek Group</Text>
        <TextInput
          style={styles.input}
          value={newName}
          onChangeText={setNewName}
          placeholder="e.g. Triund Weekend Crew"
        />
        <Pressable style={styles.primaryBtn} onPress={() => void handleCreate()} disabled={busy}>
          <Text style={styles.btnText}>Create Group & Get QR</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Join Group (QR or Code)</Text>
        <Pressable style={styles.scanBtn} onPress={() => void openScanner()} disabled={busy}>
          <Text style={styles.btnText}>Scan Group QR Code</Text>
        </Pressable>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.codeInput]}
            value={joinCode}
            onChangeText={setJoinCode}
            autoCapitalize="characters"
            placeholder="6-char code"
            maxLength={12}
          />
          <Pressable
            style={styles.joinBtn}
            onPress={() => {
              if (joinCode.trim()) void handleJoinWithPayload(joinCode);
            }}
            disabled={busy}
          >
            <Text style={styles.btnText}>Join</Text>
          </Pressable>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Your Groups</Text>
      {loading && <ActivityIndicator color="#0f766e" />}
      {!loading && groups.length === 0 && (
        <Text style={styles.empty}>No groups yet. Create one or scan a leader&apos;s QR code.</Text>
      )}
      {groups.map((g) => (
        <Pressable
          key={g.id}
          style={styles.card}
          onPress={() => router.push(`/group/${g.id}`)}
        >
          <View style={styles.groupRow}>
            <Text style={styles.groupName}>{g.name}</Text>
            <Text style={styles.roleBadge}>{g.role.toUpperCase()}</Text>
          </View>
          <Text style={styles.meta}>
            {g.member_count} member(s) · Code: {g.join_code}
          </Text>
        </Pressable>
      ))}

      <Modal visible={scannerOpen} animationType="slide">
        <View style={styles.scannerRoot}>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={(event) => {
              if (scanned) return;
              setScanned(true);
              setScannerOpen(false);
              void handleJoinWithPayload(event.data);
            }}
          />
          <Pressable style={styles.closeScannerBtn} onPress={() => setScannerOpen(false)}>
            <Text style={styles.btnText}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, backgroundColor: '#f8fafc', flexGrow: 1 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 10 },
  heading: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0f172a',
  },
  row: { flexDirection: 'row', gap: 8 },
  codeInput: { flex: 1 },
  primaryBtn: { backgroundColor: '#0f766e', paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
  scanBtn: { backgroundColor: '#0284c7', paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
  joinBtn: { backgroundColor: '#15803d', paddingHorizontal: 22, justifyContent: 'center', borderRadius: 10 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  groupRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  groupName: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  roleBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0f766e',
    backgroundColor: '#ccfbf1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  meta: { fontSize: 13, color: '#475569' },
  empty: { color: '#64748b', fontSize: 14 },
  scannerRoot: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  closeScannerBtn: {
    position: 'absolute',
    bottom: 36,
    alignSelf: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 999,
  },
});
