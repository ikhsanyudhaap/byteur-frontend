import type { GradientVariantKey } from './theme';

// Shared between ThemeContext/I18nContext (the normal React-tree readers)
// and the widget task handler (a separate headless JS context that reads
// the same AsyncStorage keys directly, with no provider tree available) —
// kept in one file so neither side can drift from the other's key names.
export const COLOR_SCHEME_KEY = 'byteur.colorSchemePreference';
export const GRADIENT_VARIANT_KEY = 'byteur.gradientVariant';
export const DEFAULT_GRADIENT_VARIANT: GradientVariantKey = 'electric';
export const LOCALE_KEY = 'byteur.locale';

// m8: both simple single-values shared app-wide, same AsyncStorage
// convention as the keys above rather than a SQLite row for just two values.
export const CYCLE_START_DAY_KEY = 'byteur.cycleStartDay';
export const DEFAULT_CYCLE_START_DAY = 1;
export const BACKGROUND_CHECK_INTERVAL_KEY = 'byteur.backgroundCheckIntervalMinutes';
export const DEFAULT_BACKGROUND_CHECK_INTERVAL = 30;

// m9: digest notification preference + when the last one was actually sent
// (so the background task, firing every BACKGROUND_CHECK_INTERVAL minutes,
// can tell "already sent today's/this week's digest" from "due").
export type DigestFrequency = 'off' | 'daily' | 'weekly';
export const DIGEST_FREQUENCY_KEY = 'byteur.digestFrequency';
export const DEFAULT_DIGEST_FREQUENCY: DigestFrequency = 'off';
export const LAST_DIGEST_SENT_KEY = 'byteur.lastDigestSentDate';

// Set once the last 30 days have been re-read from Android: versions up to
// 1.1.5 could store a day's total as it stood mid-day and never complete it.
export const HISTORY_REPAIRED_KEY = 'byteur.historyRepaired';
