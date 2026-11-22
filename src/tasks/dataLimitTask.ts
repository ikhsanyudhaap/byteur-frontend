import * as BackgroundTask from 'expo-background-task';
import { openDatabaseAsync } from 'expo-sqlite';
import * as TaskManager from 'expo-task-manager';

import { checkAllDataLimits } from '@/lib/dataLimits';
import { HISTORY_DB_NAME, migrateHistoryDb } from '@/lib/historyDb';
import { registerNotificationHandler } from '@/lib/notifications';

export const DATA_LIMIT_TASK = 'byteur-data-limit-check';

// Must run in the global scope (per expo-background-task's own docs) — this
// file is imported once, for its side effect, from _layout.tsx's top level,
// not from inside a component. The background task runs in its own headless
// JS context with no SQLiteProvider/React tree, so it opens the same
// on-disk database by filename directly rather than using useSQLiteContext.
TaskManager.defineTask(DATA_LIMIT_TASK, async () => {
  try {
    registerNotificationHandler();
    const db = await openDatabaseAsync(HISTORY_DB_NAME);
    // Defensive, not expected to ever matter in practice — this task is
    // only ever registered after the user has already set a limit from
    // Settings, by which point the real app has already run this same
    // migration at least once. Cheap and idempotent (CREATE TABLE IF NOT
    // EXISTS) either way.
    await migrateHistoryDb(db);
    await checkAllDataLimits(db);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerDataLimitTask(minimumIntervalMinutes: number): Promise<void> {
  await BackgroundTask.registerTaskAsync(DATA_LIMIT_TASK, { minimumInterval: minimumIntervalMinutes });
}

export async function unregisterDataLimitTask(): Promise<void> {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(DATA_LIMIT_TASK);
  if (isRegistered) await BackgroundTask.unregisterTaskAsync(DATA_LIMIT_TASK);
}
