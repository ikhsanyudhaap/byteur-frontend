import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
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
  // What percentage of the *other* apps in this same list have less
  // background usage than this one — pure local statistics over data
  // already fetched, no new query. `null` when there aren't enough apps in
  // the list for a percentile to mean anything (see MIN_APPS_FOR_PERCENTILE
  // below), or for an unflagged row (same scoping as `permissions` — this
  // framing only matters as context for an already-flagged app).
  backgroundPercentile: number | null;
};

// Below this many apps, "higher than N% of your apps" reads as a trivial/
// misleading stat (e.g. "100% of 1 other app") rather than a real signal.
const MIN_APPS_FOR_PERCENTILE = 5;

// Takes raw date/month/range strings (or none of them, for "today") rather
// than a resolved millis range — resolving "today" means calling
// `new Date()`, which must happen inside the effect, not the render body,
// or React Compiler's purity check flags it (render must stay
// deterministic). A month or custom range needs no separate day-bucketed
// backfill the way History's own totals do — NetworkStatsManager answers an
// arbitrary range query directly, so these are just wider versions of the
// same getPerAppUsageForRange call "today" already makes.
export type PerAppUsageOptions = { date?: string; month?: string; from?: string; to?: string };

// The hook's own query logic, factored out so a one-off caller (History's
// export, which needs this period's rows exactly once, on demand, not a
// live-updating subscription) can call it directly instead of mounting
// `usePerAppUsage` just to read `rows` out of it on the next render —
// mounting the hook would mean running this (including the per-flagged-app
// native permission lookups) on every period-filter change whether or not
// the user ever opens the export menu.
export async function fetchPerAppUsage(
  db: SQLiteDatabase,
  options: PerAppUsageOptions = {},
): Promise<PerAppRow[]> {
  const { date, month, from, to } = options;
  const isLiveToday = !date && !month && !(from && to);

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

  // Scoped to the live/today view only — see PerAppRow's own comment on
  // `isNew` for why a historical query never seeds or consults this.
  const newPackages = isLiveToday
    ? await recordSeenApps(db, apps.map((app) => app.packageName), formatDate(new Date()))
    : new Set<string>();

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
  }

  const withFlags = apps.map((app) => {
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
      mobileFlagged && wifiFlagged ? 'both' : mobileFlagged ? 'mobile' : wifiFlagged ? 'wifi' : 'none';
    return {
      app,
      mobileTotalBytes,
      wifiTotalBytes,
      flag,
      backgroundBytes: app.mobileBackgroundBytes + app.wifiBackgroundBytes,
    };
  });

  // Fetched in parallel for every flagged entry up front, not inline
  // inside the `.map()` below — `getSensitivePermissions` is a real
  // cross-process native call (see the Kotlin module's own comment),
  // so awaiting it one row at a time inside a loop would serialize N
  // Binder IPC round trips; `Promise.all` lets them overlap instead.
  const permissionsByPackage = new Map(
    await Promise.all(
      withFlags
        .filter((entry) => entry.flag !== 'none')
        .map(
          async (entry) =>
            [entry.app.packageName, await NetworkUsageReader.getSensitivePermissions(entry.app.packageName)] as const,
        ),
    ),
  );

  // Percentile needs the full set's background-byte distribution first,
  // so it's a second pass over `withFlags`, not computed inline above.
  const canComputePercentile = withFlags.length >= MIN_APPS_FOR_PERCENTILE;
  return withFlags
    .map((entry): PerAppRow => {
      const permissions = permissionsByPackage.get(entry.app.packageName) ?? [];
      // `<=`, not `<`, with an explicit self-exclusion — two apps tied
      // for the single worst background offender in the list is a real
      // case (e.g. both report zero foreground and the same background
      // total), and `<` alone would count neither as "higher than" the
      // other, showing a misleading "higher than 0% of your other
      // apps" for the very apps the stat is meant to call out. `other
      // !== entry` relies on these being the same object instances
      // `withFlags` already holds (reference equality), not a value
      // comparison, since two distinct non-tied apps can still share a
      // byte count without being "the same app."
      const backgroundPercentile =
        canComputePercentile && entry.flag !== 'none'
          ? Math.round(
              (withFlags.filter((other) => other !== entry && other.backgroundBytes <= entry.backgroundBytes)
                .length /
                (withFlags.length - 1)) *
                100,
            )
          : null;
      return {
        ...entry.app,
        mobileTotalBytes: entry.mobileTotalBytes,
        wifiTotalBytes: entry.wifiTotalBytes,
        totalBytes: entry.mobileTotalBytes + entry.wifiTotalBytes,
        flag: entry.flag,
        isNew: newPackages.has(entry.app.packageName),
        permissions,
        backgroundPercentile,
      };
    })
    .filter((app) => app.totalBytes > 0)
    .sort((a, b) => b.totalBytes - a.totalBytes);
}

export function usePerAppUsage(options: PerAppUsageOptions = {}) {
  const { date, month, from, to } = options;
  const db = useSQLiteContext();
  const [rows, setRows] = useState<PerAppRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const next = await fetchPerAppUsage(db, { date, month, from, to });
      if (!cancelled) {
        setRows(next);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [date, month, from, to, db]);

  return { rows, loading };
}
