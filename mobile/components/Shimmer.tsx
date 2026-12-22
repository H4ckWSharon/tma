import React, { useEffect } from 'react';
import { StyleSheet, ViewStyle, DimensionValue } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Colors, Radius } from '@/theme/tokens';

interface ShimmerProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Shimmer({
  width = '100%',
  height = 18,
  borderRadius = Radius.sm,
  style,
}: ShimmerProps) {
  const opacity = useSharedValue(0.45);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    opacity.value = withRepeat(
      withTiming(0.85, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [opacity, reduced]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.base,
        { width, height, borderRadius },
        animStyle,
        style,
      ]}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <Animated.View style={{ gap: 14, paddingTop: 8 }}>
      <Shimmer height={120} borderRadius={Radius.lg} />
      <Animated.View style={{ flexDirection: 'row', gap: 12 }}>
        <Shimmer width="48%" height={86} borderRadius={Radius.lg} />
        <Shimmer width="48%" height={86} borderRadius={Radius.lg} />
      </Animated.View>
      <Shimmer height={22} width="45%" />
      <Shimmer height={112} borderRadius={Radius.lg} />
      <Shimmer height={112} borderRadius={Radius.lg} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: Colors.surfaceRaised,
  },
});
