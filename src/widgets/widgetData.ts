import AsyncStorage from '@react-native-async-storage/async-storage';

import { GradientVariants, type GradientVariantKey } from '@/constants/theme';
import {
  DEFAULT_GRADIENT_VARIANT,
  GRADIENT_VARIANT_KEY,
  LOCALE_KEY,
} from '@/constants/storageKeys';
import { type Locale, translations } from '@/i18n/translations';
import NetworkUsageReader from '@/modules/network-usage-reader';
import { darkenForContrast } from '@/utils/color';
import { formatBytes } from '@/utils/formatBytes';

import type { UsageWidgetProps } from './UsageWidget';

// The widget task handler runs in its own headless JS context — no
// ThemeProvider/I18nProvider tree exists here, so the user's saved gradient
// and language are read directly from the same AsyncStorage keys the real
// providers persist to, rather than duplicating default/fallback logic.
export async function getWidgetSnapshot(): Promise<UsageWidgetProps> {
  const [storedVariant, storedLocale] = await Promise.all([
    AsyncStorage.getItem(GRADIENT_VARIANT_KEY),
    AsyncStorage.getItem(LOCALE_KEY),
  ]);

  const variant: GradientVariantKey =
    storedVariant && storedVariant in GradientVariants
      ? (storedVariant as GradientVariantKey)
      : DEFAULT_GRADIENT_VARIANT;
  const locale: Locale = storedLocale === 'id' ? 'id' : 'en';

  // Same darkened pair Home/History use for white text over the gradient —
  // the widget always renders white text, so it needs the same guarantee.
  const gradientColors = GradientVariants[variant].colors.map((c) =>
    darkenForContrast(c),
  ) as [string, string];

  const hasAccess = NetworkUsageReader.hasUsageAccess();
  const totals = hasAccess
    ? await NetworkUsageReader.getTodayTotals()
    : { mobileRxBytes: 0, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 };

  return {
    mobileLabel: translations[locale].home.mobileData,
    mobileShortLabel: translations[locale].home.mobileShort,
    wifiLabel: translations[locale].home.wifi,
    mobileText: formatBytes(totals.mobileRxBytes + totals.mobileTxBytes, locale),
    wifiText: formatBytes(totals.wifiRxBytes + totals.wifiTxBytes, locale),
    gradientColors,
  };
}
