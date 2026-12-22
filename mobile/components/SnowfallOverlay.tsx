import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { isXmasSeason } from '@/utils/seasonal';

const { width: W, height: H } = Dimensions.get('window');

const FLAKES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  x: ((i * 73) % 92) + 4,
  size: 3 + (i % 4) * 1.4,
  duration: 4200 + (i % 5) * 900,
  delay: (i * 310) % 2400,
  opacity: 0.28 + (i % 4) * 0.16,
}));

function Snowflake({
  xPct,
  size,
  duration,
  delay,
  opacity,
}: {
  xPct: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}) {
  const y = useSharedValue(-20);
  const drift = useSharedValue(0);

  useEffect(() => {
    y.value = withDelay(
      delay,
      withRepeat(withTiming(H + 20, { duration, easing: Easing.linear }), -1, false)
    );
    drift.value = withDelay(
      delay,
      withRepeat(
        withTiming(12, { duration: duration / 2, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      )
    );
  }, [delay, drift, duration, y]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { translateX: drift.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: (W * xPct) / 100,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: `rgba(255,255,255,${opacity})`,
        },
        style,
      ]}
    />
  );
}

export function SnowfallOverlay() {
  const reduced = useReducedMotion();
  if (!isXmasSeason() || reduced) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {FLAKES.map((f) => (
        <Snowflake
          key={f.id}
          xPct={f.x}
          size={f.size}
          duration={f.duration}
          delay={f.delay}
          opacity={f.opacity}
        />
      ))}
    </View>
  );
}

export function SantaCapBadge({ size = 34 }: { size?: number }) {
  if (!isXmasSeason()) return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path d="M12 40 L48 44 L44 14 Q28 16 12 40 Z" fill="#E11D48" />
      <Path d="M30 42 L48 44 L44 14 Q36 22 30 42 Z" fill="#BE123C" />
      <Rect x="8" y="36" width="44" height="11" rx="5.5" fill="#FFFFFF" transform="rotate(6 30 41)" />
      <Circle cx="48" cy="15" r="6" fill="#FFFFFF" />
    </Svg>
  );
}
