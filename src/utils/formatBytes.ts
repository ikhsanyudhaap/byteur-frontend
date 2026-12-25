import type { Locale } from '@/i18n/translations';

export function localizeDecimal(value: string, locale: Locale): string {
  return locale === 'id' ? value.replace('.', ',') : value;
}

// Decimal (1000-based) rollover, not binary (1024-based) — rolls over to
// the next unit at rounder, shorter numbers (1000 MB → "1.0 GB" instead of
// sitting at "1000.0 MB" until the technically-correct-but-less-intuitive
// 1024 MB mark). Also keeps displayed values shorter in general, which
// matters for fixed-width UI that can't wrap (e.g. the Android widget's
// fixed-size `value` column — a longer string there eats into the row's
// available width for its sibling label, same class of squeeze already
// fixed once this session).
//
// `locale` is required so no caller can forget it: Indonesian writes decimals
// with a comma ("1,8 GB"). Replaced by hand rather than with Intl because the
// widget and background task run this too, and one decimal is all it needs.
export function formatBytes(bytes: number, locale: Locale): string {
  if (bytes <= 0) return '0 MB';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1000)), units.length - 1);
  let decimals = exponent === 0 ? 0 : 1;
  let value = Number((bytes / 1000 ** exponent).toFixed(decimals));
  // Rounding to `decimals` can push the *displayed* number up to the next
  // unit's threshold even though the raw value was technically still
  // under it (e.g. 999.95 MB rounds to "1000.0 MB" instead of rolling
  // over) — re-check against the rounded value, not the raw one.
  if (value >= 1000 && exponent < units.length - 1) {
    exponent += 1;
    decimals = 1;
    value = Number((bytes / 1000 ** exponent).toFixed(decimals));
  }
  return `${localizeDecimal(value.toFixed(decimals), locale)} ${units[exponent]}`;
}
