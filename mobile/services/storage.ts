import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile } from '@/types';

const KEYS = {
  TOKEN: 'tma_jwt_token',
  USER: 'tma_user_profile',
  BIOMETRIC_ENABLED: 'tma_biometric_lock',
  ONBOARDED: 'tma_onboarded_v1',
  API_URL_OVERRIDE: 'tma_api_url_override',
  PROGRESS_CACHE: 'tma_progress_cache_nonauth',
};

export const secureStorage = {
  async saveSession(token: string, user: UserProfile) {
    await Promise.all([
      SecureStore.setItemAsync(KEYS.TOKEN, token),
      SecureStore.setItemAsync(KEYS.USER, JSON.stringify(user)),
    ]);
  },
  async getToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(KEYS.TOKEN);
    } catch {
      return null;
    }
  },
  async getUser(): Promise<UserProfile | null> {
    try {
      const raw = await SecureStore.getItemAsync(KEYS.USER);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  },
  async saveUser(user: UserProfile) {
    await SecureStore.setItemAsync(KEYS.USER, JSON.stringify(user));
  },
  async clearSession() {
    await Promise.all([
      SecureStore.deleteItemAsync(KEYS.TOKEN).catch(() => {}),
      SecureStore.deleteItemAsync(KEYS.USER).catch(() => {}),
      AsyncStorage.removeItem(KEYS.PROGRESS_CACHE).catch(() => {}),
    ]);
  },
};

export const prefsStorage = {
  async isBiometricEnabled(): Promise<boolean> {
    const val = await AsyncStorage.getItem(KEYS.BIOMETRIC_ENABLED);
    return val === 'true';
  },
  async setBiometricEnabled(enabled: boolean) {
    await AsyncStorage.setItem(KEYS.BIOMETRIC_ENABLED, enabled ? 'true' : 'false');
  },
  async hasOnboarded(): Promise<boolean> {
    const val = await AsyncStorage.getItem(KEYS.ONBOARDED);
    return val === 'true';
  },
  async setOnboarded() {
    await AsyncStorage.setItem(KEYS.ONBOARDED, 'true');
  },
  async getApiOverride(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.API_URL_OVERRIDE);
  },
  async setApiOverride(url: string | null) {
    if (!url) await AsyncStorage.removeItem(KEYS.API_URL_OVERRIDE);
    else await AsyncStorage.setItem(KEYS.API_URL_OVERRIDE, url.replace(/\/+$/, ''));
  },
  async cacheJson(key: string, value: unknown) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
  async readCachedJson<T>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
};
