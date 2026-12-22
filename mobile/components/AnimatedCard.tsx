import React from 'react';
import { Pressable, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Colors, Motion, Radius, Shadows } from '@/theme/tokens';

interface AnimatedCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  delay?: number;
  highlight?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function AnimatedCard({ children, style, onPress, delay = 0, highlight }: AnimatedCardProps) {
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const entering = reduced ? undefined : FadeInDown.delay(delay).duration(360).springify().damping(20);

  if (onPress) {
    return (
      <AnimatedPressable
        entering={entering}
        onPress={onPress}
        onPressIn={() => {
          if (!reduced) scale.value = withSpring(0.98, Motion.springSnappy);
        }}
        onPressOut={() => {
          if (!reduced) scale.value = withSpring(1, Motion.springSnappy);
        }}
        style={[
          styles.card,
          highlight ? { borderColor: highlight } : null,
          pressStyle,
          style,
        ]}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return (
    <Animated.View
      entering={entering}
      style={[styles.card, highlight ? { borderColor: highlight } : null, style]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    ...Shadows.card,
  },
});
