import { GradientVariants, type GradientVariantKey } from '@/constants/theme';

import {
  CHECK_ON_GRADIENT_DARK,
  CHECK_ON_GRADIENT_LIGHT,
  checkColorOnGradient,
  contrastRatio,
} from './color';

// theme.ts imports global.css (web-only styles) that Jest can't parse.
// babel-jest hoists this above the imports.
jest.mock('@/global.css', () => ({}));

describe('contrastRatio', () => {
  it('gives 21:1 for black on white and 1:1 for identical colors', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#123456', '#123456')).toBeCloseTo(1, 5);
  });
});

describe('checkColorOnGradient', () => {
  const variants = Object.keys(GradientVariants) as GradientVariantKey[];

  it.each(variants)('keeps the %s swatch checkmark at 3:1 or more across its middle', (key) => {
    const [start, end] = GradientVariants[key].colors;
    const check = checkColorOnGradient(GradientVariants[key].colors);
    expect([CHECK_ON_GRADIENT_LIGHT, CHECK_ON_GRADIENT_DARK]).toContain(check);
    for (const t of [0.35, 0.5, 0.65]) {
      const hex = (o: number) =>
        Math.round(
          parseInt(start.slice(o, o + 2), 16) * (1 - t) + parseInt(end.slice(o, o + 2), 16) * t,
        )
          .toString(16)
          .padStart(2, '0');
      const sample = `#${hex(1)}${hex(3)}${hex(5)}`;
      expect(contrastRatio(check, sample)).toBeGreaterThanOrEqual(3);
    }
  });

  it('uses a dark check on light gradients and a white check on deep ones', () => {
    expect(checkColorOnGradient(GradientVariants.mint.colors)).toBe(CHECK_ON_GRADIENT_DARK);
    expect(checkColorOnGradient(GradientVariants.midnight.colors)).toBe(CHECK_ON_GRADIENT_LIGHT);
  });
});
