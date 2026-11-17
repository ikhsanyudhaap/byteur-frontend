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
