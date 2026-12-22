import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BrandAssets, Colors } from '@/theme/tokens';
import { isXmasSeason, XmasColors } from '@/utils/seasonal';
import { SantaCapBadge, SnowfallOverlay } from '@/components/SnowfallOverlay';

export function SplashScreenView({ onFinish }: { onFinish?: () => void }) {
  const xmas = isXmasSeason();
  const logoScale = useSharedValue(0.55);
  const logoTilt = useSharedValue(-12);
  const logoOpacity = useSharedValue(0);
  const ringRotate = useSharedValue(0);
  const ringPulse = useSharedValue(0.92);
  const textY = useSharedValue(22);
  const textOpacity = useSharedValue(0);
  const barWidth = useSharedValue(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) {
      logoScale.value = 1;
      logoTilt.value = 0;
      logoOpacity.value = 1;
      textY.value = 0;
      textOpacity.value = 1;
      barWidth.value = 100;
    } else {
      logoOpacity.value = withTiming(1, { duration: 420 });
      logoScale.value = withSpring(1, { damping: 12, stiffness: 170 });
      logoTilt.value = withSpring(0, { damping: 11, stiffness: 140 });
      ringRotate.value = withRepeat(
        withTiming(360, { duration: 6000, easing: Easing.linear }),
        -1,
        false
      );
      ringPulse.value = withRepeat(
        withTiming(1.08, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
      textOpacity.value = withDelay(280, withTiming(1, { duration: 460 }));
      textY.value = withDelay(280, withSpring(0, { damping: 16 }));
      barWidth.value = withDelay(
        180,
        withTiming(100, { duration: 1450, easing: Easing.out(Easing.cubic) })
      );
    }

    const timer = setTimeout(() => {
      onFinish?.();
    }, 1850);
    return () => clearTimeout(timer);
  }, [
    barWidth,
    logoOpacity,
    logoScale,
    logoTilt,
    onFinish,
    reduced,
    ringPulse,
    ringRotate,
    textOpacity,
    textY,
  ]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }, { rotate: `${logoTilt.value}deg` }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${ringRotate.value}deg` }, { scale: ringPulse.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    width: `${barWidth.value}%`,
  }));

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={xmas ? ['#1A0B1E', '#07071A', '#061A17'] : ['#0D1538', '#07071A', '#050914']}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.glowCyan,
          xmas && { backgroundColor: XmasColors.glowPine },
        ]}
      />
      <View
        style={[
          styles.glowPurple,
          xmas && { backgroundColor: XmasColors.glowCrimson },
        ]}
      />
      <SnowfallOverlay />

      <View style={styles.centerStage}>
        <Animated.View
          style={[
            styles.orbitalRing,
            xmas && { borderColor: 'rgba(225, 29, 72, 0.35)' },
            ringStyle,
          ]}
        >
          <View
            style={[
              styles.orbitalDot,
              xmas && { backgroundColor: XmasColors.gold },
            ]}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.logoBox,
            xmas && { borderColor: 'rgba(225, 29, 72, 0.45)' },
            logoStyle,
          ]}
        >
          <Image
            source={BrandAssets.shieldMark}
            style={styles.shield}
            contentFit="contain"
          />
          {xmas ? (
            <View style={styles.santaWrap}>
              <SantaCapBadge size={42} />
            </View>
          ) : null}
        </Animated.View>
      </View>

      <Animated.View style={[styles.titleWrap, textStyle]}>
        <Text style={styles.brand}>Tech Meridian</Text>
        <Text style={[styles.sub, xmas && { color: XmasColors.gold }]}>
          {xmas ? 'SEASON’S GREETINGS • ACADEMY' : 'TECH MERIDIAN ACADEMY'}
        </Text>
      </Animated.View>

      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressFill,
            xmas && { backgroundColor: XmasColors.crimson },
            barStyle,
          ]}
        />
      </View>

      <Animated.Text entering={FadeIn.delay(450)} style={styles.org}>
        Powered by ShellCat
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg,
  },
  glowCyan: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(8, 189, 189, 0.14)',
    transform: [{ translateY: -40 }],
  },
  glowPurple: {
    position: 'absolute',
    top: 110,
    right: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(124, 58, 237, 0.16)',
  },
  centerStage: {
    width: 152,
    height: 152,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  orbitalRing: {
    position: 'absolute',
    width: 146,
    height: 146,
    borderRadius: 73,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(0, 229, 209, 0.35)',
    alignItems: 'center',
  },
  orbitalDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.cyan,
    marginTop: -4,
  },
  logoBox: {
    width: 112,
    height: 112,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(8,189,189,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shield: {
    width: 72,
    height: 78,
  },
  santaWrap: {
    position: 'absolute',
    top: -16,
    right: -12,
    transform: [{ rotate: '12deg' }],
  },
  titleWrap: {
    alignItems: 'center',
  },
  brand: {
    color: Colors.text,
    fontSize: 31,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  sub: {
    color: Colors.cyan,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3,
    marginTop: 6,
  },
  progressTrack: {
    width: 150,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    marginTop: 36,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.cyan,
    borderRadius: 2,
  },
  org: {
    position: 'absolute',
    bottom: 42,
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
});
