import { act, render, screen } from '@testing-library/react-native';

import { AppIcon } from '@/components/app-icon';

const mockGetAppIcon = jest.fn(async (name: string, _sizePx: number): Promise<string | null> => `data:${name}`);

jest.mock('@/global.css', () => ({}));
jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native');
  return { Ionicons: ({ name }: { name: string }) => <Text>{name}</Text> };
});
jest.mock('@/modules/network-usage-reader', () => ({
  __esModule: true,
  default: { getAppIcon: (name: string, sizePx: number) => mockGetAppIcon(name, sizePx) },
}));
jest.mock('@/context/ThemeContext', () => {
  const { Colors } = jest.requireActual('@/constants/theme');
  return { useAppTheme: () => ({ colors: Colors.light }) };
});

const settle = () => act(async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); });
const shownIcon = () => JSON.stringify(screen.toJSON()).match(/"uri":"([^"]+)"/)?.[1];

beforeEach(() => mockGetAppIcon.mockClear());

test("shows the app's icon, and its own screen reuses it without asking Android again", async () => {
  const list = await render(<AppIcon packageName="com.a" size={24} />);
  await settle();
  expect(shownIcon()).toBe('data:com.a');
  await list.unmount();

  await render(<AppIcon packageName="com.a" size={32} />);
  expect(shownIcon()).toBe('data:com.a');
  expect(mockGetAppIcon).toHaveBeenCalledTimes(1);
});

test.each([
  ['Android has no icon', async () => null],
  ['reading it fails', async () => { throw new Error('gone'); }],
])('shows a stand-in when %s', async (reason, answer) => {
  mockGetAppIcon.mockImplementationOnce(answer);
  await render(<AppIcon packageName={reason} size={24} />);
  await settle();
  expect(shownIcon()).toBeUndefined();
  expect(screen.getByText('cube-outline', { includeHiddenElements: true })).toBeTruthy();
});
