import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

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
        if (!granted) return;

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
        const dates = await getAvailableDates(db);
        if (cancelled) return;
        setAvailableDates(dates);

        const nextSelected = selectedDate && dates.includes(selectedDate) ? selectedDate : dates[0];
        if (nextSelected) {
          setSelectedDate(nextSelected);
          await loadDay(nextSelected);
        }
      })();

      return () => {
        cancelled = true;
      };
      // selectedDate is read, not depended on: re-running this effect every
      // time the user taps a different day (via setSelectedDate below)
      // would re-trigger the whole backfill loop for no reason.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, loadDay]),
  );

  const selectDate = useCallback(
    (date: string) => {
      setSelectedDate(date);
      loadDay(date);
    },
    [loadDay],
  );

  return { hasAccess, availableDates, selectedDate, selectedTotals, selectDate };
}
