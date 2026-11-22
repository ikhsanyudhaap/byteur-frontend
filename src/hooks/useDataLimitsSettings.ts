import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import {
  BACKGROUND_CHECK_INTERVAL_KEY,
  CYCLE_START_DAY_KEY,
  DEFAULT_BACKGROUND_CHECK_INTERVAL,
  DEFAULT_CYCLE_START_DAY,
} from '@/constants/storageKeys';
import {
  checkAllDataLimits,
  getDataLimits,
  MOBILE_SCOPE,
  removeDataLimit,
  setDataLimit,
  WIFI_SCOPE,
} from '@/lib/dataLimits';
import { requestNotificationPermission } from '@/lib/notifications';
import { registerDataLimitTask, unregisterDataLimitTask } from '@/tasks/dataLimitTask';

// Settings-facing state for m8: the two macro limits (bytes or null = off),
// the billing-cycle start day, and the background-check interval. Per-app
// (micro) limits aren't surfaced here yet — see m8-data-limits-and-alerts.md's
// own Status note on what shipped this round vs what's deferred.
export function useDataLimitsSettings() {
  const db = useSQLiteContext();
  const [mobileLimitBytes, setMobileLimitBytes] = useState<number | null>(null);
  const [wifiLimitBytes, setWifiLimitBytes] = useState<number | null>(null);
  const [cycleStartDay, setCycleStartDayState] = useState(DEFAULT_CYCLE_START_DAY);
  const [backgroundIntervalMinutes, setBackgroundIntervalState] = useState(DEFAULT_BACKGROUND_CHECK_INTERVAL);

  const reloadLimits = useCallback(async () => {
    const limits = await getDataLimits(db);
    setMobileLimitBytes(limits.find((l) => l.scope === MOBILE_SCOPE)?.limitBytes ?? null);
    setWifiLimitBytes(limits.find((l) => l.scope === WIFI_SCOPE)?.limitBytes ?? null);
    return limits;
  }, [db]);

  useEffect(() => {
    (async () => {
      const [storedDay, storedInterval] = await Promise.all([
        AsyncStorage.getItem(CYCLE_START_DAY_KEY),
        AsyncStorage.getItem(BACKGROUND_CHECK_INTERVAL_KEY),
      ]);
      if (storedDay) setCycleStartDayState(Number(storedDay));
      if (storedInterval) setBackgroundIntervalState(Number(storedInterval));
      await reloadLimits();
    })();
  }, [reloadLimits]);

  // A background check is only worth scheduling if at least one limit
  // exists — re-synced after every limit change, not just on mount, so
  // adding the first limit registers the task and removing the last one
  // unregisters it, keeping Android from waking the app for nothing.
  const syncBackgroundTask = useCallback(
    async (limits: { scope: string }[], intervalMinutes: number) => {
      if (limits.length === 0) {
        await unregisterDataLimitTask();
      } else {
        await registerDataLimitTask(intervalMinutes);
      }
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
      await syncBackgroundTask(limits, backgroundIntervalMinutes);
      // Re-evaluate immediately against the new value — see
      // setDataLimit's own comment on why this isn't left for the next
      // scheduled background check.
      await checkAllDataLimits(db);
    },
    [db, reloadLimits, syncBackgroundTask, backgroundIntervalMinutes],
  );

  const saveWifiLimit = useCallback(
    async (bytes: number | null) => {
      if (bytes === null) await removeDataLimit(db, WIFI_SCOPE);
      else {
        await requestNotificationPermission();
        await setDataLimit(db, WIFI_SCOPE, bytes);
      }
      const limits = await reloadLimits();
      await syncBackgroundTask(limits, backgroundIntervalMinutes);
      await checkAllDataLimits(db);
    },
    [db, reloadLimits, syncBackgroundTask, backgroundIntervalMinutes],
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
      await syncBackgroundTask(limits, minutes);
    },
    [reloadLimits, syncBackgroundTask],
  );

  return {
    mobileLimitBytes,
    wifiLimitBytes,
    cycleStartDay,
    backgroundIntervalMinutes,
    saveMobileLimit,
    saveWifiLimit,
    setCycleStartDay,
    setBackgroundIntervalMinutes,
  };
}
