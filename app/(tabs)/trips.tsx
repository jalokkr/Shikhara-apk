import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { LocalTrip } from '@/core/types';
import {
  checkinTrip,
  createSoloTrip,
  endTrip,
  getSavedTrips,
  startTrip,
  uploadTripPositions,
} from '@/features/trips/tripsService';

export default function TripsScreen() {
  const [trips, setTrips] = useState<LocalTrip[]>(() => getSavedTrips());
  const [mode, setMode] = useState<'solo' | 'group'>('solo');
  const [routeName, setRouteName] = useState('Triund Sample Trail');
  const [hoursAhead, setHoursAhead] = useState('4');
  const [graceMinutes, setGraceMinutes] = useState('1');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const reload = () => setTrips(getSavedTrips());

  const handleCreate = async () => {
    if (!routeName.trim() || !contactName.trim() || !contactPhone.trim()) {
      Alert.alert('Missing fields', 'Enter route name, contact name, and contact phone.');
      return;
    }
    const hrs = Number(hoursAhead);
    const grace = Number(graceMinutes);
    if (!Number.isFinite(hrs) || hrs <= 0) {
      Alert.alert('Invalid duration', 'Expected return hours must be a positive number.');
      return;
    }
    setBusy(true);
    try {
      const expectedIso = new Date(Date.now() + hrs * 3_600_000).toISOString();
      await createSoloTrip({
        mode,
        routeName: routeName.trim(),
        expectedReturnIso: expectedIso,
        graceMinutes: Number.isFinite(grace) && grace >= 0 ? Math.floor(grace) : 60,
        contact: { name: contactName.trim(), phone: contactPhone.trim() },
      });
      reload();
      Alert.alert('Trip planned', 'Tap Start when you hit the trail.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not create trip');
    } finally {
      setBusy(false);
    }
  };

  const handleStart = async (trip: LocalTrip) => {
    setBusy(true);
    try {
      await startTrip(trip.id);
      reload();
      Alert.alert('Trip active', 'Background GPS tracking started.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not start trip');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckin = async (trip: LocalTrip) => {
    setBusy(true);
    try {
      await checkinTrip(trip);
      reload();
      Alert.alert('Checked in', 'Check-in sent (or queued offline with high priority).');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadPoints = async (trip: LocalTrip) => {
    setBusy(true);
    try {
      const count = await uploadTripPositions(trip.id);
      Alert.alert('Positions uploaded', `Sent ${count} recorded GPS point(s).`);
    } catch (err) {
      Alert.alert('Upload deferred', err instanceof Error ? err.message : 'Offline');
    } finally {
      setBusy(false);
    }
  };

  const handleEnd = async (trip: LocalTrip) => {
    setBusy(true);
    try {
      await endTrip(trip.id);
      reload();
      Alert.alert('Trip ended', 'Tracking stopped and server updated.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not end trip');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.heading}>Plan Trip</Text>

        <View style={styles.row}>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: mode === 'solo' ? '#0f766e' : '#94a3b8' }]}
            onPress={() => setMode('solo')}
          >
            <Text style={styles.btnText}>Solo</Text>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: mode === 'group' ? '#0f766e' : '#94a3b8' }]}
            onPress={() => setMode('group')}
          >
            <Text style={styles.btnText}>Group</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Route Name</Text>
        <TextInput style={styles.input} value={routeName} onChangeText={setRouteName} />

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Return in (hours)</Text>
            <TextInput
              style={styles.input}
              value={hoursAhead}
              onChangeText={setHoursAhead}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>Grace (minutes)</Text>
            <TextInput
              style={styles.input}
              value={graceMinutes}
              onChangeText={setGraceMinutes}
              keyboardType="number-pad"
            />
          </View>
        </View>

        <Text style={styles.label}>Emergency Contact Name</Text>
        <TextInput
          style={styles.input}
          value={contactName}
          onChangeText={setContactName}
          placeholder="e.g. Asha"
        />

        <Text style={styles.label}>Emergency Contact Phone</Text>
        <TextInput
          style={styles.input}
          value={contactPhone}
          onChangeText={setContactPhone}
          keyboardType="phone-pad"
          placeholder="+91 9222222222"
        />

        <Pressable style={styles.primaryBtn} onPress={() => void handleCreate()} disabled={busy}>
          <Text style={styles.btnText}>Create Trip Plan</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Your Trips</Text>
      {trips.length === 0 ? (
        <Text style={styles.empty}>No trips yet. Create a solo trip above.</Text>
      ) : (
        trips.map((trip) => (
          <View key={trip.id} style={styles.card}>
            <View style={styles.tripHeader}>
              <Text style={styles.tripTitle}>{trip.route_name}</Text>
              <Text style={styles.statusBadge}>{trip.status.toUpperCase()}</Text>
            </View>
            <Text style={styles.meta}>
              Expected: {new Date(trip.expected_return).toLocaleString()} (+
              {trip.grace_minutes}m grace)
            </Text>
            <Text style={styles.meta} numberOfLines={2}>
              Family link: {trip.family_link}
            </Text>

            <View style={styles.btnRow}>
              {trip.status === 'planned' && (
                <Pressable
                  style={styles.actionBtn}
                  onPress={() => void handleStart(trip)}
                  disabled={busy}
                >
                  <Text style={styles.btnText}>Start</Text>
                </Pressable>
              )}
              {(trip.status === 'active' || trip.status === 'overdue') && (
                <>
                  <Pressable
                    style={[styles.actionBtn, styles.checkinBtn]}
                    onPress={() => void handleCheckin(trip)}
                    disabled={busy}
                  >
                    <Text style={styles.btnText}>Check-in</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionBtn, styles.uploadBtn]}
                    onPress={() => void handleUploadPoints(trip)}
                    disabled={busy}
                  >
                    <Text style={styles.btnText}>Sync GPS</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionBtn, styles.endBtn]}
                    onPress={() => void handleEnd(trip)}
                    disabled={busy}
                  >
                    <Text style={styles.btnText}>End</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, backgroundColor: '#f8fafc', flexGrow: 1 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 8 },
  heading: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  label: { fontSize: 12, fontWeight: '600', color: '#475569' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0f172a',
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, gap: 4 },
  primaryBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  tripHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tripTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  statusBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0f766e',
    backgroundColor: '#ccfbf1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  meta: { fontSize: 12, color: '#475569' },
  empty: { color: '#64748b', fontSize: 14 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  actionBtn: {
    flex: 1,
    backgroundColor: '#0f766e',
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  checkinBtn: { backgroundColor: '#15803d' },
  uploadBtn: { backgroundColor: '#0284c7' },
  endBtn: { backgroundColor: '#b91c1c' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
