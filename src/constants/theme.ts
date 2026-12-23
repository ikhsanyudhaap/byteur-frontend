/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Surface hierarchy ported from CalcEI's theme (its light/dark pattern is
// already dialed in): the main screen background is a dim base layer, and
// cards/the bottom bar sit on a visually distinct "elevated" surface that
// pops forward from it — in light mode that means crisp white popping off
// a dim off-white base (not a gray card sitting on pure white, which is
// backwards), in dark mode a lighter near-black popping off a near-black
// base. Kept our cool blue-gray hue instead of CalcEI's warm neutral.
export const Colors = {
  light: {
    text: '#0B1220',
    background: '#F3F4F7',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#FFFFFF',
    textSecondary: '#60646C',
    border: '#E4E6EC',
  },
  dark: {
    text: '#F5F7FA',
    background: '#0B0E14',
    backgroundElement: '#1B212C',
    backgroundSelected: '#1B212C',
    textSecondary: '#9AA3B2',
    border: '#262B38',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/**
 * Gradient variants for the "theme options with gradient variants" requirement.
 * Each variant pairs a start/end color used for headers, the live-usage ring,
 * and the Android widget background — kept separate from Colors above since
 * the gradient is an accent layer on top of light/dark, not a replacement.
 */
export const GradientVariants = {
  // Listed first — the default variant (DEFAULT_GRADIENT_VARIANT,
  // storageKeys.ts), so it's also the first option shown in Settings'
  // gradient grid (Object.keys insertion order, settings.tsx).
  electric: { label: 'Electric', colors: ['#C026D3', '#06B6D4'] as const },
  ocean: { label: 'Ocean', colors: ['#0EA5E9', '#22D3EE'] as const },
  aurora: { label: 'Aurora', colors: ['#7C3AED', '#22D3EE'] as const },
  sunset: { label: 'Sunset', colors: ['#F97316', '#EC4899'] as const },
  mint: { label: 'Mint', colors: ['#10B981', '#84CC16'] as const },
  nebula: { label: 'Nebula', colors: ['#6D28D9', '#DB2777'] as const },
  crimson: { label: 'Crimson', colors: ['#DC2626', '#F59E0B'] as const },
  midnight: { label: 'Midnight', colors: ['#3730A3', '#2563EB'] as const },
  emerald: { label: 'Emerald', colors: ['#047857', '#2DD4BF'] as const },
  solar: { label: 'Solar', colors: ['#B45309', '#DC2626'] as const },
} as const;

export type GradientVariantKey = keyof typeof GradientVariants;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
// Shared by every screen's header so titles don't shift between screens:
// History's 40dp export button, the header's padding and its 1dp divider.
export const HeaderMinHeight = 40 + Spacing.three * 2 + 1;

// Ported from CalcEI's `cardShadow` (src/theme/theme.ts) — same values,
// Android-only since this app is. Shared here, not redefined per screen,
// so every card keeps the exact same depth. Most visible in light mode
// (a white card on the dim `#F3F4F7` base, same "elevated surface" relation
// CalcEI's own light theme uses) — in dark mode a black shadow against an
// already-near-black background reads far more subtly, which is expected,
// not a sign it's missing.
export const CardShadow = Platform.select({
  android: { elevation: 3 },
}) ?? {};
