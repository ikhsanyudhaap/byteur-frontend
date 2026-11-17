import { DarkTheme, DefaultTheme, ThemeProvider as RouterThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import AppTabs from '@/components/app-tabs';
import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { I18nProvider } from '@/i18n/I18nContext';

SplashScreen.preventAutoHideAsync();

function RootTabs() {
  const { scheme } = useAppTheme();
  return (
    <RouterThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AppTabs />
    </RouterThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider>
      <I18nProvider>
        <RootTabs />
      </I18nProvider>
    </ThemeProvider>
  );
}
