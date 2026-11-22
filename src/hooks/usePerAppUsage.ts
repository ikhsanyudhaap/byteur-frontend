import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import {
  formatDate,
  monthMillisRange,
  parseDate,
  rangeMillisRange,
  recordSeenApps,
  startOfLocalDay,
  upsertDailyAppUsage,
} from '@/lib/historyDb';
import NetworkUsageReader from '@/modules/network-usage-reader';
import type { PerAppUsage, SensitivePermission } from '@/modules/network-usage-reader';

const DAY_MS = 24 * 60 * 60 * 1000;

// A plain usage-threshold heuristic, not a verdict — m4's security note:
// badge copy must never claim "malware"/"spyware detected" since a
// threshold can't actually diagnose that; it only prompts the user to
// look closer. 25MB floor avoids flagging apps with routine background
// noise (push/sync traffic for an idle app easily clears 10MB, let alone a
// 1MB floor, at a 3x ratio) even if, proportionally, all of it is
// "background."
const BACKGROUND_MIN_BYTES = 25 * 1024 * 1024;
const BACKGROUND_RATIO_THRESHOLD = 3;

export type FlagKind = 'none' | 'mobile' | 'wifi' | 'both';

export type PerAppRow = PerAppUsage & {
  mobileTotalBytes: number;
  wifiTotalBytes: number;
  totalBytes: number;
  flag: FlagKind;
  // "New" only ever means something for the live/today view — see m6's own
  // first-run note below. Always false for a historical date/month/range
  // query, since re-seeding seen_apps against a past period's app list
  // would say nothing real about when an app actually first appeared.
  isNew: boolean;
  // Only fetched for a flagged row (flag !== 'none') — an unflagged app
  // never triggers the permission lookup, keeping the common case as cheap
  // as it was before m6.
  permissions: SensitivePermission[];
};

// Takes raw date/month/range strings (or none of them, for "today") rather
// than a resolved millis range — resolving "today" means calling
// `new Date()`, which must happen inside the effect, not the render body,
// or React Compiler's purity check flags it (render must stay
// deterministic). A month or custom range needs no separate day-bucketed
// backfill the way History's own totals do — NetworkStatsManager answers an
// arbitrary range query directly, so these are just wider versions of the
// same getPerAppUsageForRange call "today" already makes.
export function usePerAppUsage(
  options: { date?: string; month?: string; from?: string; to?: string } = {},
) {
  const { date, month, from, to } = options;
  const db = useSQLiteContext();
  const [rows, setRows] = useState<PerAppRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const isLiveToday = !date && !month && !(from && to);

    (async () => {
      setLoading(true);
      let startMillis: number;
      let endMillis: number;
      if (date) {
        startMillis = startOfLocalDay(parseDate(date));
        endMillis = startMillis + DAY_MS;
      } else if (month) {
        ({ startMillis, endMillis } = monthMillisRange(month, new Date()));
      } else if (from && to) {
        ({ startMillis, endMillis } = rangeMillisRange(from, to, new Date()));
      } else {
        startMillis = startOfLocalDay(new Date());
        endMillis = Date.now();
      }
      const apps = await NetworkUsageReader.getPerAppUsageForRange(startMillis, endMillis);
      if (cancelled) return;

      // Scoped to the live/today view only — see PerAppRow's own comment on
      // `isNew` for why a historical query never seeds or consults this.
      const newPackages = isLiveToday
        ? await recordSeenApps(db, apps.map((app) => app.packageName), formatDate(new Date()))
        : new Set<string>();
      if (cancelled) return;

      // m7: persist today's/this-day's per-app totals for the trend chart —
      // only for a single-day view (live today, or an explicit historical
      // `date`), never month/range, which have nothing meaningful to
      // attribute to one specific day. Piggybacks on this same fetch rather
      // than a new background job.
      if (isLiveToday || date) {
        await upsertDailyAppUsage(
          db,
          isLiveToday ? formatDate(new Date()) : date!,
          apps.map((app) => ({
            packageName: app.packageName,
            mobileBytes: app.mobileForegroundBytes + app.mobileBackgroundBytes,
            wifiBytes: app.wifiForegroundBytes + app.wifiBackgroundBytes,
          })),
        );
        if (cancelled) return;
      }

      const computed = apps
        .map((app): PerAppRow => {
          const mobileTotalBytes = app.mobileForegroundBytes + app.mobileBackgroundBytes;
          const wifiTotalBytes = app.wifiForegroundBytes + app.wifiBackgroundBytes;
          // Checked per channel, not combined — an app that is all-Wi-Fi
          // shouldn't borrow headroom from its (near-zero) mobile usage to
          // clear the floor, and vice versa; each channel must earn its own
          // flag.
          const mobileFlagged =
            app.mobileBackgroundBytes > BACKGROUND_MIN_BYTES &&
            app.mobileBackgroundBytes > app.mobileForegroundBytes * BACKGROUND_RATIO_THRESHOLD;
          const wifiFlagged =
            app.wifiBackgroundBytes > BACKGROUND_MIN_BYTES &&
            app.wifiBackgroundBytes > app.wifiForegroundBytes * BACKGROUND_RATIO_THRESHOLD;
          const flag: FlagKind =
            mobileFlagged && wifiFlagged
              ? 'both'
              : mobileFlagged
                ? 'mobile'
                : wifiFlagged
                  ? 'wifi'
                  : 'none';
          const permissions =
            flag === 'none' ? [] : NetworkUsageReader.getSensitivePermissions(app.packageName);
          return {
            ...app,
            mobileTotalBytes,
            wifiTotalBytes,
            totalBytes: mobileTotalBytes + wifiTotalBytes,
            flag,
            isNew: newPackages.has(app.packageName),
            permissions,
          };
        })
        .filter((app) => app.totalBytes > 0)
        .sort((a, b) => b.totalBytes - a.totalBytes);

      setRows(computed);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [date, month, from, to, db]);

  return { rows, loading };
}
