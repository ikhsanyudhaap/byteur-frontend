import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  Colors,
  type GradientVariantKey,
  GradientVariants,
} from '@/constants/theme';

type ColorSchemePreference = 'light' | 'dark' | 'system';

const COLOR_SCHEME_KEY = 'byteur.colorSchemePreference';
const GRADIENT_VARIANT_KEY = 'byteur.gradientVariant';
const DEFAULT_GRADIENT_VARIANT: GradientVariantKey = 'ocean';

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

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme() ?? 'light';
  const [colorSchemePreference, setColorSchemePreferenceState] =
    useState<ColorSchemePreference>('system');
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
      }
      if (storedVariant && storedVariant in GradientVariants) {
        setGradientVariantState(storedVariant as GradientVariantKey);
      }
    })();
  }, []);

  const setColorSchemePreference = (preference: ColorSchemePreference) => {
    setColorSchemePreferenceState(preference);
    AsyncStorage.setItem(COLOR_SCHEME_KEY, preference);
  };

  const setGradientVariant = (variant: GradientVariantKey) => {
    setGradientVariantState(variant);
    AsyncStorage.setItem(GRADIENT_VARIANT_KEY, variant);
  };

  const scheme: 'light' | 'dark' =
    colorSchemePreference === 'system' ? systemScheme : colorSchemePreference;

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
