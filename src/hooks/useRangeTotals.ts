import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getRangeTotals } from '@/lib/historyDb';
import type { NetworkUsageTotals } from '@/modules/network-usage-reader';

const ZERO_TOTALS: NetworkUsageTotals = {
  mobileRxBytes: 0,
  mobileTxBytes: 0,
  wifiRxBytes: 0,
  wifiTxBytes: 0,
};

// Same shape as useMonthTotals — pure SQLite aggregation over
// useUsageHistory's already-backfilled daily_usage rows, no new native
// query. `from`/`to` are null until the user actually applies a custom
// range; the effect simply skips running in that case rather than
// setState-ing an idle result, and the idle value is derived at return
// time instead — avoids a setState-in-effect for a state that was never
// really "fetched." `refreshKey`: see useMonthTotals.
export function useRangeTotals(from: string | null, to: string | null, refreshKey: number) {
  const db = useSQLiteContext();
  const [fetchedTotals, setFetchedTotals] = useState<NetworkUsageTotals>(ZERO_TOTALS);
  const [loading, setLoading] = useState(false);
  const active = Boolean(from && to);

  useEffect(() => {
    if (!from || !to) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const next = await getRangeTotals(db, from, to);
      if (!cancelled) {
        setFetchedTotals(next);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [db, from, to, refreshKey]);

  return { totals: active ? fetchedTotals : ZERO_TOTALS, loading: active && loading };
}
