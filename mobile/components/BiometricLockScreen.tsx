import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Fingerprint, LogOut } from 'lucide-react-native';
import { useAuth } from '@/store/AuthContext';
import { BrandAssets, Colors } from '@/theme/tokens';
import { AnimatedButton } from './AnimatedButton';
import { ScreenWrapper } from './ScreenWrapper';

export function BiometricLockScreen() {
  const { user, unlockWithBiometrics, signOut } = useAuth();

  useEffect(() => {
    unlockWithBiometrics().catch(() => {});
  }, [unlockWithBiometrics]);

  return (
    <ScreenWrapper edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.iconBox}>
          <Image source={BrandAssets.shieldMark} style={{ width: 54, height: 58 }} contentFit="contain" />
        </View>
        <Text style={styles.title}>Welcome back, {user?.name?.split(' ')[0] || 'Scholar'}</Text>
        <Text style={styles.sub}>
          Your Tech Meridian session is protected by Android biometric lock.
        </Text>

        <View style={styles.actions}>
          <AnimatedButton
            title="Unlock with Biometrics"
            variant="cyan"
            icon={<Fingerprint size={18} color={Colors.textDark} />}
            onPress={() => unlockWithBiometrics()}
          />
          <AnimatedButton
            title="Sign Out & Use Password"
            variant="ghost"
            icon={<LogOut size={16} color={Colors.textMuted} />}
            onPress={() => signOut()}
          />
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  iconBox: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  title: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    maxWidth: 280,
  },
  actions: {
    width: '100%',
    gap: 12,
    marginTop: 32,
  },
});
