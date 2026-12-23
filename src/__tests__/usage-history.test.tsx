import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';

import { HISTORY_REPAIRED_KEY } from '@/constants/storageKeys';
import { useMonthTotals } from '@/hooks/useMonthTotals';
import { useUsageHistory } from '@/hooks/useUsageHistory';
import { formatDate, getAvailableDates, getDayTotals, migrateHistoryDb, upsertDayTotals } from '@/lib/historyDb';

// Runs the real hooks and SQL against an in-memory SQLite, with a fake
// Android usage reader that reports whatever `mockUsage` holds per day.

let mockDb: SQLiteDatabase;
let mockFocus: () => void;
let mockUsage: Record<string, number> = {};

const mockTotals = (date: Date) => ({
  mobileRxBytes: mockUsage[formatDate(date)] ?? 0,
  mobileTxBytes: 0,
  wifiRxBytes: 0,
  wifiTxBytes: 0,
});

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    mockFocus = callback;
  },
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('@/modules/network-usage-reader', () => ({
  __esModule: true,
  default: {
    hasUsageAccess: () => true,
    getTodayTotals: async () => mockTotals(new Date()),
    getTotalsForRange: async (start: number) => mockTotals(new Date(start)),
  },
}));

function openMemoryDb(): SQLiteDatabase {
  const { DatabaseSync } = jest.requireActual('node:sqlite');
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).run(...params),
    getFirstAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).all(...params),
  } as unknown as SQLiteDatabase;
}

const settle = async () => {
  for (let i = 0; i < 3000; i++) await Promise.resolve();
};
const focusAt = async (time: string) => {
  jest.setSystemTime(new Date(time));
  await act(async () => {
    mockFocus();
    await settle();
  });
};
const storedOn = async (date: string) => (await getDayTotals(mockDb, date))?.mobileRxBytes;

jest.setTimeout(30_000);

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  mockUsage = {};
  mockDb = openMemoryDb();
  await migrateHistoryDb(mockDb);
  await AsyncStorage.clear();
});
afterEach(() => jest.useRealTimers());

test('a day first saved in the morning is completed the next day', async () => {
  await renderHook(() => useUsageHistory());
  mockUsage['2026-12-20'] = 100;
  await focusAt('2026-12-20T09:00:00');
  expect(await storedOn('2026-12-20')).toBe(100);

  mockUsage['2026-12-20'] = 5000;
  await focusAt('2026-12-21T09:00:00');
  expect(await storedOn('2026-12-20')).toBe(5000);
});

test('days saved too low by an older version are corrected once', async () => {
  jest.setSystemTime(new Date('2026-12-20T09:00:00'));
  await upsertDayTotals(mockDb, '2026-12-10', { mobileRxBytes: 100, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 });
  await upsertDayTotals(mockDb, '2026-12-19', { mobileRxBytes: 1, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 });
  mockUsage['2026-12-10'] = 900;

  await renderHook(() => useUsageHistory());
  await focusAt('2026-12-20T09:00:00');
  expect(await storedOn('2026-12-10')).toBe(900);
  expect(await AsyncStorage.getItem(HISTORY_REPAIRED_KEY)).not.toBeNull();
});

test('a day Android no longer has data for keeps its saved total', async () => {
  jest.setSystemTime(new Date('2026-12-20T09:00:00'));
  await upsertDayTotals(mockDb, '2026-12-10', { mobileRxBytes: 700, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 });

  await renderHook(() => useUsageHistory());
  await focusAt('2026-12-20T09:00:00');
  expect(await storedOn('2026-12-10')).toBe(700);
});

test('after a long absence the most recent days are filled in', async () => {
  await renderHook(() => useUsageHistory());
  await focusAt('2026-11-01T09:00:00');
  await focusAt('2026-12-16T09:00:00');
  expect((await getAvailableDates(mockDb)).slice(0, 3)).toEqual(['2026-12-16', '2026-12-15', '2026-12-14']);
});

test('the month total follows every save, not only the first load', async () => {
  jest.setSystemTime(new Date('2026-12-20T09:00:00'));
  const { result } = await renderHook(() => {
    const { dataVersion } = useUsageHistory();
    return useMonthTotals('2026-12', dataVersion).totals.mobileRxBytes;
  });
  await act(settle);
  expect(result.current).toBe(0);

  mockUsage = { '2026-12-19': 300, '2026-12-20': 100 };
  await focusAt('2026-12-20T09:00:00');
  expect(result.current).toBe(400);

  mockUsage['2026-12-20'] = 250;
  await focusAt('2026-12-20T15:00:00');
  expect(result.current).toBe(550);
});
