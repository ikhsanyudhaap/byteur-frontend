import * as Haptics from 'expo-haptics';
import { StyleSheet, View } from 'react-native';

import { PressDim } from '@/components/press-dim';
import { Bone, BoneText, SkeletonPulse } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { TrendChart, TREND_CHART_HEIGHT } from '@/components/trend-chart';
import { CardShadow, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import type { TrendPoint } from '@/lib/historyDb';
import { darkenForContrast } from '@/utils/color';
import { formatBytes } from '@/utils/formatBytes';

export type TrendWindow = 7 | 30;

// A plain two-way toggle (7/30 days), not a "tap to open a picker" chip —
// deliberately its own component rather than reusing FilterChip, which
// always renders a chevron-down signaling a popup will open. Nothing opens
// here; the tap sets the window directly.
function TrendToggleChip({
  label,
  selected,
  accentColor,
  onPress,
}: {
  label: string;
  selected: boolean;
  accentColor: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <PressDim
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={{ top: 6, bottom: 6 }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? accentColor : colors.backgroundElement,
          borderColor: selected ? accentColor : colors.border,
        },
      ]}>
      <ThemedText
        type="smallBold"
        style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
        {label}
      </ThemedText>
    </PressDim>
  );
}

/** Usage per day over 7 or 30 days: the whole phone on History, one app on its own screen. */
export function TrendCard({
  points,
  days,
  onDaysChange,
  loading = false,
}: {
  points: TrendPoint[];
  days: TrendWindow;
  onDaysChange: (days: TrendWindow) => void;
  loading?: boolean;
}) {
  const { t, locale } = useI18n();
  const { colors, gradientColors } = useAppTheme();
  const accentColor = darkenForContrast(gradientColors[0]);
  const summary = t(days === 7 ? 'history.trendSummary7' : 'history.trendSummary30');
  const total = formatBytes(points.reduce((sum, p) => sum + p.bytes, 0), locale);

  return (
    <View style={[styles.trendCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <View style={styles.trendHeader}>
        <ThemedText type="smallBold">{t('history.trend')}</ThemedText>
        <View style={styles.trendToggle}>
          <TrendToggleChip
            label={t('history.trend7Days')}
            selected={days === 7}
            accentColor={accentColor}
            onPress={() => onDaysChange(7)}
          />
          <TrendToggleChip
            label={t('history.trend30Days')}
            selected={days === 30}
            accentColor={accentColor}
            onPress={() => onDaysChange(30)}
          />
        </View>
      </View>
      {loading ? (
        <View accessible accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}>
          <SkeletonPulse>
            <SkeletonBars />
          </SkeletonPulse>
        </View>
      ) : (
        <TrendChart data={points} accessibilityLabel={`${summary}, ${total}`} />
      )}
      <ThemedText type="small" style={[styles.trendSummary, { color: colors.textSecondary }]}>
        {summary}: {loading ? '…' : total}
      </ThemedText>
    </View>
  );
}

/** The whole card as a placeholder, for a screen that covers everything while it opens. */
export function TrendCardSkeleton() {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  return (
    <View style={[styles.trendCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <SkeletonPulse style={styles.skeletonCard}>
        <View style={styles.trendHeader}>
          <BoneText type="smallBold">{t('history.trend')}</BoneText>
          <View style={styles.trendToggle}>
            <Bone style={styles.skeletonChip} />
            <Bone style={styles.skeletonChip} />
          </View>
        </View>
        <SkeletonBars />
        <View style={[styles.trendSummary, styles.skeletonSummary]}>
          <BoneText type="small">{t('history.trendSummary7')}</BoneText>
        </View>
      </SkeletonPulse>
    </View>
  );
}

function SkeletonBars() {
  return (
    <View style={styles.skeletonBars}>
      {SKELETON_BARS.map((height, index) => (
        <Bone key={index} style={[styles.skeletonBar, { height }]} />
      ))}
    </View>
  );
}

const SKELETON_BARS = [32, 56, 44, 72, 38, 60, 48];

const styles = StyleSheet.create({
  chip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.five,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 13,
  },
  chipLabelSelected: {
    color: '#FFFFFF',
  },
  // Same height as TrendChart, day numbers included, so nothing moves when it replaces this.
  skeletonBars: {
    height: TREND_CHART_HEIGHT,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  skeletonBar: {
    flex: 1,
    borderRadius: 2,
  },
  skeletonCard: {
    gap: Spacing.three,
  },
  skeletonChip: {
    width: 64,
    height: 36,
    borderRadius: Spacing.five,
  },
  skeletonSummary: {
    alignItems: 'center',
  },
  trendCard: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
    ...CardShadow,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trendToggle: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  trendSummary: {
    textAlign: 'center',
    marginTop: Spacing.two,
  },
});
