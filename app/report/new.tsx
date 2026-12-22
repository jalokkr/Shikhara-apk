import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SAMPLE_CENTER } from '@/core/config';
import type { Category } from '@/core/types';
import { CATEGORIES, getCategoryMeta } from '@/features/reports/categories';
import { useReportsStore } from '@/features/reports/reportStore';

export default function NewReportScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ lat?: string; lon?: string }>();
  const saveReport = useReportsStore((s) => s.saveReport);

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  const lat = params.lat ? Number(params.lat) : SAMPLE_CENTER.latitude;
  const lon = params.lon ? Number(params.lon) : SAMPLE_CENTER.longitude;

  const handleAttachPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      setPhotoUri(res.assets[0].uri);
    }
  };

  const handleSend = () => {
    if (!selectedCategory || !selectedChoice) return;
    saveReport({
      category: selectedCategory,
      choice: selectedChoice,
      lat,
      lon,
      localPhotoUri: photoUri,
    });
    Alert.alert('Saved on this phone', 'Your report will upload automatically when signal returns.');
    router.back();
  };

  // Tap 1: Category Grid
  if (!selectedCategory) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Tap 1 of 3 — What did you see?</Text>
        <View style={styles.grid}>
          {CATEGORIES.map((cat) => (
            <Pressable
              key={cat.id}
              style={[styles.catCard, { borderColor: cat.color }]}
              onPress={() => setSelectedCategory(cat.id)}
            >
              <Text style={styles.catIcon}>{cat.icon}</Text>
              <Text style={styles.catLabel}>{cat.label}</Text>
              <Text style={styles.catMeta}>Half-life {cat.halfLifeLabel}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    );
  }

  const meta = getCategoryMeta(selectedCategory);

  // Tap 2: Choice -> Tap 3: Send
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable onPress={() => { setSelectedCategory(null); setSelectedChoice(null); }}>
        <Text style={styles.backLink}>← Change category</Text>
      </Pressable>
      <Text style={styles.heading}>
        {meta.icon} {meta.label} — Tap 2 of 3
      </Text>

      <View style={styles.choiceList}>
        {meta.choices.map((ch) => {
          const active = selectedChoice === ch.value;
          return (
            <Pressable
              key={ch.value}
              style={[styles.choiceCard, active && styles.choiceCardActive]}
              onPress={() => setSelectedChoice(ch.value)}
            >
              <Text style={[styles.choiceText, active && styles.choiceTextActive]}>
                {ch.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable style={styles.photoBtn} onPress={() => void handleAttachPhoto()}>
        <Text style={styles.photoBtnText}>
          {photoUri ? 'Change local photo (not uploaded yet)' : 'Attach optional local photo'}
        </Text>
      </Pressable>
      {photoUri && <Image source={{ uri: photoUri }} style={styles.preview} />}

      <Pressable
        style={[styles.sendBtn, !selectedChoice && styles.sendBtnDisabled]}
        onPress={handleSend}
        disabled={!selectedChoice}
      >
        <Text style={styles.sendBtnText}>Send (Save on this phone)</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, backgroundColor: '#f8fafc', flexGrow: 1 },
  heading: { fontSize: 19, fontWeight: '700', color: '#0f172a' },
  backLink: { color: '#0f766e', fontWeight: '600', fontSize: 14 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  catCard: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    borderWidth: 2,
    alignItems: 'center',
    gap: 6,
  },
  catIcon: { fontSize: 32 },
  catLabel: { fontSize: 15, fontWeight: '700', color: '#0f172a', textAlign: 'center' },
  catMeta: { fontSize: 12, color: '#64748b' },
  choiceList: { gap: 10 },
  choiceCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
  },
  choiceCardActive: {
    borderColor: '#0f766e',
    backgroundColor: '#f0fdfa',
  },
  choiceText: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  choiceTextActive: { color: '#0f766e' },
  photoBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#64748b',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  photoBtnText: { color: '#334155', fontWeight: '600' },
  preview: { width: '100%', height: 180, borderRadius: 12 },
  sendBtn: {
    backgroundColor: '#dc2626',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  sendBtnDisabled: { opacity: 0.45 },
  sendBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
