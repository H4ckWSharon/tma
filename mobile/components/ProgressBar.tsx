import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Colors, Gradients, Radius } from '@/theme/tokens';

interface ProgressBarProps {
  progress: number; // 0..100
  height?: number;
  color?: string;
  colors?: readonly [string, string];
  trackColor?: string;
}

export function ProgressBar({
  progress,
  height = 8,
  color,
  colors = Gradients.cyanTeal,
  trackColor = 'rgba(255,255,255,0.09)',
}: ProgressBarProps) {
  const fillColors: readonly [string, string] = color ? [color, color] : colors;
  const clamped = Math.max(0, Math.min(100, progress || 0));
  const widthPct = useSharedValue(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    widthPct.value = reduced
      ? clamped
      : withTiming(clamped, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [clamped, reduced, widthPct]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }));

  return (
    <View style={[styles.track, { height, backgroundColor: trackColor }]}>
      <Animated.View style={[styles.fillWrap, fillStyle]}>
        <LinearGradient
          colors={fillColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fillWrap: {
    height: '100%',
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
});
