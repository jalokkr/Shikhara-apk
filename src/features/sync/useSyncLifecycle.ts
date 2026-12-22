import NetInfo from '@react-native-community/netinfo';
import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { SYNC_TIMER_INTERVAL_MS } from '@/core/config';
import { useAuthStore } from '@/features/auth/authStore';
import { useSyncStore } from './syncService';

/** Triggers sync on connectivity restore, app foreground, and a periodic timer. */
export function useSyncLifecycle(): void {
  const token = useAuthStore((s) => s.token);
  const refreshStats = useSyncStore((s) => s.refreshStats);
  const setOnline = useSyncStore((s) => s.setOnline);
  const syncNow = useSyncStore((s) => s.syncNow);

  useEffect(() => {
    refreshStats();
    if (!token) return;

    void syncNow();

    const unsubscribeNet = NetInfo.addEventListener((state) => {
      const connected = Boolean(state.isConnected && state.isInternetReachable !== false);
      setOnline(connected);
      if (connected) {
        void syncNow();
      }
    });

    const appSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        refreshStats();
        void syncNow();
      }
    });

    const timer = setInterval(() => {
      if (useSyncStore.getState().isOnline) {
        void syncNow();
      }
    }, SYNC_TIMER_INTERVAL_MS);

    return () => {
      unsubscribeNet();
      appSub.remove();
      clearInterval(timer);
    };
  }, [token, refreshStats, setOnline, syncNow]);
}
