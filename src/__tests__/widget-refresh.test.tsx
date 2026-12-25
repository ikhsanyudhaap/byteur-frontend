import { renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { useNetworkUsage } from '@/hooks/useNetworkUsage';
import { refreshAllWidgets } from '@/widgets/refreshWidgets';

import '@/tasks/backgroundCheckTask';

// Widgets otherwise wait for Android's own update, at most every 30 minutes.

let mockTask: () => Promise<unknown>;

jest.mock('@/widgets/refreshWidgets', () => ({ refreshAllWidgets: jest.fn() }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => () => void) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('expo-task-manager', () => ({
  defineTask: (_name: string, task: () => Promise<unknown>) => {
    mockTask = task;
  },
}));
jest.mock('expo-background-task', () => ({ BackgroundTaskResult: { Success: 1, Failed: 2 } }));
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: async () => ({ execAsync: async () => {} }) }));
jest.mock('@/lib/notifications', () => ({ registerNotificationHandler: jest.fn() }));
jest.mock('@/lib/dataLimits', () => ({ checkAllDataLimits: jest.fn() }));
jest.mock('@/lib/digest', () => ({ checkDigest: jest.fn() }));
jest.mock('@/modules/network-usage-reader', () => ({
  __esModule: true,
  default: {
    hasUsageAccess: () => true,
    getTodayTotals: async () => ({ mobileRxBytes: 0, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 }),
  },
}));

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

test('leaving the app updates the widgets, coming back does not', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  const { unmount } = await renderHook(() => useNetworkUsage());
  const onChange = listen.mock.calls.find(([event]) => event === 'change')![1];

  onChange('active');
  expect(refreshAllWidgets).not.toHaveBeenCalled();
  onChange('background');
  expect(refreshAllWidgets).toHaveBeenCalledTimes(1);
  await unmount();
});

test('the background check updates the widgets', async () => {
  expect(await mockTask()).toBe(1);
  expect(refreshAllWidgets).toHaveBeenCalledTimes(1);
});
