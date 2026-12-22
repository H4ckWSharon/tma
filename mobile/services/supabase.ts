import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { createClient, Session } from '@supabase/supabase-js';

WebBrowser.maybeCompleteAuthSession();

const CHUNK_SIZE = 1800;
const CHUNK_PREFIX = '__chunked__:';

function sanitizeKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9._-]/g, '_');
}

const SupabaseStorageAdapter = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return AsyncStorage.getItem(key);
    }
    const safeKey = sanitizeKey(key);
    try {
      const raw = await SecureStore.getItemAsync(safeKey);
      if (!raw) return null;
      if (!raw.startsWith(CHUNK_PREFIX)) return raw;

      const count = parseInt(raw.slice(CHUNK_PREFIX.length), 10);
      if (!Number.isFinite(count) || count <= 0) return null;

      const parts = await Promise.all(
        Array.from({ length: count }, (_, idx) =>
          SecureStore.getItemAsync(`${safeKey}_chunk_${idx}`)
        )
      );
      if (parts.some((p) => p === null)) return null;
      return parts.join('');
    } catch {
      return AsyncStorage.getItem(key);
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(key, value);
      return;
    }
    const safeKey = sanitizeKey(key);
    try {
      await SupabaseStorageAdapter.removeItem(key);
      if (value.length <= CHUNK_SIZE) {
        await SecureStore.setItemAsync(safeKey, value);
        return;
      }
      const chunks: string[] = [];
      for (let i = 0; i < value.length; i += CHUNK_SIZE) {
        chunks.push(value.slice(i, i + CHUNK_SIZE));
      }
      await Promise.all(
        chunks.map((chunk, idx) =>
          SecureStore.setItemAsync(`${safeKey}_chunk_${idx}`, chunk)
        )
      );
      await SecureStore.setItemAsync(safeKey, `${CHUNK_PREFIX}${chunks.length}`);
    } catch {
      await AsyncStorage.setItem(key, value);
    }
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(key);
      return;
    }
    const safeKey = sanitizeKey(key);
    try {
      const raw = await SecureStore.getItemAsync(safeKey);
      if (raw && raw.startsWith(CHUNK_PREFIX)) {
        const count = parseInt(raw.slice(CHUNK_PREFIX.length), 10);
        if (Number.isFinite(count) && count > 0) {
          await Promise.all(
            Array.from({ length: count }, (_, idx) =>
              SecureStore.deleteItemAsync(`${safeKey}_chunk_${idx}`).catch(() => {})
            )
          );
        }
      }
      await SecureStore.deleteItemAsync(safeKey).catch(() => {});
    } catch {
      // ignore
    }
    await AsyncStorage.removeItem(key).catch(() => {});
  },
};

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  'https://rpqeugmokoxuzgmjupmd.supabase.co';
const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_D18Ml8SZegj_gbzwGEah1w_4M40BHP_';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: SupabaseStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const GOOGLE_REDIRECT_URI = 'tmaconnect://google-auth';

export async function signInWithGoogleOAuth(): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: GOOGLE_REDIRECT_URI,
      skipBrowserRedirect: true,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    if (/provider|not enabled|unsupported/i.test(error.message)) {
      throw new Error(
        'Google Sign-In is not enabled yet. Enable the Google provider in Supabase Dashboard -> Authentication -> Providers.'
      );
    }
    throw new Error(error.message);
  }

  if (!data?.url) {
    throw new Error('Could not start Google Sign-In session.');
  }

  const res = await WebBrowser.openAuthSessionAsync(data.url, GOOGLE_REDIRECT_URI);
  if (res.type !== 'success' || !res.url) {
    if (res.type === 'cancel' || res.type === 'dismiss') {
      throw new Error('Google Sign-In was cancelled.');
    }
    throw new Error('Google Sign-In did not complete.');
  }

  const parsed = new URL(res.url);
  const queryParams = parsed.searchParams;
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));

  const errorDesc =
    queryParams.get('error_description') ||
    hashParams.get('error_description') ||
    queryParams.get('error') ||
    hashParams.get('error');
  if (errorDesc) {
    if (/provider|not enabled|unsupported/i.test(errorDesc)) {
      throw new Error(
        'Google Sign-In is not enabled yet. Enable the Google provider in Supabase Dashboard -> Authentication -> Providers.'
      );
    }
    throw new Error(decodeURIComponent(errorDesc));
  }

  const code = queryParams.get('code');
  if (code) {
    const { data: exchanged, error: exchangeErr } =
      await supabase.auth.exchangeCodeForSession(code);
    if (exchangeErr || !exchanged.session) {
      throw new Error(exchangeErr?.message || 'Failed to exchange Google auth code.');
    }
    return exchanged.session;
  }

  const accessToken = hashParams.get('access_token') || queryParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token') || queryParams.get('refresh_token');
  if (accessToken && refreshToken) {
    const { data: sessionData, error: sessionErr } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (sessionErr || !sessionData.session) {
      throw new Error(sessionErr?.message || 'Failed to establish Google session.');
    }
    return sessionData.session;
  }

  throw new Error('No authorization code or session tokens returned from Google.');
}
