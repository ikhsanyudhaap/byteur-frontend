// Darkens a hex color toward black by `amount` (0-1). Used wherever white
// text sits directly on a user-selected gradient/accent color — those are
// chosen for visual appeal, not contrast, so pairing them with a fixed
// text color has no contrast guarantee on their own (measured: 7 of 8
// current gradient-variant stops fail WCAG AA 4.5:1 for white text
// undarkened). 0.45 was chosen as the minimum that keeps every current
// variant's worst-case stop above 4.5:1, verified by computation, not
// eyeballed.
export function darkenForContrast(hex: string, amount = 0.45): string {
  const value = hex.replace('#', '');
  const r = Math.round(parseInt(value.slice(0, 2), 16) * (1 - amount));
  const g = Math.round(parseInt(value.slice(2, 4), 16) * (1 - amount));
  const b = Math.round(parseInt(value.slice(4, 6), 16) * (1 - amount));
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Blends an accent color toward a known-readable text color (`colors.text`
// for the current scheme), by `amount`. For text/icons that sit directly on
// the app's own surface (not on the gradient itself) — e.g. the active tab
// bar icon/label — a raw accent color has the same "no contrast guarantee"
// problem as darkenForContrast above, except it cuts both ways: some
// accents are too light against a light surface, others too dark against a
// dark surface. Blending toward the scheme's own text color fixes both
// directions at once. 0.45 verified by computation to clear WCAG AA (4.5:1)
// for every current gradient variant in both light and dark.
export function mixTowardText(hex: string, textColor: string, amount = 0.45): string {
  const a = hex.replace('#', '');
  const b = textColor.replace('#', '');
  const mixChannel = (start: number, end: number) =>
    Math.round(start * (1 - amount) + end * amount);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  const r = mixChannel(parseInt(a.slice(0, 2), 16), parseInt(b.slice(0, 2), 16));
  const g = mixChannel(parseInt(a.slice(2, 4), 16), parseInt(b.slice(2, 4), 16));
  const bl = mixChannel(parseInt(a.slice(4, 6), 16), parseInt(b.slice(4, 6), 16));
  return `#${toHex(r)}${toHex(g)}${toHex(bl)}`;
}

// WCAG relative luminance of a #RRGGBB color.
function relativeLuminance(hex: string): number {
  const value = hex.replace('#', '');
  const channel = (offset: number) => {
    const c = parseInt(value.slice(offset, offset + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

// WCAG contrast ratio between two #RRGGBB colors (1 to 21).
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function mixHex(a: string, b: string, t: number): string {
  const x = a.replace('#', '');
  const y = b.replace('#', '');
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  const ch = (o: number) =>
    toHex(Math.round(parseInt(x.slice(o, o + 2), 16) * (1 - t) + parseInt(y.slice(o, o + 2), 16) * t));
  return `#${ch(0)}${ch(2)}${ch(4)}`;
}

export const CHECK_ON_GRADIENT_LIGHT = '#FFFFFF';
export const CHECK_ON_GRADIENT_DARK = '#111827';

// Picks the checkmark color for a selected gradient swatch. The swatch shows
// the true, undarkened gradient (it's a picker), so a fixed white check has
// no contrast guarantee: measured, white drops to ~2.1:1 on Ocean and Mint.
// Instead, sample the diagonal gradient across the middle band the check
// covers (35-65%) and take whichever of white/dark keeps the higher worst-case
// ratio. Every current variant clears 3:1 (WCAG non-text graphics) this way.
export function checkColorOnGradient(colors: readonly [string, string, ...string[]]): string {
  const [start, end] = [colors[0], colors[colors.length - 1]];
  const samples = [0.35, 0.5, 0.65].map((t) => mixHex(start, end, t));
  const worst = (fg: string) => Math.min(...samples.map((s) => contrastRatio(fg, s)));
  return worst(CHECK_ON_GRADIENT_LIGHT) >= worst(CHECK_ON_GRADIENT_DARK)
    ? CHECK_ON_GRADIENT_LIGHT
    : CHECK_ON_GRADIENT_DARK;
}
