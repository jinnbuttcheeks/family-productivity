import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { c, spring } from '@/lib/theme';

/** Bar that springs to its new value instead of jumping. */
export function Progress({ value, color = c.accent, height = 8 }: { value: number; color?: string; height?: number }) {
  const v = useSharedValue(value);
  useEffect(() => {
    v.value = withSpring(value, spring);
  }, [value, v]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, v.value)) * 100}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height, borderRadius: height, backgroundColor: c.line, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height, backgroundColor: color }, fill]} />
    </View>
  );
}
