import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import { HISTORY_REPAIRED_KEY } from '@/constants/storageKeys';
import {
  formatDate,
  getAvailableDates,
  getDayTotals,
  getLastRecordedDate,
  parseDate,
  startOfLocalDay,
  upsertDayTotals,
} from '@/lib/historyDb';
import NetworkUsageReader from '@/modules/network-usage-reader';
import type { NetworkUsageTotals } from '@/modules/network-usage-reader';

// How far back a first-ever run (no "last recorded date" to anchor from) or
// the one-time repair reads. Also caps how far a long-absent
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
  // Bumped after every focus has written fresh rows, so anything else read
  // from `daily_usage` (month/range totals, the trend) knows to re-read it.
  // `availableDates.length` can't do that job: it stays the same when only
  // today's row changed.
  const [dataVersion, setDataVersion] = useState(0);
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
        const repaired = (await AsyncStorage.getItem(HISTORY_REPAIRED_KEY)) !== null;
        if (cancelled) return;
        const today = new Date();
        const todayStart = startOfLocalDay(today);
        const nextDay = (date: Date, days = 1) =>
          new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

        // Starts at the last recorded day itself, not the day after: that row
        // was written while the day was still running, so it holds only what
        // had been used by then and has to be read again now it's over.
        let cursor = nextDay(today, -MAX_BACKFILL_DAYS);
        if (repaired && lastRecorded && parseDate(lastRecorded) > cursor) cursor = parseDate(lastRecorded);

        while (cursor.getTime() < todayStart) {
          const dateStr = formatDate(cursor);
          const startMillis = cursor.getTime();
          const endMillis = nextDay(cursor).getTime();
          // Deliberately sequential, not Promise.all'd — each day's
          // backfill must complete before the next, to keep upserts in
          // order and avoid firing dozens of concurrent native queries.
          const totals = await NetworkUsageReader.getTotalsForRange(startMillis, endMillis);
          if (cancelled) return;
          await upsertDayTotals(db, dateStr, totals);
          cursor = nextDay(cursor);
        }
        if (!repaired) await AsyncStorage.setItem(HISTORY_REPAIRED_KEY, '1');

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
        setDataVersion((v) => v + 1);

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

  return { hasAccess, isLoading, availableDates, dataVersion, selectedDate, selectedTotals, selectDate };
}
