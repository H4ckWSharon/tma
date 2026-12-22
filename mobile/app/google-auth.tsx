import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/store/AuthContext';
import { Colors } from '@/theme/tokens';

export default function GoogleAuthCallbackScreen() {
  const router = useRouter();
  const url = Linking.useURL();
  const { session, user, needsPortalVerification } = useAuth();

  useEffect(() => {
    let active = true;
    (async () => {
      if (url) {
        try {
          const parsed = new URL(url);
          const code = parsed.searchParams.get('code');
          if (code) {
            await supabase.auth.exchangeCodeForSession(code).catch(() => {});
          } else {
            const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
            const accessToken =
              hashParams.get('access_token') || parsed.searchParams.get('access_token');
            const refreshToken =
              hashParams.get('refresh_token') || parsed.searchParams.get('refresh_token');
            if (accessToken && refreshToken) {
              await supabase.auth
                .setSession({ access_token: accessToken, refresh_token: refreshToken })
                .catch(() => {});
            }
          }
        } catch {
          // ignore malformed URL
        }
      }

      if (!active) return;
      if (session && user && !needsPortalVerification) {
        router.replace(user.role === 'Teacher' ? '/(teacher)' : '/(student)');
      } else {
        router.replace('/(auth)/login');
      }
    })();

    return () => {
      active = false;
    };
  }, [url, session, user, needsPortalVerification, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.cyan} />
      <Text style={styles.text}>Completing Google Sign-In...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  text: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
