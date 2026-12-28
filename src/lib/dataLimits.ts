import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SQLiteDatabase } from 'expo-sqlite';

import { currentCycleStart } from '@/lib/billingCycle';
import { parseDate, startOfLocalDay } from '@/lib/historyDb';
import { sendAppLimitNotification, sendMobileLimitNotification, sendWifiLimitNotification } from '@/lib/notifications';
import { CYCLE_START_DAY_KEY, DEFAULT_CYCLE_START_DAY, type DigestFrequency } from '@/constants/storageKeys';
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

// One shared definition of "is there anything worth a periodic background
// check" — used both by useDataLimitsSettings.ts's own setters (re-synced
// after every save) and by backgroundCheckTask.ts's startup reconciliation
// (re-synced once per app launch, in case Android force-stopped the app and
// cancelled the periodic job without anything in Settings changing). Having
// this in one place means a future gating factor (e.g. per-app limits) only
// needs to change here, not at every call site separately.
export function shouldRunBackgroundTask(limitsCount: number, digestFrequency: DigestFrequency): boolean {
  return limitsCount > 0 || digestFrequency !== 'off';
}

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

// Atomically claims the right to warn for this scope/cycle — `changes > 0`
// means THIS call just flipped `last_warned_cycle_start` from "not this
// cycle" to `cycleStart`, so it (and only it) should send the notification.
// Needed because `checkAllDataLimits` runs from three independent,
// unsynchronized call sites (Home's focus effect, every Settings save, and
// the periodic background task on its own SQLite connection) — a plain
// read-then-later-write (the old `alreadyWarned` check + a separate
// `markWarned` call after sending) has a real gap between the read and the
// write where two callers can both see "not yet warned" and both send.
// Claiming *before* sending, via one atomic UPDATE, closes that gap — only
// the caller whose UPDATE actually changed a row gets to notify.
async function tryClaimWarning(db: SQLiteDatabase, scope: string, cycleStart: string): Promise<boolean> {
  const result = await db.runAsync(
    `UPDATE data_limits SET last_warned_cycle_start = ?
     WHERE scope = ? AND (last_warned_cycle_start IS NULL OR last_warned_cycle_start != ?)`,
    cycleStart,
    scope,
    cycleStart,
  );
  return result.changes > 0;
}

/** The billing cycle limits count from: its first day, and its range up to now. */
export async function getCurrentCycle(): Promise<{ cycleStart: string; startMillis: number; endMillis: number }> {
  const storedDay = await AsyncStorage.getItem(CYCLE_START_DAY_KEY);
  const now = new Date();
  const cycleStart = currentCycleStart(storedDay ? Number(storedDay) : DEFAULT_CYCLE_START_DAY, now);
  return { cycleStart, startMillis: startOfLocalDay(parseDate(cycleStart)), endMillis: now.getTime() };
}

// The one shared check both the foreground path (Home, on focus) and the
// background task call — a limit only ever gets checked here, in one place,
// so there's no risk of the two paths drifting out of sync or double-
// notifying for the same crossing (both would see the same already-updated
// `last_warned_cycle_start` after whichever one runs first).
export async function checkAllDataLimits(db: SQLiteDatabase): Promise<void> {
  const limits = await getDataLimits(db);
  if (limits.length === 0) return;

  const { cycleStart, startMillis: cycleStartMillis, endMillis: nowMillis } = await getCurrentCycle();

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
      if (!(await tryClaimWarning(db, limit.scope, cycleStart))) continue;
      if (limit.scope === MOBILE_SCOPE) await sendMobileLimitNotification();
      else await sendWifiLimitNotification();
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
      if (!(await tryClaimWarning(db, limit.scope, cycleStart))) continue;
      await sendAppLimitNotification(app.appLabel);
    }
  }
}
