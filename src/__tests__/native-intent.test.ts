import { redirectSystemPath } from '@/app/+native-intent';

describe('outside links', () => {
  const dev = globalThis as unknown as { __DEV__: boolean };
  beforeEach(() => {
    dev.__DEV__ = false;
  });
  afterEach(() => {
    dev.__DEV__ = true;
  });

  it('open Home at launch, whatever screen they name', () => {
    expect(redirectSystemPath({ path: 'byteur://per-app?date=x', initial: true })).toBe('/');
  });

  it('are ignored while the app is running', () => {
    expect(redirectSystemPath({ path: 'byteur://settings', initial: false })).toBeNull();
  });
});
