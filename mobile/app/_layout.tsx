import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/store/AuthContext';
import { NotificationProvider } from '@/store/NotificationContext';
import { SplashScreenView } from '@/components/SplashScreenView';
import { BiometricLockScreen } from '@/components/BiometricLockScreen';
import { prefsStorage } from '@/services/storage';
import { Colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { session, user, needsPortalVerification, isLoading, isLocked } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [splashDone, setSplashDone] = useState(false);
  const [onboardChecked, setOnboardChecked] = useState(false);
  const [hasOnboarded, setHasOnboarded] = useState(false);

  useEffect(() => {
    prefsStorage.hasOnboarded().then((val) => {
      setHasOnboarded(val);
      setOnboardChecked(true);
    });
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    if (isLoading || !splashDone || !onboardChecked) return;

    const topGroup = segments[0];
    const inAuthGroup = topGroup === '(auth)' || topGroup === 'google-auth';

    if (!session || !user || needsPortalVerification) {
      if (!inAuthGroup) {
        router.replace(hasOnboarded ? '/(auth)/login' : '/(auth)/welcome');
      }
      return;
    }

    // Strictly enforce Student / Teacher role-based routing (Admin is rejected in AuthContext)
    const targetHome = user.role === 'Teacher' ? '/(teacher)' : '/(student)';
    const wrongRoleGroup =
      (topGroup === '(student)' && user.role !== 'Student') ||
      (topGroup === '(teacher)' && user.role !== 'Teacher');

    if (inAuthGroup || !topGroup || wrongRoleGroup) {
      router.replace(targetHome);
    }
  }, [session, user, needsPortalVerification, isLoading, splashDone, onboardChecked, hasOnboarded, segments, router]);

  if (!splashDone || isLoading || !onboardChecked) {
    return <SplashScreenView onFinish={() => setSplashDone(true)} />;
  }

  if (user && isLocked) {
    return <BiometricLockScreen />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.bg },
        animation: 'fade_from_bottom',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="google-auth" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(student)" />
      <Stack.Screen name="(teacher)" />
      <Stack.Screen name="course/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="lesson/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="quiz/[id]" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="module-test/[id]" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="material/[id]" options={{ animation: 'slide_from_bottom' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AuthProvider>
          <NotificationProvider>
            <StatusBar style="light" />
            <RootNavigator />
          </NotificationProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
});
