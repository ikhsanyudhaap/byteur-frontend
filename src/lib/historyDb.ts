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
       wifi_tx_bytes = excluded.wifi_tx_bytes`,
    date,
    totals.mobileRxBytes,
    totals.mobileTxBytes,
    totals.wifiRxBytes,
    totals.wifiTxBytes,
  );
}
