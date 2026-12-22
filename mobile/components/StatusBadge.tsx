import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LessonStatus } from '@/types';
import { getStatusMeta } from '@/utils/format';
import { Colors, Radius } from '@/theme/tokens';

export function LessonStatusBadge({ status }: { status: LessonStatus }) {
  const meta = getStatusMeta(status);
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg, borderColor: `${meta.color}44` }]}>
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <Text style={[styles.label, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

export function PillBadge({
  label,
  color = Colors.cyan,
  bg,
}: {
  label: string;
  color?: string;
  bg?: string;
}) {
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: bg || `${color}22`, borderColor: `${color}44` },
      ]}
    >
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
