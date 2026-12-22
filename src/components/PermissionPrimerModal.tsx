import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  visible: boolean;
  onCancel: () => void;
  onContinue: () => void;
}

export function PermissionPrimerModal({ visible, onCancel, onContinue }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Location Permissions for Trip Safety</Text>
          <Text style={styles.item}>
            • <Text style={styles.bold}>Precise Location:</Text> pins hazard reports to the
            exact trail spot and shows you on the offline map.
          </Text>
          <Text style={styles.item}>
            • <Text style={styles.bold}>Background Location:</Text> keeps recording your
            position while your phone is locked in your pocket during an active trip.
          </Text>
          <Text style={styles.item}>
            • <Text style={styles.bold}>Foreground Service Notification:</Text> Android
            shows a persistent notification while tracking is running so you can see it is
            active.
          </Text>
          <View style={styles.row}>
            <Pressable style={[styles.btn, styles.cancel]} onPress={onCancel}>
              <Text style={styles.cancelText}>Not now</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.confirm]} onPress={onContinue}>
              <Text style={styles.confirmText}>Allow permissions</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    gap: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  item: {
    fontSize: 14,
    lineHeight: 20,
    color: '#334155',
  },
  bold: {
    fontWeight: '700',
    color: '#0f172a',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  btn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  cancel: {
    backgroundColor: '#e2e8f0',
  },
  cancelText: {
    color: '#334155',
    fontWeight: '600',
  },
  confirm: {
    backgroundColor: '#0f766e',
  },
  confirmText: {
    color: '#fff',
    fontWeight: '700',
  },
});
