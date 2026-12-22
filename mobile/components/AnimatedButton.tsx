import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Colors, Gradients, Motion, Radius, Shadows } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Variant = 'primary' | 'cyan' | 'outline' | 'ghost' | 'danger' | 'teacher' | 'admin';

interface AnimatedButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  size?: 'sm' | 'md' | 'lg';
  accessibilityLabel?: string;
}

export function AnimatedButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
  size = 'md',
  accessibilityLabel,
}: AnimatedButtonProps) {
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const height = size === 'sm' ? 40 : size === 'lg' ? 56 : 50;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 15 : 14;
  const isDisabled = disabled || loading;

  const handlePressIn = () => {
    if (!reduced && !isDisabled) {
      scale.value = withSpring(0.96, Motion.springSnappy);
    }
  };
  const handlePressOut = () => {
    if (!reduced) {
      scale.value = withSpring(1, Motion.springSnappy);
    }
  };
  const handlePress = () => {
    if (isDisabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  };

  const gradientColors =
    variant === 'cyan'
      ? Gradients.cyanTeal
      : variant === 'teacher'
      ? Gradients.teacher
      : variant === 'admin'
      ? Gradients.admin
      : variant === 'danger'
      ? (['#DC2626', '#B91C1C'] as const)
      : Gradients.brand;

  const textColor = variant === 'cyan' ? Colors.textDark : Colors.text;

  if (variant === 'outline' || variant === 'ghost') {
    return (
      <AnimatedPressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        style={[
          styles.base,
          { height, opacity: isDisabled ? 0.55 : 1 },
          variant === 'outline' ? styles.outline : styles.ghost,
          animStyle,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.cyan} />
        ) : (
          <View style={styles.row}>
            {icon}
            <Text style={[styles.text, { fontSize, color: variant === 'outline' ? Colors.text : Colors.textSecondary }]}>
              {title}
            </Text>
          </View>
        )}
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      style={[
        variant === 'primary' ? Shadows.glowPurple : variant === 'cyan' ? Shadows.glowCyan : undefined,
        { borderRadius: Radius.md, opacity: isDisabled ? 0.6 : 1 },
        animStyle,
        style,
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.base, { height }]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : (
          <View style={styles.row}>
            {icon}
            <Text style={[styles.text, { fontSize, color: textColor }]}>{title}</Text>
          </View>
        )}
      </LinearGradient>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  outline: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
});
