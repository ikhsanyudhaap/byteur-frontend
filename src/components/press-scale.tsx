import { Pressable, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Ported from CalcEI's PressScale (src/components/PressScale.tsx): same
// scale (0.94) and timing (80ms in / 120ms out) — a drop-in Pressable
// replacement for substantial rows/buttons/CTAs with text, so they shrink
// in on press instead of relying on Android's default ripple alone.
export function PressScale({ style, onPressIn, onPressOut, children, ...rest }: PressableProps) {
  const pressed = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - 0.06 * pressed.value }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      style={[style as object, animatedStyle]}
      onPressIn={(e) => {
        pressed.value = withTiming(1, { duration: 80 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = withTiming(0, { duration: 120 });
        onPressOut?.(e);
      }}>
      {children}
    </AnimatedPressable>
  );
}
