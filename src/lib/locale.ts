import AsyncStorage from '@react-native-async-storage/async-storage';

import { LOCALE_KEY } from '@/constants/storageKeys';
import type { Locale } from '@/i18n/translations';

// Shared by notifications.ts and digest.ts — both run outside any React
// tree at least some of the time (the background task has no
// I18nProvider), so both read the saved locale straight from AsyncStorage
// rather than through useI18n(). Was duplicated byte-for-byte in both
// files before this extraction (confirmed real in code review) — a future
// change to the fallback rule (e.g. deriving a default from device locale)
// applied to one copy and not the other would have silently made limit and
// digest notifications disagree on language.
export async function getLocale(): Promise<Locale> {
  const stored = await AsyncStorage.getItem(LOCALE_KEY);
  return stored === 'id' ? 'id' : 'en';
}
