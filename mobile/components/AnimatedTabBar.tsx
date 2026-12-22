import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Colors, Motion, Radius, Shadows } from '@/theme/tokens';
import { isXmasSeason, XmasColors } from '@/utils/seasonal';

export interface TabBarItem {
  name: string;
  label: string;
  icon: (color: string, focused: boolean) => React.ReactNode;
  badgeCount?: number;
}

interface AnimatedTabBarProps {
  state: any;
  descriptors: any;
  navigation?: any;
  emitter?: any;
  navigateToTab?: (routeKey: string) => void;
  items: TabBarItem[];
  accentColor?: string;
}

function TabButton({
  item,
  focused,
  accentColor,
  onPress,
}: {
  item: TabBarItem;
  focused: boolean;
  accentColor: string;
  onPress: () => void;
}) {
  const iconLiftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: withSpring(focused ? -2.5 : 0, Motion.springSnappy) },
      { scale: withSpring(focused ? 1.12 : 1, Motion.springSnappy) },
    ],
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity: withSpring(focused ? 1 : 0, Motion.springSnappy),
    transform: [{ scale: withSpring(focused ? 1 : 0.4, Motion.springSnappy) }],
  }));

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={item.label}
      style={styles.tab}
    >
      <Animated.View style={[styles.iconWrap, iconLiftStyle]}>
        {item.icon(focused ? accentColor : Colors.textMuted, focused)}
        {item.badgeCount && item.badgeCount > 0 ? (
          <View style={styles.badgePill}>
            <Text style={styles.badgeText}>
              {item.badgeCount > 99 ? '99+' : item.badgeCount}
            </Text>
          </View>
        ) : null}
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: focused ? Colors.text : Colors.textMuted,
            fontWeight: focused ? '700' : '500',
          },
        ]}
      >
        {item.label}
      </Text>
      <Animated.View
        style={[styles.activeDot, { backgroundColor: accentColor }, dotStyle]}
      />
    </Pressable>
  );
}

export function AnimatedTabBar({
  state,
  navigation,
  emitter,
  navigateToTab,
  items,
  accentColor = Colors.cyan,
}: AnimatedTabBarProps) {
  const insets = useSafeAreaInsets();
  const xmas = isXmasSeason();
  const effectiveAccent = xmas ? XmasColors.crimson : accentColor;
  const [barWidth, setBarWidth] = useState(0);

  const visibleRoutes = state.routes.filter((r: any) =>
    items.some((i) => i.name === r.name)
  );
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((r: any) => r.key === state.routes[state.index]?.key)
  );
  const tabCount = Math.max(1, visibleRoutes.length);
  const innerPad = 6;
  const slotWidth = barWidth > innerPad * 2 ? (barWidth - innerPad * 2) / tabCount : 0;

  const sliderStyle = useAnimatedStyle(() => ({
    width: Math.max(0, slotWidth - 6),
    transform: [
      {
        translateX: withSpring(
          innerPad + activeVisibleIndex * slotWidth + 3,
          Motion.springSnappy
        ),
      },
    ],
  }));

  const onBarLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  return (
    <View style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View
        onLayout={onBarLayout}
        style={[
          styles.bar,
          xmas && { borderColor: 'rgba(225, 29, 72, 0.38)' },
        ]}
      >
        {slotWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slidingCapsule,
              {
                backgroundColor: `${effectiveAccent}1F`,
                borderColor: `${effectiveAccent}4A`,
              },
              sliderStyle,
            ]}
          />
        ) : null}

        {visibleRoutes.map((route: any) => {
          const item = items.find((i) => i.name === route.name);
          if (!item) return null;
          const isFocused = state.routes[state.index]?.key === route.key;

          const onPress = () => {
            const event = emitter
              ? emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                })
              : navigation?.emit?.({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
            if (!isFocused && !event?.defaultPrevented) {
              if (navigateToTab) {
                navigateToTab(route.key);
              } else {
                navigation?.navigate?.(route.name);
              }
            }
          };

          return (
            <TabButton
              key={route.key}
              item={item}
              focused={isFocused}
              accentColor={effectiveAccent}
              onPress={onPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: 'transparent',
    paddingHorizontal: 14,
    paddingTop: 6,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(11, 14, 34, 0.96)',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingVertical: 8,
    paddingHorizontal: 6,
    overflow: 'hidden',
    ...Shadows.card,
  },
  slidingCapsule: {
    position: 'absolute',
    top: 6,
    bottom: 6,
    left: 0,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    gap: 2,
  },
  iconWrap: {
    width: 34,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  activeDot: {
    width: 14,
    height: 2.5,
    borderRadius: 2,
    marginTop: 1,
  },
  badgePill: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: 'rgba(11, 14, 34, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
});
