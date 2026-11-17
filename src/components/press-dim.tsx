import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type Style = StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);

// Ported from CalcEI's PressDim (src/components/PressDim.tsx): dims to 70%
// opacity while held, snaps back instantly on release — plain Pressable
// `pressed` state, not Reanimated, so it's safe on anything with its own
// onPressIn/onPressOut already wired up. For small icon buttons, chips and
// selectable tiles (CalcEI's own FilterChip/CategoryTile use this same
// recipe), as opposed to PressScale's animated shrink for larger rows/CTAs.
export function PressDim({
  style,
  children,
  ...rest
}: Omit<PressableProps, 'style'> & { style?: Style }) {
  return (
    <Pressable
      {...rest}
      style={(state) => [
        typeof style === 'function' ? style(state) : style,
        state.pressed && { opacity: 0.7 },
      ]}>
      {children}
    </Pressable>
  );
}
