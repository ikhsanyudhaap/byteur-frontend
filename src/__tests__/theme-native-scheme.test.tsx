import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Appearance } from 'react-native';

import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';

// Android's date picker follows the app's native night mode, so the Color
// Scheme setting has to reach it, both at launch and when it changes.

const mockStored: Record<string, string> = {};

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: async (key: string) => mockStored[key] ?? null, setItem: async () => {} },
}));
jest.mock('expo-system-ui', () => ({ setBackgroundColorAsync: jest.fn() }));
jest.mock('@/widgets/refreshWidgets', () => ({ refreshAllWidgets: jest.fn() }));

jest.setTimeout(30_000);

async function launch(stored?: string) {
  if (stored) mockStored['COLOR_SCHEME'] = stored;
  const spy = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
  spy.mockClear();
  const { result } = await renderHook(useAppTheme, { wrapper: ThemeProvider });
  await waitFor(() => expect(spy).toHaveBeenCalled());
  return { spy, result };
}

jest.mock('@/constants/storageKeys', () => ({
  ...jest.requireActual('@/constants/storageKeys'),
  COLOR_SCHEME_KEY: 'COLOR_SCHEME',
}));

beforeEach(() => {
  delete mockStored['COLOR_SCHEME'];
});

test('a first launch is light even if the phone is dark', async () => {
  expect((await launch()).spy.mock.calls).toEqual([['light']]);
});

test('a saved choice is the only one applied at launch', async () => {
  expect((await launch('dark')).spy.mock.calls).toEqual([['dark']]);
});

test('System gives control back to the phone', async () => {
  const { spy, result } = await launch('dark');
  await act(async () => result.current.setColorSchemePreference('system'));
  expect(spy).toHaveBeenLastCalledWith('auto');
});
