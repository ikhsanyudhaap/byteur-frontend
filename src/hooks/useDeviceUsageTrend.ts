import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getDeviceUsageTrend, type TrendPoint } from '@/lib/historyDb';

// Pure SQLite read over whatever days useUsageHistory has already
// backfilled into daily_usage — same "no separate query needed" shape
// useMonthTotals already follows for the same table.
export function useDeviceUsageTrend(days: number) {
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
  }, [db, days]);

  return { points, loading };
}
