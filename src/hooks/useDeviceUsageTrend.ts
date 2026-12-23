import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getDeviceUsageTrend, type TrendPoint } from '@/lib/historyDb';

// Pure SQLite read over whatever days useUsageHistory has already
// backfilled into daily_usage — same "no separate query needed" shape
// useMonthTotals already follows for the same table.
//
// `refreshKey` isn't used in the query itself — it exists so a caller can
// force a re-fetch once `daily_usage` actually has rows. On a fresh
// install, this hook's own effect and useUsageHistory's backfill both fire
// around the same time with no ordering between them; without this, a
// first-ever History visit could read an empty table (nothing backfilled
// yet) and then never refetch, since `days` doesn't change on its own —
// confirmed real on-device (the chart only populated after manually
// tapping the 7/30-day toggle, which happens to trigger this effect's
// `days` dependency). Callers pass useUsageHistory's `dataVersion`, which
// changes every time the backfill or today's row has been written.
export function useDeviceUsageTrend(days: number, refreshKey: number) {
  const db = useSQLiteContext();
  const [points, setPoints] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const next = await getDeviceUsageTrend(db, days);
      if (!cancelled) {
        setPoints(next);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [db, days, refreshKey]);

  return { points, loading };
}
