import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import {
  BACKGROUND_CHECK_INTERVAL_KEY,
  CYCLE_START_DAY_KEY,
  DEFAULT_BACKGROUND_CHECK_INTERVAL,
  DEFAULT_CYCLE_START_DAY,
  DEFAULT_DIGEST_FREQUENCY,
  DIGEST_FREQUENCY_KEY,
  type DigestFrequency,
} from '@/constants/storageKeys';
import {
  checkAllDataLimits,
  getDataLimits,
  MOBILE_SCOPE,
  removeDataLimit,
  setDataLimit,
  shouldRunBackgroundTask,
  WIFI_SCOPE,
} from '@/lib/dataLimits';
import { requestNotificationPermission } from '@/lib/notifications';
import { registerBackgroundCheckTask, unregisterBackgroundCheckTask } from '@/tasks/backgroundCheckTask';

// Settings-facing state for m8/m9: the two macro limits (bytes or null =
// off), the billing-cycle start day, the background-check interval, and the
// digest frequency — all of it shares the one background task (see
// backgroundCheckTask.ts's own comment on why), so every setter here that
// changes whether *anything* needs background checking re-syncs that one
// task's registration. Per-app (micro) limits aren't surfaced here yet —
// see m8-data-limits-and-alerts.md's own Status note on what shipped this
// round vs what's deferred.
export function useDataLimitsSettings() {
  const db = useSQLiteContext();
  const [mobileLimitBytes, setMobileLimitBytes] = useState<number | null>(null);
  const [wifiLimitBytes, setWifiLimitBytes] = useState<number | null>(null);
  const [cycleStartDay, setCycleStartDayState] = useState(DEFAULT_CYCLE_START_DAY);
  const [backgroundIntervalMinutes, setBackgroundIntervalState] = useState(DEFAULT_BACKGROUND_CHECK_INTERVAL);
  const [digestFrequency, setDigestFrequencyState] = useState<DigestFrequency>(DEFAULT_DIGEST_FREQUENCY);

  const reloadLimits = useCallback(async () => {
    const limits = await getDataLimits(db);
    setMobileLimitBytes(limits.find((l) => l.scope === MOBILE_SCOPE)?.limitBytes ?? null);
    setWifiLimitBytes(limits.find((l) => l.scope === WIFI_SCOPE)?.limitBytes ?? null);
    return limits;
  }, [db]);

  useEffect(() => {
    (async () => {
      const [storedDay, storedInterval, storedDigest] = await Promise.all([
        AsyncStorage.getItem(CYCLE_START_DAY_KEY),
        AsyncStorage.getItem(BACKGROUND_CHECK_INTERVAL_KEY),
        AsyncStorage.getItem(DIGEST_FREQUENCY_KEY),
      ]);
      if (storedDay) setCycleStartDayState(Number(storedDay));
      if (storedInterval) setBackgroundIntervalState(Number(storedInterval));
      if (storedDigest) setDigestFrequencyState(storedDigest as DigestFrequency);
      await reloadLimits();
    })();
  }, [reloadLimits]);

  // A background check is only worth scheduling if there's at least one
  // limit OR the digest is on — re-synced after every change to either, so
  // turning on the very first one (whichever it is) registers the task and
  // turning off the very last one unregisters it, keeping Android from
  // waking the app for nothing.
  const syncBackgroundTask = useCallback(
    async (shouldRun: boolean, intervalMinutes: number) => {
      if (shouldRun) await registerBackgroundCheckTask(intervalMinutes);
      else await unregisterBackgroundCheckTask();
    },
    [],
  );

  // null clears the limit entirely (empty/zero input in Settings) rather
  // than storing a meaningless zero-byte row.
  const saveMobileLimit = useCallback(
    async (bytes: number | null) => {
      if (bytes === null) await removeDataLimit(db, MOBILE_SCOPE);
      else {
        await requestNotificationPermission();
        await setDataLimit(db, MOBILE_SCOPE, bytes);
      }
      const limits = await reloadLimits();
      await syncBackgroundTask(shouldRunBackgroundTask(limits.length, digestFrequency), backgroundIntervalMinutes);
      // Re-evaluate immediately against the new value — see
      // setDataLimit's own comment on why this isn't left for the next
      // scheduled background check.
      await checkAllDataLimits(db);
    },
    [db, reloadLimits, syncBackgroundTask, backgroundIntervalMinutes, digestFrequency],
  );

  const saveWifiLimit = useCallback(
    async (bytes: number | null) => {
      if (bytes === null) await removeDataLimit(db, WIFI_SCOPE);
      else {
        await requestNotificationPermission();
        await setDataLimit(db, WIFI_SCOPE, bytes);
      }
      const limits = await reloadLimits();
      await syncBackgroundTask(shouldRunBackgroundTask(limits.length, digestFrequency), backgroundIntervalMinutes);
      await checkAllDataLimits(db);
    },
    [db, reloadLimits, syncBackgroundTask, backgroundIntervalMinutes, digestFrequency],
  );

  const setCycleStartDay = useCallback(
    async (day: number) => {
      setCycleStartDayState(day);
      await AsyncStorage.setItem(CYCLE_START_DAY_KEY, String(day));
      // The cycle boundary just moved — re-evaluate right away rather than
      // waiting for the next scheduled check, same reasoning a limit-value
      // change gets.
      await checkAllDataLimits(db);
    },
    [db],
  );

  const setBackgroundIntervalMinutes = useCallback(
    async (minutes: number) => {
      setBackgroundIntervalState(minutes);
      await AsyncStorage.setItem(BACKGROUND_CHECK_INTERVAL_KEY, String(minutes));
      const limits = await reloadLimits();
      await syncBackgroundTask(shouldRunBackgroundTask(limits.length, digestFrequency), minutes);
    },
    [reloadLimits, syncBackgroundTask, digestFrequency],
  );

  const setDigestFrequency = useCallback(
    async (frequency: DigestFrequency) => {
      setDigestFrequencyState(frequency);
      await AsyncStorage.setItem(DIGEST_FREQUENCY_KEY, frequency);
      if (frequency !== 'off') await requestNotificationPermission();
      const limits = await reloadLimits();
      await syncBackgroundTask(shouldRunBackgroundTask(limits.length, frequency), backgroundIntervalMinutes);
    },
    [reloadLimits, syncBackgroundTask, backgroundIntervalMinutes],
  );

  return {
    mobileLimitBytes,
    wifiLimitBytes,
    cycleStartDay,
    backgroundIntervalMinutes,
    digestFrequency,
    saveMobileLimit,
    saveWifiLimit,
    setCycleStartDay,
    setBackgroundIntervalMinutes,
    setDigestFrequency,
  };
}
