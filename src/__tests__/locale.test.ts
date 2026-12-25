import { getLocale } from '@/lib/locale';

// Widgets, limit alerts and the digest use getLocale; the app itself follows
// the phone until a language is picked, so these must too.

let mockStored: string | null = null;
let mockDevice = 'id';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: async () => mockStored },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: mockDevice }] }));

test('follows the phone until a language is picked', async () => {
  mockStored = null;
  mockDevice = 'id';
  expect(await getLocale()).toBe('id');
  mockDevice = 'fr';
  expect(await getLocale()).toBe('en');
});

test('a picked language wins over the phone', async () => {
  mockStored = 'en';
  mockDevice = 'id';
  expect(await getLocale()).toBe('en');
});
