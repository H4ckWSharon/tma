import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Colors } from '@/theme/tokens';

export default function IndexScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={Colors.cyan} />
    </View>
  );
}
