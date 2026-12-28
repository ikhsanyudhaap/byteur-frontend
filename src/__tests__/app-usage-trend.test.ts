import type { SQLiteDatabase } from 'expo-sqlite';

import { formatDate, migrateHistoryDb, upsertDailyAppUsage } from '@/lib/historyDb';

// Runs the real SQL on an in-memory SQLite, with a fake Android usage reader.

const mockQuery = jest.fn();
jest.mock('@/modules/network-usage-reader', () => ({
  __esModule: true,
  default: { getPerAppUsageForRange: (start: number, end: number) => mockQuery(start, end) },
}));

const app = (packageName: string, bytes: number) => ({
  packageName,
  appLabel: packageName,
  mobileForegroundBytes: bytes,
  mobileBackgroundBytes: 1,
  wifiForegroundBytes: 1,
  wifiBackgroundBytes: 1,
});

let db: SQLiteDatabase;
let fetchAppUsageTrend: typeof import('@/lib/appUsageTrend').fetchAppUsageTrend;

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  jest.setSystemTime(new Date('2026-12-28T12:00:00'));
  mockQuery.mockReset();
  const { DatabaseSync } = jest.requireActual('node:sqlite');
  const memory = new DatabaseSync(':memory:');
  db = {
    execAsync: async (sql: string) => memory.exec(sql),
    runAsync: async (sql: string, ...params: unknown[]) => memory.prepare(sql).run(...params),
    getAllAsync: async (sql: string, ...params: unknown[]) => memory.prepare(sql).all(...params),
    withTransactionAsync: async (task: () => Promise<void>) => task(),
  } as unknown as SQLiteDatabase;
  await migrateHistoryDb(db);
  // A fresh module per test: finished days are remembered for as long as the app runs.
  jest.isolateModules(() => {
    fetchAppUsageTrend = jest.requireActual('@/lib/appUsageTrend').fetchAppUsageTrend;
  });
});
afterEach(() => jest.useRealTimers());

test('gives mobile data and Wi-Fi per day, ending today', async () => {
  mockQuery.mockImplementation(async (start: number) => [app('com.a', new Date(start).getDate() * 100), app('com.b', 5)]);
  const points = await fetchAppUsageTrend(db, 'com.a', 7);
  expect(points.map((p) => p.date)).toEqual([22, 23, 24, 25, 26, 27, 28].map((d) => `2026-12-${d}`));
  expect(points[0].bytes).toBe(2203);
  expect(points[6].bytes).toBe(2803);
  // Today is only asked for up to now.
  expect(Math.max(...mockQuery.mock.calls.map(([, end]) => end))).toBe(Date.now());
});

test('another app reuses the finished days and asks again only for today', async () => {
  mockQuery.mockResolvedValue([app('com.a', 10), app('com.b', 20)]);
  await fetchAppUsageTrend(db, 'com.a', 7);
  mockQuery.mockClear();
  const points = await fetchAppUsageTrend(db, 'com.b', 7);
  expect(points.every((p) => p.bytes === 23)).toBe(true);
  expect(mockQuery.mock.calls.map(([start]) => formatDate(new Date(start)))).toEqual(['2026-12-28']);
});

test('yesterday is asked for again until 2 hours after midnight', async () => {
  jest.setSystemTime(new Date('2026-12-28T01:30:00'));
  mockQuery.mockResolvedValue([app('com.a', 10)]);
  await fetchAppUsageTrend(db, 'com.a', 7);
  mockQuery.mockClear();
  await fetchAppUsageTrend(db, 'com.a', 7);
  expect(mockQuery).toHaveBeenCalledTimes(2);
});

test('a day Android has nothing for uses the saved total, and is asked for again', async () => {
  await upsertDailyAppUsage(db, '2026-12-23', [{ packageName: 'com.a', mobileBytes: 40, wifiBytes: 2 }]);
  mockQuery.mockImplementation(async (start: number) =>
    formatDate(new Date(start)) === '2026-12-23' ? [] : [app('com.b', 5)],
  );
  const points = await fetchAppUsageTrend(db, 'com.a', 7);
  expect(points.map((p) => p.bytes)).toEqual([0, 42, 0, 0, 0, 0, 0]);
  mockQuery.mockClear();
  await fetchAppUsageTrend(db, 'com.a', 7);
  expect(mockQuery).toHaveBeenCalledTimes(2);
});
