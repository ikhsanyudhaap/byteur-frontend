import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

/** Fades everything inside it in and out together: one animation, however many bones it holds. */
export function SkeletonPulse({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.45, { duration: 700 }), -1, true);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

/** One grey placeholder shape. Give it the size of what it stands in for. */
export function Bone({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useAppTheme();
  return <View style={[styles.bone, { backgroundColor: `${colors.textSecondary}2E` }, style]} />;
}

const styles = StyleSheet.create({
  bone: {
    height: 12,
    borderRadius: Spacing.two,
  },
});
