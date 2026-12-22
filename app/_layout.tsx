import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ensureDatabaseReady } from '@/db/migrations';
import { useAuthStore } from '@/features/auth/authStore';
import { useReportsStore } from '@/features/reports/reportStore';
import { useSyncLifecycle } from '@/features/sync/useSyncLifecycle';
// Ensure TaskManager task is registered on startup.
import '@/features/trips/trackingTask';

export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const hydrated = useAuthStore((s) => s.hydrated);
  const token = useAuthStore((s) => s.token);
  const refreshReports = useReportsStore((s) => s.refresh);
  const segments = useSegments();
  const router = useRouter();

  useSyncLifecycle();

  useEffect(() => {
    ensureDatabaseReady();
    refreshReports();
    void hydrate();
  }, [hydrate, refreshReports]);

  useEffect(() => {
    if (!hydrated) return;
    const inLogin = segments[0] === 'login';
    if (!token && !inLogin) {
      router.replace('/login');
    } else if (token && inLogin) {
      router.replace('/(tabs)');
    }
  }, [hydrated, token, segments, router]);

  if (!hydrated) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#0f766e" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="report/new"
          options={{
            headerShown: true,
            title: 'Report Hazard',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="spot/[id]"
          options={{
            headerShown: true,
            title: 'Spot Detail',
          }}
        />
        <Stack.Screen
          name="group/[id]"
          options={{
            headerShown: true,
            title: 'Trek Group',
          }}
        />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
});
