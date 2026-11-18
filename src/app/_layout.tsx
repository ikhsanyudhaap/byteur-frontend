import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as RouterThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import { SQLiteProvider } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { I18nProvider } from '@/i18n/I18nContext';
import { HISTORY_DB_NAME, migrateHistoryDb } from '@/lib/historyDb';

SplashScreen.preventAutoHideAsync();

// (tabs) holds Home/History/Settings; per-app is pushed on top of them
// (and hides the tab bar) — m4's shared breakdown screen, reachable from
// both Home ("today") and History (the selected day).
function RootStack() {
  const { scheme } = useAppTheme();
  return (
    <RouterThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="per-app" />
      </Stack>
    </RouterThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Keep the splash screen up rather than flashing default system-font text
  // for a frame before Inter loads.
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SQLiteProvider databaseName={HISTORY_DB_NAME} onInit={migrateHistoryDb}>
      <ThemeProvider>
        <I18nProvider>
          <RootStack />
        </I18nProvider>
      </ThemeProvider>
    </SQLiteProvider>
  );
}
