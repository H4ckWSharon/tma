import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { Colors, Motion, Radius } from '@/theme/tokens';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function OptionButton({
  index,
  label,
  selected,
  onPress,
}: {
  index: number;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={`Option ${LETTERS[index]}: ${label}`}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          if (!reduced) {
            scale.value = withSequence(
              withSpring(0.97, Motion.springSnappy),
              withSpring(1, Motion.springSnappy)
            );
          }
          onPress();
        }}
        style={[styles.opt, selected && styles.optSelected]}
      >
        <View style={[styles.letter, selected && styles.letterSelected]}>
          <Text style={[styles.letterText, selected && { color: Colors.textDark }]}>
            {LETTERS[index]}
          </Text>
        </View>
        <Text style={[styles.optText, selected && { color: Colors.text }]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    minHeight: 56,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  optSelected: {
    borderColor: Colors.cyan,
    backgroundColor: 'rgba(0,229,209,0.1)',
  },
  letter: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterSelected: { backgroundColor: Colors.cyan, borderColor: Colors.cyan },
  letterText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '800' },
  optText: { color: Colors.textSecondary, fontSize: 14, flex: 1, lineHeight: 20 },
});
