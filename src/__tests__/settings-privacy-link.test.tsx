import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import SettingsScreen from '@/app/(tabs)/settings';

// The policy opens in the app's language, and a phone with no browser still shows the address.

let mockLocale: 'en' | 'id' = 'en';

jest.mock('@/global.css', () => ({}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Error: 'error' },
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
  const t = (path: string) => path.split('.').reduce((node, key) => node[key], translations[mockLocale]);
  return { useI18n: () => ({ locale: mockLocale, t }) };
});
jest.mock('@/hooks/useDataLimitsSettings', () => ({
  useDataLimitsSettings: () => ({
    mobileLimitBytes: null,
    wifiLimitBytes: null,
    cycleStartDay: 1,
    backgroundIntervalMinutes: 15,
    digestFrequency: 'off',
  }),
}));

jest.setTimeout(30_000);

const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => openURL.mockReset().mockResolvedValue(undefined));

test.each([
  ['en', 'Privacy Policy', 'https://chatutuk.com/byteur/privacy'],
  ['id', 'Kebijakan Privasi', 'https://chatutuk.com/byteur/id/privacy'],
] as const)('opens the %s policy', async (locale, label, url) => {
  mockLocale = locale;
  await render(<SettingsScreen />);
  await fireEvent.press(screen.getByLabelText(label));
  expect(openURL).toHaveBeenCalledWith(url);
  expect(screen.queryByText(url)).toBeNull();
});

test('shows the address when nothing can open it', async () => {
  mockLocale = 'en';
  openURL.mockRejectedValue(new Error('No Activity found to handle Intent'));
  await render(<SettingsScreen />);
  await fireEvent.press(screen.getByLabelText('Privacy Policy'));
  expect(await screen.findByText("Can't Open Page")).toBeTruthy();
  expect(screen.getByText('https://chatutuk.com/byteur/privacy')).toBeTruthy();
});
