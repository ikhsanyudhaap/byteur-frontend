import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_DIGEST_FREQUENCY,
  DIGEST_FREQUENCY_KEY,
  LAST_DIGEST_SENT_KEY,
  LOCALE_KEY,
  type DigestFrequency,
} from '@/constants/storageKeys';
import { type Locale, translations } from '@/i18n/translations';
import { formatDate, parseDate, startOfLocalDay } from '@/lib/historyDb';
import { sendDigestNotification } from '@/lib/notifications';
import NetworkUsageReader from '@/modules/network-usage-reader';
import { formatBytes } from '@/utils/formatBytes';

const DAY_MS = 24 * 60 * 60 * 1000;

async function getLocale(): Promise<Locale> {
  const stored = await AsyncStorage.getItem(LOCALE_KEY);
  return stored === 'id' ? 'id' : 'en';
}

// Daily: covers yesterday (a full elapsed day, not today's still-accruing
// partial one). Weekly: the 7 full days ending yesterday. Both windows
// start at a local-midnight boundary, same convention as every other
// range query in the app.
function digestWindow(frequency: 'daily' | 'weekly', now: Date): { startMillis: number; endMillis: number } {
  const endMillis = startOfLocalDay(now);
  const days = frequency === 'daily' ? 1 : 7;
  return { startMillis: endMillis - days * DAY_MS, endMillis };
}

// true if a digest hasn't been sent yet for the period `now` currently
// falls in — "today" hasn't had its daily digest yet, or this week hasn't
// had its weekly one. Comparing calendar dates/day-counts rather than a
// fixed millisecond interval, so a slightly-early or slightly-late
// background-task firing (the OS only guarantees a *minimum* delay, see
// backgroundCheckTask.ts) doesn't skip or double-fire a day.
function isDigestDue(frequency: DigestFrequency, lastSent: string | null, now: Date): boolean {
  if (frequency === 'off') return false;
  if (!lastSent) return true;
  const todayStr = formatDate(now);
  if (frequency === 'daily') return lastSent !== todayStr;
  // `parseDate`, not `new Date(string)` — a bare date-only string parses as
  // UTC midnight in JS, which drifts a day off true local midnight for any
  // timezone with a negative offset (confirmed pattern already fixed
  // elsewhere in this codebase, see historyDb.ts's own local-date helpers).
  const daysSinceLastSent = Math.floor((parseDate(todayStr).getTime() - parseDate(lastSent).getTime()) / DAY_MS);
  return daysSinceLastSent >= 7;
}

// The one function both the foreground path and the background task call —
// same shared-function shape as checkAllDataLimits, for the same reason
// (one place to change, no risk of the two paths double-firing).
export async function checkDigest(): Promise<void> {
  const [frequencyStr, lastSent] = await Promise.all([
    AsyncStorage.getItem(DIGEST_FREQUENCY_KEY),
    AsyncStorage.getItem(LAST_DIGEST_SENT_KEY),
  ]);
  const frequency = (frequencyStr as DigestFrequency | null) ?? DEFAULT_DIGEST_FREQUENCY;
  const now = new Date();
  if (!isDigestDue(frequency, lastSent, now)) return;

  const { startMillis, endMillis } = digestWindow(frequency as 'daily' | 'weekly', now);
  const [totals, apps] = await Promise.all([
    NetworkUsageReader.getTotalsForRange(startMillis, endMillis),
    NetworkUsageReader.getPerAppUsageForRange(startMillis, endMillis),
  ]);
  const totalBytes =
    totals.mobileRxBytes + totals.mobileTxBytes + totals.wifiRxBytes + totals.wifiTxBytes;
  const topApp = apps
    .map((app) => ({ appLabel: app.appLabel, backgroundBytes: app.mobileBackgroundBytes + app.wifiBackgroundBytes }))
    .sort((a, b) => b.backgroundBytes - a.backgroundBytes)
    .find((app) => app.backgroundBytes > 0);

  const locale = await getLocale();
  const t = translations[locale].digest;
  const title = frequency === 'daily' ? t.dailyTitle : t.weeklyTitle;
  const body = topApp
    ? `${t.totalPrefix} ${formatBytes(totalBytes)}\n${t.topAppPrefix} ${topApp.appLabel} (${formatBytes(topApp.backgroundBytes)})`
    : `${t.totalPrefix} ${formatBytes(totalBytes)}\n${t.noTopApp}`;

  await sendDigestNotification(title, body);
  await AsyncStorage.setItem(LAST_DIGEST_SENT_KEY, formatDate(now));
}
