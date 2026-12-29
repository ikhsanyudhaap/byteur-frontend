import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { fetchAppUsageTrend } from '@/lib/appUsageTrend';
import type { TrendPoint } from '@/lib/historyDb';

export function useAppUsageTrend(packageName: string, days: number) {
  const db = useSQLiteContext();
  const [result, setResult] = useState<{ days: number; points: TrendPoint[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const points = await fetchAppUsageTrend(db, packageName, days);
      if (!cancelled) setResult({ days, points });
    })();
    return () => {
      cancelled = true;
    };
  }, [db, packageName, days]);

  // Until the new window arrives, the old one's bars don't belong under its label.
  const loading = result?.days !== days;
  // `opening`: nothing has arrived yet, as opposed to switching between 7 and 30 days.
  return { points: loading ? [] : result.points, loading, opening: result === null };
}
