import * as BackgroundTask from 'expo-background-task';
import { openDatabaseAsync } from 'expo-sqlite';
import * as TaskManager from 'expo-task-manager';

import { checkAllDataLimits } from '@/lib/dataLimits';
import { checkDigest } from '@/lib/digest';
import { HISTORY_DB_NAME, migrateHistoryDb } from '@/lib/historyDb';
import { registerNotificationHandler } from '@/lib/notifications';

export const BACKGROUND_CHECK_TASK = 'byteur-background-check';

// One task covers both m8's data-limit checks and m9's digest — not two
// separate registered tasks, because expo-background-task is backed by a
// single periodic WorkManager job per app on Android: registering a second
// task doesn't get it its own independent interval, "the last registered
// task sets the interval for all tasks" (confirmed in the library's own
// docs). A digest firing on whatever interval the limit-check feature has
// configured (or vice versa, if only the digest is enabled) is the correct
// behavior given that platform constraint, not a workaround for it.
//
// Must run in the global scope (per expo-background-task's own docs) — this
// file is imported once, for its side effect, from _layout.tsx's top level,
// not from inside a component. The background task runs in its own headless
// JS context with no SQLiteProvider/React tree, so it opens the same
// on-disk database by filename directly rather than using useSQLiteContext.
TaskManager.defineTask(BACKGROUND_CHECK_TASK, async () => {
  try {
    registerNotificationHandler();
    const db = await openDatabaseAsync(HISTORY_DB_NAME);
    // Defensive, not expected to ever matter in practice — this task is
    // only ever registered after the user has already set a limit or
    // turned on the digest from Settings, by which point the real app has
    // already run this same migration at least once. Cheap and idempotent
    // (CREATE TABLE IF NOT EXISTS) either way.
    await migrateHistoryDb(db);
    await checkAllDataLimits(db);
    await checkDigest();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBackgroundCheckTask(minimumIntervalMinutes: number): Promise<void> {
  await BackgroundTask.registerTaskAsync(BACKGROUND_CHECK_TASK, { minimumInterval: minimumIntervalMinutes });
}

export async function unregisterBackgroundCheckTask(): Promise<void> {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_CHECK_TASK);
  if (isRegistered) await BackgroundTask.unregisterTaskAsync(BACKGROUND_CHECK_TASK);
}
