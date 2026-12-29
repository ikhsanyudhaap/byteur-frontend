import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Keyboard } from 'react-native';

import AppDetailScreen from '@/app/app-detail';
import { getDataLimits, setDataLimit } from '@/lib/dataLimits';
import { migrateHistoryDb } from '@/lib/historyDb';

// The real screen, hooks and SQL, with a fake Android usage reader, notifications and router.

let mockDb: SQLiteDatabase;
let mockWait: Promise<void> | undefined;
let mockGuard: { active: boolean; block: (o: { repeat: () => void }) => void };
const mockReconcile = jest.fn(async () => {});
const mockNotify = jest.fn(async (_label: string) => {});
const mockOpenAppInfo = jest.fn();

jest.mock('@/global.css', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: () => ({ packageName: 'com.whatsapp', appLabel: 'WhatsApp' }),
  usePreventRemove: (active: boolean, block: (o: { repeat: () => void }) => void) => {
    mockGuard = { active, block };
  },
}));
jest.mock('@/hooks/useTransitionDone', () => ({ useTransitionDone: () => true }));
jest.mock('@/components/skeleton', () => ({ Bone: () => null, BoneText: () => null, SkeletonPulse: () => null }));
jest.mock('@/tasks/backgroundCheckTask', () => ({ reconcileBackgroundCheckTask: () => mockReconcile() }));
jest.mock('@/lib/notifications', () => ({
  requestNotificationPermission: async () => true,
  sendAppLimitNotification: (label: string) => mockNotify(label),
}));
jest.mock('@/modules/network-usage-reader', () => ({
  __esModule: true,
  default: {
    getPerAppUsageForRange: async () => (await mockWait, [
      {
        packageName: 'com.whatsapp',
        appLabel: 'WhatsApp',
        mobileForegroundBytes: 2_000_000_000,
        mobileBackgroundBytes: 500_000_000,
        wifiForegroundBytes: 7_000_000_000,
        wifiBackgroundBytes: 0,
      },
    ]),
    openAppInfo: (name: string) => mockOpenAppInfo(name),
  },
}));
jest.mock('@/context/ThemeContext', () => {
  const { Colors } = jest.requireActual('@/constants/theme');
  return { useAppTheme: () => ({ colors: Colors.light, scheme: 'light', gradientColors: ['#C026D3', '#06B6D4'] }) };
});
jest.mock('@/i18n/I18nContext', () => {
  const { translations } = jest.requireActual('@/i18n/translations');
  const t = (path: string) => path.split('.').reduce((node, key) => node[key], translations.en);
  return { useI18n: () => ({ locale: 'en', t }) };
});

jest.setTimeout(30_000);

const field = () => screen.getByLabelText('Mobile Data Limit');
const settle = () => act(async () => { for (let i = 0; i < 300; i++) await Promise.resolve(); });
const savedLimits = async () => (await getDataLimits(mockDb)).map((l) => [l.scope, l.limitBytes]);

async function open(limitBytes?: number) {
  if (limitBytes) await setDataLimit(mockDb, 'com.whatsapp', limitBytes);
  await render(<AppDetailScreen />);
  await settle();
}

beforeEach(async () => {
  jest.clearAllMocks();
  mockWait = undefined;
  const { DatabaseSync } = jest.requireActual('node:sqlite');
  const memory = new DatabaseSync(':memory:');
  mockDb = {
    execAsync: async (sql: string) => memory.exec(sql),
    runAsync: async (sql: string, ...params: unknown[]) => memory.prepare(sql).run(...params),
    getAllAsync: async (sql: string, ...params: unknown[]) => memory.prepare(sql).all(...params),
  } as unknown as SQLiteDatabase;
  await migrateHistoryDb(mockDb);
});

test('shows only mobile data for the billing cycle, and opens App Info', async () => {
  await open();
  expect(screen.getByText('2.5 GB')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('App Info'));
  expect(mockOpenAppInfo).toHaveBeenCalledWith('com.whatsapp');
});

test('opening covers the whole page, switching to 30 days only the chart', async () => {
  // Android answers late, so the moment in between can be seen.
  let answer = () => {};
  const holdAnswer = () => { mockWait = new Promise<void>((resolve) => { answer = resolve; }); };

  holdAnswer();
  await render(<AppDetailScreen />);
  expect(screen.getByLabelText('Loading')).toBeTruthy();
  expect(screen.queryByText('30 Days')).toBeNull();
  expect(screen.queryByLabelText('App Info')).toBeNull();
  await act(async () => answer());
  await settle();
  expect(screen.queryByLabelText('Loading')).toBeNull();
  expect(screen.getByLabelText('App Info')).toBeTruthy();

  holdAnswer();
  await fireEvent.press(screen.getByText('30 Days'));
  expect(screen.getByLabelText('Loading')).toBeTruthy();
  expect(screen.getByLabelText('App Info')).toBeTruthy();
  expect(field()).toBeTruthy();
  await act(async () => answer());
  await settle();
  expect(screen.queryByLabelText('Loading')).toBeNull();
});

test('a limit already passed is saved for this app and alerts once', async () => {
  await open();
  await fireEvent.changeText(field(), '2');
  await fireEvent(field(), 'endEditing');
  await settle();
  expect(await savedLimits()).toEqual([['com.whatsapp', 2_000_000_000]]);
  expect(mockReconcile).toHaveBeenCalledTimes(1);
  expect(mockNotify.mock.calls).toEqual([['WhatsApp']]);
});

test('Back while typing saves the limit, then leaves', async () => {
  await open();
  expect(mockGuard.active).toBe(false);
  await fireEvent.changeText(field(), '8');
  expect(mockGuard.active).toBe(true);

  const repeat = jest.fn();
  const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
  await act(async () => mockGuard.block({ repeat }));
  expect(dismiss).toHaveBeenCalled();
  expect(repeat).not.toHaveBeenCalled();
  await fireEvent(field(), 'endEditing'); // what dismissing the keyboard does on a phone
  await settle();
  expect(await savedLimits()).toEqual([['com.whatsapp', 8_000_000_000]]);
  expect(repeat).toHaveBeenCalledTimes(1);
  expect(mockGuard.active).toBe(false);
});

test('Back after emptying a saved limit asks, and Cancel stays with the limit kept', async () => {
  await open(5_000_000_000);
  await fireEvent.changeText(field(), '');
  const repeat = jest.fn();
  await act(async () => mockGuard.block({ repeat }));
  await fireEvent(field(), 'endEditing');
  await fireEvent.press(screen.getByText('Cancel'));
  await settle();
  expect(field().props.value).toBe('5');
  expect(await savedLimits()).toEqual([['com.whatsapp', 5_000_000_000]]);
  expect(repeat).not.toHaveBeenCalled();
  expect(mockGuard.active).toBe(false);
});

test('Back after emptying a saved limit asks, and Remove deletes it and leaves', async () => {
  await open(5_000_000_000);
  await fireEvent.changeText(field(), '');
  const repeat = jest.fn();
  await act(async () => mockGuard.block({ repeat }));
  await fireEvent(field(), 'endEditing');
  await fireEvent.press(screen.getByText('Remove'));
  await settle();
  expect(await savedLimits()).toEqual([]);
  expect(repeat).toHaveBeenCalledTimes(1);
});
