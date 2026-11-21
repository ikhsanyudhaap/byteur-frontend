import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  formatDate,
  getAvailableDates,
  getDayTotals,
  getLastRecordedDate,
  startOfLocalDay,
  upsertDayTotals,
} from '@/lib/historyDb';
import NetworkUsageReader from '@/modules/network-usage-reader';
import type { NetworkUsageTotals } from '@/modules/network-usage-reader';

const DAY_MS = 24 * 60 * 60 * 1000;
// First-ever run has no "last recorded date" to anchor from — 7 days is
// enough for the day picker to be useful without pulling an arbitrarily
// large chunk of history on first launch. Also caps how far a long-absent
// reopen backfills, so a user returning after months doesn't trigger
// hundreds of sequential native queries (Android's own retention window
// would return zeros past it anyway — this bound is about query cost on
// our side, not working around a retention limit).
const MAX_BACKFILL_DAYS = 30;

const ZERO_TOTALS: NetworkUsageTotals = {
  mobileRxBytes: 0,
  mobileTxBytes: 0,
  wifiRxBytes: 0,
  wifiTxBytes: 0,
};

export function useUsageHistory() {
  const db = useSQLiteContext();
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTotals, setSelectedTotals] = useState<NetworkUsageTotals>(ZERO_TOTALS);
  const [hasAccess, setHasAccess] = useState(false);
  // True until the first focus's load (permission check + backfill) has
  // actually resolved. Without this, `availableDates.length === 0` is
  // indistinguishable from "backfill hasn't finished yet" — on a fresh
  // permission grant the sequential backfill loop below can take a real
  // moment, during which the screen would otherwise flash "No completed
  // days yet" before the real view replaces it. Left `false` for the rest
  // of the screen's life after that first resolve — later refocuses only
  // refresh already-known data, so there's nothing to gate.
  const [isLoading, setIsLoading] = useState(true);
  // The focus-effect below is memoized on [db, loadDay] only, so its
  // closure never gets recreated when selectedDate changes — reading the
  // state variable directly there would always see whatever it was at
  // first mount (null), not the day the user actually has selected now. A
  // ref sidesteps that without re-triggering the backfill loop on every tap.
  const selectedDateRef = useRef(selectedDate);
  useEffect(() => {
    selectedDateRef.current = selectedDate;
  }, [selectedDate]);

  const loadDay = useCallback(
    async (date: string) => {
      const totals = await getDayTotals(db, date);
      setSelectedTotals(totals ?? ZERO_TOTALS);
    },
    [db],
  );

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      (async () => {
        const granted = NetworkUsageReader.hasUsageAccess();
        if (cancelled) return;
        setHasAccess(granted);
        if (!granted) {
          setIsLoading(false);
          return;
        }

        const lastRecorded = await getLastRecordedDate(db);
        const today = new Date();
        const yesterday = new Date(today.getTime() - DAY_MS);

        let cursor: Date;
        if (lastRecorded) {
          const [y, m, d] = lastRecorded.split('-').map(Number);
          cursor = new Date(y, m - 1, d + 1);
        } else {
          cursor = new Date(today.getTime() - MAX_BACKFILL_DAYS * DAY_MS);
        }

        let daysQueried = 0;
        while (cursor.getTime() <= yesterday.getTime() && daysQueried < MAX_BACKFILL_DAYS) {
          const dateStr = formatDate(cursor);
          const startMillis = startOfLocalDay(cursor);
          const endMillis = startMillis + DAY_MS;
          // Deliberately sequential, not Promise.all'd — each day's
          // backfill must complete before the next, to keep upserts in
          // order and avoid firing dozens of concurrent native queries.
          const totals = await NetworkUsageReader.getTotalsForRange(startMillis, endMillis);
          if (cancelled) return;
          await upsertDayTotals(db, dateStr, totals);
          cursor = new Date(cursor.getTime() + DAY_MS);
          daysQueried += 1;
        }

        if (cancelled) return;
        // Backfill above only ever reaches up to yesterday — today's row
        // must be written separately on every focus, or the most recent
        // chip would stay stuck one calendar day behind (Home's "Today"
        // card gets its number live from getTodayTotals and never touches
        // this table at all).
        const todayTotals = await NetworkUsageReader.getTodayTotals();
        if (cancelled) return;
        await upsertDayTotals(db, formatDate(today), todayTotals);

        if (cancelled) return;
        const dates = await getAvailableDates(db);
        if (cancelled) return;
        setAvailableDates(dates);

        const current = selectedDateRef.current;
        const nextSelected = current && dates.includes(current) ? current : dates[0];
        if (nextSelected) {
          setSelectedDate(nextSelected);
          await loadDay(nextSelected);
        }
        setIsLoading(false);
      })();

      return () => {
        cancelled = true;
      };
      // selectedDateRef, not selectedDate itself, is read here: re-running
      // this effect every time the user taps a different day (via
      // setSelectedDate below) would re-trigger the whole backfill loop for
      // no reason, so selectedDate stays out of the dependency array — but
      // that means this closure is only ever created once per [db, loadDay]
      // pair, so a *state* read here would go stale forever. The ref stays
      // current without needing the closure itself to be recreated.
    }, [db, loadDay]),
  );

  const selectDate = useCallback(
    (date: string) => {
      setSelectedDate(date);
      loadDay(date);
    },
    [loadDay],
  );

  return { hasAccess, isLoading, availableDates, selectedDate, selectedTotals, selectDate };
}
