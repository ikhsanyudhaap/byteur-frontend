/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0B1220',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    border: '#E2E4E9',
  },
  dark: {
    text: '#F5F7FA',
    background: '#0B0E14',
    backgroundElement: '#161A24',
    backgroundSelected: '#1F2430',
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
  ocean: { label: 'Ocean', colors: ['#0EA5E9', '#22D3EE'] as const },
  aurora: { label: 'Aurora', colors: ['#7C3AED', '#22D3EE'] as const },
  sunset: { label: 'Sunset', colors: ['#F97316', '#EC4899'] as const },
  mint: { label: 'Mint', colors: ['#10B981', '#84CC16'] as const },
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
