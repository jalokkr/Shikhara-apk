import { create } from 'zustand';

import { apiRequest } from '@/core/api';
import type { UserProfile } from '@/core/types';
import { clearSession, loadSession, saveSession } from './tokenStorage';

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  hydrated: boolean;
  loading: boolean;
  hydrate: () => Promise<void>;
  requestOtp: (phone: string) => Promise<void>;
  verifyOtp: (phone: string, otp: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  hydrated: false,
  loading: false,

  hydrate: async () => {
    try {
      const session = await loadSession();
      set({ token: session.token, user: session.user, hydrated: true });
    } catch {
      set({ token: null, user: null, hydrated: true });
    }
  },

  requestOtp: async (phone: string) => {
    set({ loading: true });
    try {
      await apiRequest('/v1/auth/otp/request', {
        method: 'POST',
        body: { phone: phone.trim() },
      });
    } finally {
      set({ loading: false });
    }
  },

  verifyOtp: async (phone: string, otp: string) => {
    set({ loading: true });
    try {
      const res = await apiRequest<{
        access_token: string;
        token_type: string;
        user: UserProfile;
      }>('/v1/auth/otp/verify', {
        method: 'POST',
        body: { phone: phone.trim(), otp: otp.trim() },
      });
      await saveSession(res.access_token, res.user);
      set({ token: res.access_token, user: res.user });
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    await clearSession();
    set({ token: null, user: null });
  },
}));
