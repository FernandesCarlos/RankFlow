import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { API_BASE_URL } from '../config/api';
const TOKEN_KEY = 'rankflow.access-token.v1';
const LEGACY_TOKEN_KEY = '@rankflow:access-token:v1';

function usesAsyncStorageForToken(): boolean {
  return Platform.OS === 'web' ||
    Constants.appOwnership === 'expo' ||
    String(Constants.executionEnvironment ?? '') === 'storeClient';
}

async function saveStoredToken(token: string): Promise<void> {
  if (usesAsyncStorageForToken()) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return;
  }

  await SecureStore.setItemAsync(TOKEN_KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export type AuthUser = {
  id: string;
  email: string | null;
  display_name: string | null;
  codeforces_handle: string | null;
  avatar_url: string | null;
  rating: number | null;
  public_profile?: boolean;
};

type AuthResponse = {
  access_token: string;
  token_type: 'bearer';
  user: AuthUser;
};

async function authRequest(path: string, body: Record<string, string>): Promise<AuthResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(`Não foi possível conectar ao RankFlow API em ${API_BASE_URL}.`);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(typeof payload?.detail === 'string' ? payload.detail : 'Não foi possível autenticar.');
  }
  const result = payload as AuthResponse;
  await saveStoredToken(result.access_token);
  return result;
}

export function registerAccount(input: { name: string; email: string; password: string }) {
  return authRequest('/api/auth/register', input);
}

export function loginAccount(input: { email: string; password: string }) {
  return authRequest('/api/auth/login', input);
}

export async function getStoredToken(): Promise<string | null> {
  if (usesAsyncStorageForToken()) {
    const storedToken = await AsyncStorage.getItem(TOKEN_KEY);
    if (storedToken) return storedToken;

    const legacyToken = await AsyncStorage.getItem(LEGACY_TOKEN_KEY);
    if (legacyToken) {
      await AsyncStorage.setItem(TOKEN_KEY, legacyToken);
      await AsyncStorage.removeItem(LEGACY_TOKEN_KEY);
      return legacyToken;
    }
    return null;
  }

  const secureToken = await SecureStore.getItemAsync(TOKEN_KEY);
  if (secureToken) return secureToken;

  // Migra tokens gravados no AsyncStorage por versões anteriores ou pelo Expo Go.
  const asyncToken =
    await AsyncStorage.getItem(TOKEN_KEY) ??
    await AsyncStorage.getItem(LEGACY_TOKEN_KEY);

  if (asyncToken) {
    await SecureStore.setItemAsync(TOKEN_KEY, asyncToken, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    await AsyncStorage.multiRemove([TOKEN_KEY, LEGACY_TOKEN_KEY]);
    return asyncToken;
  }

  return null;
}

export async function clearAuthToken(): Promise<void> {
  if (!usesAsyncStorageForToken()) {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
  await AsyncStorage.multiRemove([TOKEN_KEY, LEGACY_TOKEN_KEY]);
}

export async function getCurrentUser(token: string): Promise<AuthUser> {
  const response = await fetch(`${API_BASE_URL}/api/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) throw new Error('SESSION_INVALID');
    throw new Error(typeof payload?.detail === 'string' ? payload.detail : 'Não foi possível validar a sessão agora.');
  }
  return payload as AuthUser;
}
