import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { checkAllDataLimits, getCurrentCycle, getDataLimits, removeDataLimit, setDataLimit } from '@/lib/dataLimits';
import { requestNotificationPermission } from '@/lib/notifications';
import NetworkUsageReader from '@/modules/network-usage-reader';
import { reconcileBackgroundCheckTask } from '@/tasks/backgroundCheckTask';

/** One app's mobile data limit, and how much it has used since the billing cycle started. */
export function useAppDataLimit(packageName: string) {
  const db = useSQLiteContext();
  const [state, setState] = useState<{ limitBytes: number | null; usedBytes: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [limits, { startMillis, endMillis }] = await Promise.all([getDataLimits(db), getCurrentCycle()]);
      const apps = await NetworkUsageReader.getPerAppUsageForRange(startMillis, endMillis);
      const app = apps.find((a) => a.packageName === packageName);
      if (cancelled) return;
      setState({
        limitBytes: limits.find((l) => l.scope === packageName)?.limitBytes ?? null,
        usedBytes: app ? app.mobileForegroundBytes + app.mobileBackgroundBytes : 0,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [db, packageName]);

  // null removes the limit.
  const saveLimit = async (bytes: number | null) => {
    if (bytes === null) {
      await removeDataLimit(db, packageName);
    } else {
      await requestNotificationPermission();
      await setDataLimit(db, packageName, bytes);
    }
    setState((prev) => prev && { ...prev, limitBytes: bytes });
    // The first limit starts the background check, removing the last one can stop it.
    await reconcileBackgroundCheckTask();
    await checkAllDataLimits(db);
  };

  return { limitBytes: state?.limitBytes ?? null, usedBytes: state?.usedBytes ?? 0, loading: state === null, saveLimit };
}
