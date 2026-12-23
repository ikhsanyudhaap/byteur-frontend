import type { SQLiteDatabase } from 'expo-sqlite';

import type { NetworkUsageTotals } from '@/modules/network-usage-reader';

export const HISTORY_DB_NAME = 'byteur-history.db';

// Aggregate-only (no per-app columns) — see m2-history-tracking.md for why
// per-app storage is deliberately deferred to m4 rather than built now.
export async function migrateHistoryDb(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS daily_usage (
      date TEXT PRIMARY KEY NOT NULL,
      mobile_rx_bytes REAL NOT NULL,
      mobile_tx_bytes REAL NOT NULL,
      wifi_rx_bytes REAL NOT NULL,
      wifi_tx_bytes REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS seen_apps (
      package_name TEXT PRIMARY KEY NOT NULL,
      first_seen_date TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS daily_app_usage (
      date TEXT NOT NULL,
      package_name TEXT NOT NULL,
      mobile_bytes REAL NOT NULL,
      wifi_bytes REAL NOT NULL,
      PRIMARY KEY (date, package_name)
    );
    CREATE TABLE IF NOT EXISTS data_limits (
      scope TEXT PRIMARY KEY NOT NULL,
      limit_bytes REAL NOT NULL,
      last_warned_cycle_start TEXT
    );
    CREATE TABLE IF NOT EXISTS crash_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      message TEXT NOT NULL,
      stack TEXT,
      app_version TEXT
    );
  `);
}

// Local-calendar date, not UTC — must match the native module's own
// local-midnight day boundaries (see NetworkUsageReaderModule.kt's
// getTodayTotals), or a day's totals would be queried against the wrong
// window on devices west/east of UTC.
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function startOfLocalDay(date: Date): number {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start.getTime();
}

export function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export async function getLastRecordedDate(db: SQLiteDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ date: string }>(
    'SELECT date FROM daily_usage ORDER BY date DESC LIMIT 1',
  );
  return row?.date ?? null;
}

export async function getAvailableDates(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ date: string }>(
    'SELECT date FROM daily_usage ORDER BY date DESC',
  );
  return rows.map((r) => r.date);
}

export async function getDayTotals(
  db: SQLiteDatabase,
  date: string,
): Promise<NetworkUsageTotals | null> {
  const row = await db.getFirstAsync<{
    mobile_rx_bytes: number;
    mobile_tx_bytes: number;
    wifi_rx_bytes: number;
    wifi_tx_bytes: number;
  }>('SELECT * FROM daily_usage WHERE date = ?', date);
  if (!row) return null;
  return {
    mobileRxBytes: row.mobile_rx_bytes,
    mobileTxBytes: row.mobile_tx_bytes,
    wifiRxBytes: row.wifi_rx_bytes,
    wifiTxBytes: row.wifi_tx_bytes,
  };
}

// 'YYYY-MM' — same zero-padded shape as formatDate's date string, so a
// LIKE match against it ('YYYY-MM-%') is safe without needing a separate
// range query.
export function formatMonth(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// Local-calendar month boundaries, capped at `now` rather than running past
// it into the future — querying a not-yet-elapsed range isn't wrong (it'd
// just return zeros), but it's needless native-query work for the current
// month specifically, and every other full month naturally ends before now.
export function monthMillisRange(monthKey: string, now: Date): { startMillis: number; endMillis: number } {
  const [year, month] = monthKey.split('-').map(Number);
  const startMillis = new Date(year, month - 1, 1).getTime();
  const nextMonthMillis = new Date(year, month, 1).getTime();
  const endMillis = Math.min(nextMonthMillis, now.getTime());
  return { startMillis, endMillis };
}

export async function getMonthTotals(db: SQLiteDatabase, monthKey: string): Promise<NetworkUsageTotals> {
  const row = await db.getFirstAsync<{
    mobile_rx_bytes: number | null;
    mobile_tx_bytes: number | null;
    wifi_rx_bytes: number | null;
    wifi_tx_bytes: number | null;
  }>(
    `SELECT SUM(mobile_rx_bytes) as mobile_rx_bytes, SUM(mobile_tx_bytes) as mobile_tx_bytes,
            SUM(wifi_rx_bytes) as wifi_rx_bytes, SUM(wifi_tx_bytes) as wifi_tx_bytes
     FROM daily_usage WHERE date LIKE ?`,
    `${monthKey}-%`,
  );
  return {
    mobileRxBytes: row?.mobile_rx_bytes ?? 0,
    mobileTxBytes: row?.mobile_tx_bytes ?? 0,
    wifiRxBytes: row?.wifi_rx_bytes ?? 0,
    wifiTxBytes: row?.wifi_tx_bytes ?? 0,
  };
}

// `to` is inclusive of the whole day, capped at `now` for the same reason
// monthMillisRange caps at `now` — a range reaching into the future just
// means fewer days actually have a row to sum, not an error.
export function rangeMillisRange(from: string, to: string, now: Date): { startMillis: number; endMillis: number } {
  const startMillis = startOfLocalDay(parseDate(from));
  const endMillis = Math.min(startOfLocalDay(parseDate(to)) + 24 * 60 * 60 * 1000, now.getTime());
  return { startMillis, endMillis };
}

export async function getRangeTotals(db: SQLiteDatabase, from: string, to: string): Promise<NetworkUsageTotals> {
  const row = await db.getFirstAsync<{
    mobile_rx_bytes: number | null;
    mobile_tx_bytes: number | null;
    wifi_rx_bytes: number | null;
    wifi_tx_bytes: number | null;
  }>(
    `SELECT SUM(mobile_rx_bytes) as mobile_rx_bytes, SUM(mobile_tx_bytes) as mobile_tx_bytes,
            SUM(wifi_rx_bytes) as wifi_rx_bytes, SUM(wifi_tx_bytes) as wifi_tx_bytes
     FROM daily_usage WHERE date >= ? AND date <= ?`,
    from,
    to,
  );
  return {
    mobileRxBytes: row?.mobile_rx_bytes ?? 0,
    mobileTxBytes: row?.mobile_tx_bytes ?? 0,
    wifiRxBytes: row?.wifi_rx_bytes ?? 0,
    wifiTxBytes: row?.wifi_tx_bytes ?? 0,
  };
}

// m6: records which packages ByteUR has ever seen usage from, and reports
// which ones in `packageNames` are genuinely new since the last call — used
// to show a "New" tag on App Usage without re-flagging the same app every
// time it's checked.
//
// First-run edge case: if the table is empty before this call, every
// package in `packageNames` is trivially "new" (ByteUR just started
// watching, not that the app itself is new) — bulk-seed the table with all
// of them but report zero as new. Only a call where the table already had
// *some* rows can produce a real "new" result.
export async function recordSeenApps(
  db: SQLiteDatabase,
  packageNames: string[],
  date: string,
): Promise<Set<string>> {
  if (packageNames.length === 0) return new Set();

  const countRow = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM seen_apps');
  const isFirstRun = (countRow?.count ?? 0) === 0;

  const placeholders = packageNames.map(() => '?').join(', ');
  const existingRows = await db.getAllAsync<{ package_name: string }>(
    `SELECT package_name FROM seen_apps WHERE package_name IN (${placeholders})`,
    ...packageNames,
  );
  const existing = new Set(existingRows.map((r) => r.package_name));
  const newPackages = packageNames.filter((pkg) => !existing.has(pkg));

  // Same batching reasoning as upsertDailyAppUsage below — on a first-ever
  // run, `newPackages` is every installed/used app at once, which would
  // otherwise be one commit per app.
  await db.withTransactionAsync(async () => {
    for (const pkg of newPackages) {
      await db.runAsync(
        'INSERT OR IGNORE INTO seen_apps (package_name, first_seen_date) VALUES (?, ?)',
        pkg,
        date,
      );
    }
  });

  return isFirstRun ? new Set() : new Set(newPackages);
}

// A day's usage only ever grows, so a lower total is never better data: it
// means the native query failed (it reports zeros) or Android has already
// dropped that day. The WHERE keeps the stored row in that case.
export async function upsertDayTotals(
  db: SQLiteDatabase,
  date: string,
  totals: NetworkUsageTotals,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO daily_usage (date, mobile_rx_bytes, mobile_tx_bytes, wifi_rx_bytes, wifi_tx_bytes)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       mobile_rx_bytes = excluded.mobile_rx_bytes,
       mobile_tx_bytes = excluded.mobile_tx_bytes,
       wifi_rx_bytes = excluded.wifi_rx_bytes,
       wifi_tx_bytes = excluded.wifi_tx_bytes
     WHERE excluded.mobile_rx_bytes + excluded.mobile_tx_bytes + excluded.wifi_rx_bytes + excluded.wifi_tx_bytes
        >= daily_usage.mobile_rx_bytes + daily_usage.mobile_tx_bytes + daily_usage.wifi_rx_bytes + daily_usage.wifi_tx_bytes`,
    date,
    totals.mobileRxBytes,
    totals.mobileTxBytes,
    totals.wifiRxBytes,
    totals.wifiTxBytes,
  );
}

// m7: one point in a trend chart — combined mobile+wifi bytes for one day.
// A day with no row (not installed yet, or genuinely zero usage) still gets
// an entry here with `bytes: 0`, so the chart renders a real zero-height bar
// instead of a gap that reads as missing data.
export type TrendPoint = { date: string; bytes: number };

// Same constant useUsageHistory.ts/usePerAppUsage.ts each already keep a
// local copy of — not exported/shared, consistent with that existing split.
const DAY_MS = 24 * 60 * 60 * 1000;

function lastNDates(n: number, today: Date): string[] {
  const dates: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    dates.push(formatDate(new Date(today.getTime() - i * DAY_MS)));
  }
  return dates;
}

// Device-total trend, reusing m2's existing `daily_usage` table — no new
// write path, that table is already kept current by `useUsageHistory`'s own
// backfill/today-upsert.
export async function getDeviceUsageTrend(db: SQLiteDatabase, days: number): Promise<TrendPoint[]> {
  const dates = lastNDates(days, new Date());
  const rows = await db.getAllAsync<{
    date: string;
    mobile_rx_bytes: number;
    mobile_tx_bytes: number;
    wifi_rx_bytes: number;
    wifi_tx_bytes: number;
  }>('SELECT * FROM daily_usage WHERE date >= ? AND date <= ?', dates[0], dates[dates.length - 1]);
  const byDate = new Map(
    rows.map((r) => [
      r.date,
      r.mobile_rx_bytes + r.mobile_tx_bytes + r.wifi_rx_bytes + r.wifi_tx_bytes,
    ]),
  );
  return dates.map((date) => ({ date, bytes: byDate.get(date) ?? 0 }));
}

// m7: per-app daily totals, written only when App Usage is opened for a
// single day (today, or a specific historical date) — piggybacks on that
// fetch rather than a new background job, so this table only ever grows
// for apps/days the user actually looked at. `ON CONFLICT` lets today's row
// be upserted repeatedly through the day as usage accrues, same pattern
// `upsertDayTotals` above already uses for the device-total table.
// Wrapped in one transaction, not N bare sequential round trips — a device
// with 100-200 installed/used apps otherwise means 100-200 individual
// commit/fsync cycles every single time App Usage is opened for "today."
// `withTransactionAsync` (not the exclusive variant) is enough here: the
// goal is batching this loop's own writes into one commit for speed, not
// isolating it from some other concurrent writer — this function is only
// ever called from usePerAppUsage.ts's own effect, never from more than
// one place at a time.
export async function upsertDailyAppUsage(
  db: SQLiteDatabase,
  date: string,
  apps: { packageName: string; mobileBytes: number; wifiBytes: number }[],
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const app of apps) {
      await db.runAsync(
        `INSERT INTO daily_app_usage (date, package_name, mobile_bytes, wifi_bytes)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(date, package_name) DO UPDATE SET
           mobile_bytes = excluded.mobile_bytes,
           wifi_bytes = excluded.wifi_bytes`,
        date,
        app.packageName,
        app.mobileBytes,
        app.wifiBytes,
      );
    }
  });
}

// Per-app trend — only has data for days App Usage was actually opened with
// that app visible (see `upsertDailyAppUsage`'s own comment); a gap just
// means the app wasn't checked that day, not that it used zero data.
export async function getAppUsageTrend(
  db: SQLiteDatabase,
  packageName: string,
  days: number,
): Promise<TrendPoint[]> {
  const dates = lastNDates(days, new Date());
  const rows = await db.getAllAsync<{ date: string; mobile_bytes: number; wifi_bytes: number }>(
    'SELECT date, mobile_bytes, wifi_bytes FROM daily_app_usage WHERE package_name = ? AND date >= ? AND date <= ?',
    packageName,
    dates[0],
    dates[dates.length - 1],
  );
  const byDate = new Map(rows.map((r) => [r.date, r.mobile_bytes + r.wifi_bytes]));
  return dates.map((date) => ({ date, bytes: byDate.get(date) ?? 0 }));
}
