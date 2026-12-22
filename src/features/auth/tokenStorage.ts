import * as SecureStore from 'expo-secure-store';

import type { UserProfile } from '@/core/types';

const TOKEN_KEY = 'shikhara_jwt';
const USER_KEY = 'shikhara_user';

export async function saveSession(token: string, user: UserProfile): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function loadSession(): Promise<{
  token: string | null;
  user: UserProfile | null;
}> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const userJson = await SecureStore.getItemAsync(USER_KEY);
  let user: UserProfile | null = null;
  if (userJson) {
    try {
      user = JSON.parse(userJson) as UserProfile;
    } catch {
      user = null;
    }
  }
  return { token, user };
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}
