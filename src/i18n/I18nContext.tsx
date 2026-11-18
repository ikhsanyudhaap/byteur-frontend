import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { LOCALE_KEY } from '@/constants/storageKeys';
import { refreshAllWidgets } from '@/widgets/refreshWidgets';

import { type Locale, translations } from './translations';

function get(path: string, locale: Locale): string {
  const parts = path.split('.');
  let node: any = translations[locale];
  for (const part of parts) {
    node = node?.[part];
  }
  return typeof node === 'string' ? node : path;
}

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (path: string) => string;
};

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

function detectDeviceLocale(): Locale {
  const deviceLanguageCode = Localization.getLocales()[0]?.languageCode;
  return deviceLanguageCode === 'id' ? 'id' : 'en';
}

export function I18nProvider({ children }: PropsWithChildren) {
  const [locale, setLocaleState] = useState<Locale>(detectDeviceLocale);

  useEffect(() => {
    (async () => {
      const stored = await AsyncStorage.getItem(LOCALE_KEY);
      if (stored === 'en' || stored === 'id') {
        setLocaleState(stored);
      }
    })();
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    AsyncStorage.setItem(LOCALE_KEY, next);
    // Same reasoning as the gradient-theme push in ThemeContext — without
    // this the widget's labels would stay in the old language until its
    // next OS-scheduled refresh or a manual tap. Covers all three widget
    // sizes, not just one.
    refreshAllWidgets();
  };

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (path: string) => get(path, locale),
    }),
    [locale],
  );

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}
