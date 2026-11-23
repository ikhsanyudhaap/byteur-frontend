import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { openDatabaseAsync } from 'expo-sqlite';
import * as Sharing from 'expo-sharing';

import { HISTORY_DB_NAME, migrateHistoryDb } from '@/lib/historyDb';

// ByteUR's own design constraint — no server, no network call, ever — rules
// out the self-hosted "POST to our own backend" pattern CalcEI/CuanDesk use
// for crash reporting (see project_sentry_removed_self_hosted_errors in
// memory). This is the local-only equivalent: write to the same on-disk
// SQLite db everything else already uses, with a share action so the user
// can hand a crash report to the developer manually if they choose to —
// nothing is ever transmitted automatically.
//
// Opens the database directly (not useSQLiteContext) — this is called from
// the root ErrorBoundary, which renders in place of the whole app when
// something has already crashed, so it can't assume any React context
// (including SQLiteProvider) is still mounted and healthy.
export async function logCrash(error: Error): Promise<void> {
  try {
    const db = await openDatabaseAsync(HISTORY_DB_NAME);
    await migrateHistoryDb(db);
    await db.runAsync(
      'INSERT INTO crash_log (timestamp, message, stack, app_version) VALUES (?, ?, ?, ?)',
      new Date().toISOString(),
      error.message,
      error.stack ?? null,
      Constants.expoConfig?.version ?? 'unknown',
    );
  } catch {
    // Crash logging itself must never be the reason the error screen fails
    // too — fire-and-forget, same as every other notification/background
    // write in this app that must not compound a failure.
  }
}

// Shares just the crash currently on screen — the most useful moment for
// it, and avoids needing a separate "view past crash log" screen for a
// first pass (the log table still accumulates every entry, in case that's
// wanted later).
export async function shareCrash(error: Error): Promise<void> {
  const text = [
    `ByteUR crash — ${new Date().toISOString()}`,
    `App version: ${Constants.expoConfig?.version ?? 'unknown'}`,
    `Message: ${error.message}`,
    '',
    error.stack ?? '(no stack trace)',
  ].join('\n');

  const file = new File(Paths.cache, `byteur-crash-${Date.now()}.txt`);
  file.create();
  await file.write(text);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: 'Share Crash Report' });
  }
}
