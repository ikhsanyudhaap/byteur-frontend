import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getMonthTotals } from '@/lib/historyDb';
import type { NetworkUsageTotals } from '@/modules/network-usage-reader';

const ZERO_TOTALS: NetworkUsageTotals = {
  mobileRxBytes: 0,
  mobileTxBytes: 0,
  wifiRxBytes: 0,
  wifiTxBytes: 0,
};

// Pure SQLite aggregation over whatever days useUsageHistory has already
// backfilled into daily_usage — no separate monthly backfill/native query
// needed, unlike per-app's month view (which queries NetworkStatsManager
// fresh for the whole range, since it was never day-bucketed to begin
// with).
export function useMonthTotals(monthKey: string) {
  const db = useSQLiteContext();
  const [totals, setTotals] = useState<NetworkUsageTotals>(ZERO_TOTALS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const next = await getMonthTotals(db, monthKey);
      if (!cancelled) {
        setTotals(next);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [db, monthKey]);

  return { totals, loading };
}
