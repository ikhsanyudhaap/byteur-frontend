import { GradientVariants, type GradientVariantKey } from '@/constants/theme';

import { translations } from './translations';

// theme.ts imports global.css (web-only styles) that Jest can't parse.
// babel-jest hoists this above the imports.
jest.mock('@/global.css', () => ({}));

describe('gradient theme names', () => {
  const keys = Object.keys(GradientVariants) as GradientVariantKey[];

  it.each(['en', 'id'] as const)('has a %s name for every gradient variant', (locale) => {
    const names: Record<string, string> = translations[locale].settings.gradientNames;
    expect(Object.keys(names).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      expect(names[key].length).toBeGreaterThan(0);
    }
  });

  it('keeps Indonesian names short enough for one line under a swatch', () => {
    const longestEnglish = Math.max(...keys.map((k) => translations.en.settings.gradientNames[k].length));
    for (const key of keys) {
      expect(translations.id.settings.gradientNames[key].length).toBeLessThanOrEqual(longestEnglish);
    }
  });
});
