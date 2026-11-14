import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { memberColors } from '@/lib/theme';

const N = 32;

/** Bump `shot` to fire a burst. Skipped when the user prefers reduced motion. */
export function Confetti({ shot }: { shot: number }) {
  const reduced = useReducedMotion();
  if (!shot || reduced) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: N }, (_, i) => (
        <Bit key={`${shot}-${i}`} i={i} />
      ))}
    </View>
  );
}

function Bit({ i }: { i: number }) {
  const p = useSharedValue(0);
  const [b] = useState(() => ({
    angle: (i / N) * Math.PI * 2 + Math.random() * 0.4,
    dist: 110 + Math.random() * 170,
    spin: Math.random() * 720 - 360,
    size: 7 + Math.random() * 6,
    color: memberColors[i % memberColors.length],
  }));
  useEffect(() => {
    p.value = withTiming(1, { duration: 1200, easing: Easing.out(Easing.cubic) });
  }, [p]);
  const st = useAnimatedStyle(() => ({
    opacity: 1 - p.value * p.value * p.value,
    transform: [
      { translateX: Math.cos(b.angle) * b.dist * p.value },
      { translateY: Math.sin(b.angle) * b.dist * p.value + 260 * p.value * p.value }, // gravity
      { rotate: `${b.spin * p.value}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: '50%', top: '35%', width: b.size, height: b.size * 0.6, borderRadius: 2, backgroundColor: b.color },
        st,
      ]}
    />
  );
}
