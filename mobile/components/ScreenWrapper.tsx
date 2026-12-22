import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import NetInfo from '@react-native-community/netinfo';
import { WifiOff } from 'lucide-react-native';
import { Colors, Gradients } from '@/theme/tokens';
import { isXmasSeason, XmasColors } from '@/utils/seasonal';
import { SnowfallOverlay } from '@/components/SnowfallOverlay';

interface ScreenWrapperProps {
  children: React.ReactNode;
  edges?: Edge[];
  accentOrb?: string;
}

export function ScreenWrapper({
  children,
  edges = ['top'],
  accentOrb = Colors.primary,
}: ScreenWrapperProps) {
  const [isOffline, setIsOffline] = useState(false);
  const xmas = isXmasSeason();

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsOffline(state.isConnected === false);
    });
    return () => unsub();
  }, []);

  return (
    <View style={styles.root}>
      <LinearGradient colors={Gradients.hero} style={StyleSheet.absoluteFill} />
      <View
        pointerEvents="none"
        style={[
          styles.orbTop,
          { backgroundColor: xmas ? XmasColors.glowCrimson : `${accentOrb}1F` },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orbBottom,
          xmas && { backgroundColor: XmasColors.glowPine },
        ]}
      />
      <SnowfallOverlay />
      <SafeAreaView edges={edges} style={styles.safe}>
        {isOffline && (
          <View style={styles.offlineBanner}>
            <WifiOff size={14} color={Colors.warning} />
            <Text style={styles.offlineText}>You are offline — showing cached data where available</Text>
          </View>
        )}
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  safe: {
    flex: 1,
  },
  orbTop: {
    position: 'absolute',
    top: -120,
    right: -90,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  orbBottom: {
    position: 'absolute',
    bottom: -140,
    left: -100,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(8, 189, 189, 0.08)',
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 158, 11, 0.3)',
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  offlineText: {
    color: Colors.warning,
    fontSize: 12,
    fontWeight: '600',
  },
});
