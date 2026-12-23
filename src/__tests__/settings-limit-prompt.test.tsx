import { fireEvent, render, screen } from '@testing-library/react-native';

import SettingsScreen from '@/app/(tabs)/settings';

// Emptying a saved data limit deletes it, so it must ask first. Lives outside
// src/app because expo-router treats every file in there as a route.

const mockSaveMobile = jest.fn();
const mockSaveWifi = jest.fn();

jest.mock('@/global.css', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}));
jest.mock('expo-router', () => ({ useScrollToTop: jest.fn() }));
jest.mock('@/context/ThemeContext', () => {
  const { Colors } = jest.requireActual('@/constants/theme');
  return {
    useAppTheme: () => ({
      colors: Colors.light,
      scheme: 'light',
      colorSchemePreference: 'light',
      gradientVariant: 'electric',
      gradientColors: ['#C026D3', '#06B6D4'],
    }),
  };
});
jest.mock('@/i18n/I18nContext', () => {
  const { translations } = jest.requireActual('@/i18n/translations');
  const t = (path: string) => path.split('.').reduce((node, key) => node[key], translations.en);
  return { useI18n: () => ({ locale: 'en', t }) };
});
jest.mock('@/hooks/useDataLimitsSettings', () => ({
  useDataLimitsSettings: () => ({
    mobileLimitBytes: 5_000_000_000,
    wifiLimitBytes: null,
    cycleStartDay: 1,
    backgroundIntervalMinutes: 15,
    digestFrequency: 'off',
    saveMobileLimit: mockSaveMobile,
    saveWifiLimit: mockSaveWifi,
  }),
}));

async function commitText(label: string, text: string) {
  await fireEvent.changeText(screen.getByLabelText(label), text);
  await fireEvent(screen.getByLabelText(label), 'endEditing');
}

// The first render loads all of react-native, which can pass Jest's default
// 5 seconds on a cold cache.
jest.setTimeout(30_000);

beforeEach(async () => {
  jest.clearAllMocks();
  await render(<SettingsScreen />);
});

test('emptying a saved limit asks first, and Cancel restores it', async () => {
  await commitText('Mobile Data Limit', '');
  expect(screen.getByText('Remove This Limit?')).toBeTruthy();
  expect(mockSaveMobile).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText('Cancel'));
  expect(mockSaveMobile).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Mobile Data Limit').props.value).toBe('5');
});

test('confirming removes the limit', async () => {
  await commitText('Mobile Data Limit', '');
  await fireEvent.press(screen.getByText('Remove'));
  expect(mockSaveMobile).toHaveBeenCalledTimes(1);
  expect(mockSaveMobile).toHaveBeenCalledWith(null);
});

test('a limit that was never set does not ask', async () => {
  await commitText('Wi-Fi Limit', '');
  expect(screen.queryByText('Remove This Limit?')).toBeNull();
  expect(mockSaveWifi).not.toHaveBeenCalled();
});

test('a new number saves without asking', async () => {
  await commitText('Mobile Data Limit', '8');
  expect(screen.queryByText('Remove This Limit?')).toBeNull();
  expect(mockSaveMobile).toHaveBeenCalledWith(8_000_000_000);
});

test('a decimal comma is read as a decimal point', async () => {
  await commitText('Mobile Data Limit', '5,5');
  expect(mockSaveMobile).toHaveBeenCalledWith(5_500_000_000);
});
