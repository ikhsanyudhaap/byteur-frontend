import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SQLiteDatabase } from 'expo-sqlite';

import { currentCycleStart } from '@/lib/billingCycle';
import { parseDate, startOfLocalDay } from '@/lib/historyDb';
import { sendAppLimitNotification, sendMobileLimitNotification, sendWifiLimitNotification } from '@/lib/notifications';
import { CYCLE_START_DAY_KEY, DEFAULT_CYCLE_START_DAY } from '@/constants/storageKeys';
import NetworkUsageReader from '@/modules/network-usage-reader';

// `scope` is 'mobile', 'wifi', or a package name — package names always
// contain a dot (e.g. "com.whatsapp"), so there's no collision risk with
// the two fixed macro scopes.
export const MOBILE_SCOPE = 'mobile';
export const WIFI_SCOPE = 'wifi';

export type DataLimit = {
  scope: string;
  limitBytes: number;
  lastWarnedCycleStart: string | null;
};

export async function getDataLimits(db: SQLiteDatabase): Promise<DataLimit[]> {
  const rows = await db.getAllAsync<{
    scope: string;
    limit_bytes: number;
    last_warned_cycle_start: string | null;
  }>('SELECT * FROM data_limits');
  return rows.map((r) => ({
    scope: r.scope,
    limitBytes: r.limit_bytes,
    lastWarnedCycleStart: r.last_warned_cycle_start,
  }));
}

// Resets `last_warned_cycle_start` only when `limitBytes` actually changes
// from what was already stored, not on every save — re-saving the exact
// same value (e.g. the input re-committing on an unrelated blur) shouldn't
// re-arm a notification that already fired this cycle. Confirmed real:
// repeatedly re-entering the same limit while testing fired a duplicate
// "limit reached" notification each time, since the old unconditional
// reset couldn't tell "changed" from "saved again unchanged." A genuinely
// *changed* limit still resets immediately — per m8's own edge case, it
// should be re-evaluated fresh against the new value, not silently inherit
// the old value's "already warned" state — `checkAllDataLimits` should be
// called again right after this either way, not left to wait for the next
// scheduled check.
export async function setDataLimit(db: SQLiteDatabase, scope: string, limitBytes: number): Promise<void> {
  await db.runAsync(
    `INSERT INTO data_limits (scope, limit_bytes, last_warned_cycle_start)
     VALUES (?, ?, NULL)
     ON CONFLICT(scope) DO UPDATE SET
       limit_bytes = excluded.limit_bytes,
       last_warned_cycle_start = CASE
         WHEN data_limits.limit_bytes = excluded.limit_bytes THEN data_limits.last_warned_cycle_start
         ELSE NULL
       END`,
    scope,
    limitBytes,
  );
}

export async function removeDataLimit(db: SQLiteDatabase, scope: string): Promise<void> {
  await db.runAsync('DELETE FROM data_limits WHERE scope = ?', scope);
}

async function markWarned(db: SQLiteDatabase, scope: string, cycleStart: string): Promise<void> {
  await db.runAsync('UPDATE data_limits SET last_warned_cycle_start = ? WHERE scope = ?', cycleStart, scope);
}

// The one shared check both the foreground path (Home, on focus) and the
// background task call — a limit only ever gets checked here, in one place,
// so there's no risk of the two paths drifting out of sync or double-
// notifying for the same crossing (both would see the same already-updated
// `last_warned_cycle_start` after whichever one runs first).
export async function checkAllDataLimits(db: SQLiteDatabase): Promise<void> {
  const limits = await getDataLimits(db);
  if (limits.length === 0) return;

  const cycleStartDayStr = await AsyncStorage.getItem(CYCLE_START_DAY_KEY);
  const cycleStartDay = cycleStartDayStr ? Number(cycleStartDayStr) : DEFAULT_CYCLE_START_DAY;
  const now = new Date();
  const cycleStart = currentCycleStart(cycleStartDay, now);
  const cycleStartMillis = startOfLocalDay(parseDate(cycleStart));
  const nowMillis = now.getTime();

  const macroLimits = limits.filter((l) => l.scope === MOBILE_SCOPE || l.scope === WIFI_SCOPE);
  const appLimits = limits.filter((l) => l.scope !== MOBILE_SCOPE && l.scope !== WIFI_SCOPE);

  const alreadyWarned = (limit: DataLimit) => limit.lastWarnedCycleStart === cycleStart;

  if (macroLimits.length > 0) {
    const totals = await NetworkUsageReader.getTotalsForRange(cycleStartMillis, nowMillis);
    const mobileUsed = totals.mobileRxBytes + totals.mobileTxBytes;
    const wifiUsed = totals.wifiRxBytes + totals.wifiTxBytes;
    for (const limit of macroLimits) {
      if (alreadyWarned(limit)) continue;
      const used = limit.scope === MOBILE_SCOPE ? mobileUsed : wifiUsed;
      if (used <= limit.limitBytes) continue;
      if (limit.scope === MOBILE_SCOPE) await sendMobileLimitNotification();
      else await sendWifiLimitNotification();
      await markWarned(db, limit.scope, cycleStart);
    }
  }

  if (appLimits.length > 0) {
    const apps = await NetworkUsageReader.getPerAppUsageForRange(cycleStartMillis, nowMillis);
    const byPackage = new Map(apps.map((app) => [app.packageName, app]));
    for (const limit of appLimits) {
      if (alreadyWarned(limit)) continue;
      const app = byPackage.get(limit.scope);
      if (!app) continue;
      const used = app.mobileForegroundBytes + app.mobileBackgroundBytes;
      if (used <= limit.limitBytes) continue;
      await sendAppLimitNotification(app.appLabel);
      await markWarned(db, limit.scope, cycleStart);
    }
  }
}
