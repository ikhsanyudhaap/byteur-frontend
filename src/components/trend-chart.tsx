import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import type { TrendPoint } from '@/lib/historyDb';
import { formatBytes } from '@/utils/formatBytes';

const CHART_HEIGHT = 80;
// Bars plus the row of day numbers under them.
export const TREND_CHART_HEIGHT = CHART_HEIGHT + 20;
// A true 0px bar for a genuinely zero-usage day is indistinguishable from
// "no bar rendered at all" — a small floor height makes "zero, confirmed"
// visually distinct from a missing/gap day, same reasoning m7's own spec
// calls out for empty days.
const MIN_BAR_HEIGHT = 2;

// Hand-rolled, not a charting library — this is a handful of bars, not a
// feature-rich chart, and avoids adding a new dependency for it (ByteUR
// already has `react-native-svg` for LogoMark, but plain Views are enough
// here and cheaper to reason about).
//
// `accessibilityLabel` is caller-supplied, not composed in here, so this
// component doesn't need to own any bilingual string — same color/gradient-
// agnostic split every other shared ByteUR component already follows.
export function TrendChart({ data, accessibilityLabel }: { data: TrendPoint[]; accessibilityLabel: string }) {
  const { colors, gradientColors } = useAppTheme();
  const { locale } = useI18n();
  const maxBytes = Math.max(...data.map((d) => d.bytes), 1);
  // Every bar labeled for a 7-day window reads fine; a 30-day window would
  // cram 30 overlapping labels, so only every 5th plus the last day gets one.
  const labelEvery = data.length <= 7 ? 1 : 5;

  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      <View style={styles.chartArea}>
        {/* A plain reference line and figure for the tallest bar, not a
            full tick axis — the bars themselves only ever show relative
            height, so there was previously no way to read "about how much"
            off the chart itself, only off the total caption below it. This
            overlay is sized and positioned to match `barTrack`'s own
            rendered bounds exactly (bottom-anchored, CHART_HEIGHT tall),
            not a guess at the "bars" row's internal 20px label margin. */}
        <View style={styles.maxLineOverlay} pointerEvents="none" importantForAccessibility="no-hide-descendants">
          <ThemedText
            type="small"
            numberOfLines={1}
            style={[styles.maxLabel, { color: colors.textSecondary }]}>
            {formatBytes(maxBytes, locale)}
          </ThemedText>
          <View style={[styles.maxLine, { backgroundColor: colors.border }]} />
        </View>
        <View style={styles.bars} importantForAccessibility="no-hide-descendants">
          {data.map((point, index) => {
            const heightRatio = point.bytes / maxBytes;
            const barHeight = Math.max(MIN_BAR_HEIGHT, Math.round(heightRatio * CHART_HEIGHT));
            return (
              <View key={point.date} style={styles.barColumn}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: barHeight,
                        backgroundColor: point.bytes > 0 ? gradientColors[0] : colors.border,
                      },
                    ]}
                  />
                </View>
                {(index % labelEvery === 0 || index === data.length - 1) && (
                  <ThemedText type="small" style={[styles.barLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                    {dayOfMonth(point.date)}
                  </ThemedText>
                )}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function dayOfMonth(dateStr: string): string {
  return String(Number(dateStr.split('-')[2]));
}

const styles = StyleSheet.create({
  chartArea: {
    position: 'relative',
  },
  // Bottom-anchored and exactly CHART_HEIGHT tall — the same box
  // `barTrack` itself occupies within `bars` (that row is taller, to leave
  // room below for the day-number labels, and bottom-aligns its children),
  // so this overlay's top edge lands exactly where a 100%-height bar's top
  // would.
  maxLineOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: CHART_HEIGHT,
  },
  maxLine: {
    height: 1,
  },
  maxLabel: {
    position: 'absolute',
    top: -16,
    right: 0,
    fontSize: 10,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: TREND_CHART_HEIGHT,
    gap: 2,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  barTrack: {
    height: CHART_HEIGHT,
    width: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: 2,
  },
  // Absolutely positioned and wider than a single bar's own column — on a
  // 30-day chart each column is only ~24px wide (30 bars sharing the card's
  // width), which fits a 1-digit day ("4", "9") but ellipsizes any 2-digit
  // one to "…" under `numberOfLines={1}` if the label is confined to its
  // own bar's column width. Since a label only ever appears on every 5th
  // bar (`labelEvery`), there's always room on either side for a wider box
  // centered on that bar without overlapping its neighbors' labels.
  barLabel: {
    position: 'absolute',
    top: CHART_HEIGHT + Spacing.one,
    left: '50%',
    marginLeft: -20,
    width: 40,
    textAlign: 'center',
    fontSize: 10,
  },
});
