import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';

import {
  Colors,
  type GradientVariantKey,
  GradientVariants,
} from '@/constants/theme';
import {
  COLOR_SCHEME_KEY,
  DEFAULT_GRADIENT_VARIANT,
  GRADIENT_VARIANT_KEY,
} from '@/constants/storageKeys';
import { refreshAllWidgets } from '@/widgets/refreshWidgets';

type ColorSchemePreference = 'light' | 'dark' | 'system';

type ColorTokens = { [K in keyof (typeof Colors)['light']]: string };

type ThemeContextValue = {
  scheme: 'light' | 'dark';
  colorSchemePreference: ColorSchemePreference;
  setColorSchemePreference: (preference: ColorSchemePreference) => void;
  gradientVariant: GradientVariantKey;
  setGradientVariant: (variant: GradientVariantKey) => void;
  colors: ColorTokens;
  gradientColors: readonly [string, string];
};

// Android's own dialogs (the date picker) follow the app's native night mode,
// not this context, so the preference has to be passed on.
function applyNativeScheme(preference: ColorSchemePreference) {
  Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme() ?? 'light';
  const [colorSchemePreference, setColorSchemePreferenceState] =
    useState<ColorSchemePreference>('light');
  const [gradientVariant, setGradientVariantState] = useState<GradientVariantKey>(
    DEFAULT_GRADIENT_VARIANT,
  );

  useEffect(() => {
    (async () => {
      const [storedPreference, storedVariant] = await Promise.all([
        AsyncStorage.getItem(COLOR_SCHEME_KEY),
        AsyncStorage.getItem(GRADIENT_VARIANT_KEY),
      ]);
      if (
        storedPreference === 'light' ||
        storedPreference === 'dark' ||
        storedPreference === 'system'
      ) {
        setColorSchemePreferenceState(storedPreference);
        applyNativeScheme(storedPreference);
      } else {
        applyNativeScheme('light');
      }
      if (storedVariant && storedVariant in GradientVariants) {
        setGradientVariantState(storedVariant as GradientVariantKey);
      }
    })();
  }, []);

  const setColorSchemePreference = (preference: ColorSchemePreference) => {
    setColorSchemePreferenceState(preference);
    applyNativeScheme(preference);
    AsyncStorage.setItem(COLOR_SCHEME_KEY, preference);
  };

  const setGradientVariant = (variant: GradientVariantKey) => {
    setGradientVariantState(variant);
    AsyncStorage.setItem(GRADIENT_VARIANT_KEY, variant);
    // Without this the widget would keep showing the old gradient until its
    // next OS-scheduled refresh (up to 30 min) or a manual tap — pushing an
    // update here is what actually makes "widget respects the selected
    // gradient theme" (m3's acceptance criterion) true immediately. Covers
    // all three widget sizes, not just one.
    refreshAllWidgets();
  };

  const scheme: 'light' | 'dark' =
    colorSchemePreference === 'system' ? systemScheme : colorSchemePreference;

  // Android draws its native window background in the gap during screen
  // transitions (e.g. the per-app push/pop slide) — without this it stays
  // whatever color the Activity booted with (follows the system's own
  // dark/light mode via app.json's `userInterfaceStyle: "automatic"`,
  // independent of this app's own JS-level theme), so a user whose device
  // is in system dark mode while the app renders its light default saw a
  // black flash behind every transition. Keep it in sync with the resolved
  // theme; harmless no-op on iOS/web. Same fix as CalcEI's/CuanDesk's
  // ThemeContext.tsx — `expo-system-ui` was already a dependency here (an
  // Expo SDK default), just never actually called.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(Colors[scheme].background);
  }, [scheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      scheme,
      colorSchemePreference,
      setColorSchemePreference,
      gradientVariant,
      setGradientVariant,
      colors: Colors[scheme],
      gradientColors: GradientVariants[gradientVariant].colors,
    }),
    [scheme, colorSchemePreference, gradientVariant],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }
  return context;
}
