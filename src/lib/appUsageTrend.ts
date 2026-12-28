import type { SQLiteDatabase } from 'expo-sqlite';

import { getAppUsageTrend, parseDate, startOfLocalDay, type TrendPoint } from '@/lib/historyDb';
import NetworkUsageReader from '@/modules/network-usage-reader';

const HOUR_MS = 60 * 60 * 1000;

// Android answers for every app at once, so a finished day is asked for once per launch and then
// serves every app opened after it. Keyed by the day's start and end, so a new time zone asks again.
const finishedDays = new Map<string, Map<string, number>>();

async function bytesByApp(date: string): Promise<Map<string, number>> {
  const day = parseDate(date);
  const start = startOfLocalDay(day);
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
  const now = Date.now();
  const key = `${start}-${end}`;
  const cached = finishedDays.get(key);
  if (cached) return cached;

  const apps = await NetworkUsageReader.getPerAppUsageForRange(start, Math.min(end, now));
  const bytes = new Map(
    apps.map((app) => [
      app.packageName,
      app.mobileForegroundBytes + app.mobileBackgroundBytes + app.wifiForegroundBytes + app.wifiBackgroundBytes,
    ]),
  );
  // Android keeps per-app usage in 2-hour blocks, so a day only settles 2 hours after it ends.
  // An empty answer can be a failed query, so that is never kept.
  if (bytes.size > 0 && now >= end + 2 * HOUR_MS) finishedDays.set(key, bytes);
  return bytes;
}

/** One app's mobile data and Wi-Fi per day, oldest first, today last. */
export async function fetchAppUsageTrend(
  db: SQLiteDatabase,
  packageName: string,
  days: number,
): Promise<TrendPoint[]> {
  const saved = await getAppUsageTrend(db, packageName, days);
  return Promise.all(
    saved.map(async (point) => {
      const live = await bytesByApp(point.date);
      return live.size > 0 ? { date: point.date, bytes: live.get(packageName) ?? 0 } : point;
    }),
  );
}
