import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

import { LOCALE_KEY } from '@/constants/storageKeys';
import type { Locale } from '@/i18n/translations';

// The app's language until the user picks one in Settings.
export function detectDeviceLocale(): Locale {
  return Localization.getLocales()[0]?.languageCode === 'id' ? 'id' : 'en';
}

// Shared by notifications.ts, digest.ts and widgetData.ts — all run outside any React
// tree at least some of the time (the background task has no
// I18nProvider), so they read the saved locale straight from AsyncStorage
// rather than through useI18n(). Was duplicated byte-for-byte in both
// files before this extraction (confirmed real in code review) — a future
// change to the fallback rule applied to one copy and not the other would have silently made limit and
// digest notifications disagree on language.
export async function getLocale(): Promise<Locale> {
  const stored = await AsyncStorage.getItem(LOCALE_KEY);
  return stored === 'id' || stored === 'en' ? stored : detectDeviceLocale();
}
