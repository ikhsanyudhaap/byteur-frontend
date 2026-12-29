import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { LimitInputRow } from '@/components/limit-input-row';
import { PressDim } from '@/components/press-dim';
import { Bone, BoneText, SkeletonPulse } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TrendCard, TrendCardSkeleton, type TrendWindow } from '@/components/trend-card';
import { BottomTabInset, CardShadow, HeaderMinHeight, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useAppDataLimit } from '@/hooks/useAppDataLimit';
import { useAppUsageTrend } from '@/hooks/useAppUsageTrend';
import { useTransitionDone } from '@/hooks/useTransitionDone';
import { useI18n } from '@/i18n/I18nContext';
import NetworkUsageReader from '@/modules/network-usage-reader';
import { mixTowardText } from '@/utils/color';
import { formatBytes } from '@/utils/formatBytes';

/** One app, opened from App Usage: its usage per day, its mobile data limit, and Android's App Info. */
export default function AppDetailScreen() {
  const { packageName, appLabel } = useLocalSearchParams<{ packageName: string; appLabel: string }>();
  const { t, locale } = useI18n();
  const { colors, gradientColors } = useAppTheme();
  const iconColor = mixTowardText(gradientColors[0], colors.text);
  const cardColors = { backgroundColor: colors.backgroundElement, borderColor: colors.border };

  const [days, setDays] = useState<TrendWindow>(7);
  const trend = useAppUsageTrend(packageName, days);
  const { limitBytes, usedBytes, loading, saveLimit } = useAppDataLimit(packageName);
  const transitionDone = useTransitionDone();
  // Opening covers the whole page, also what doesn't wait for data. Switching 7/30 days later
  // only covers the chart.
  const opening = trend.opening || loading || !transitionDone;

  // The limit saves when its field loses focus, which leaving the screen doesn't wait for. So Back
  // ends the editing first, then leaves once the value is saved. If the field asks something
  // (remove this limit?) and the user cancels, the screen stays.
  const [dirty, setDirty] = useState(false);
  const leave = useRef<(() => void) | null>(null);
  usePreventRemove(dirty, ({ repeat }) => {
    leave.current = repeat;
    Keyboard.dismiss();
  });
  const handleDirtyChange = (next: boolean) => {
    leave.current = null;
    setDirty(next);
  };
  const handleSave = async (bytes: number | null) => {
    const continueLeaving = leave.current;
    handleDirtyChange(false);
    try {
      await saveLimit(bytes);
    } finally {
      continueLeaving?.();
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <PressDim
            onPress={() => {
              Haptics.selectionAsync();
              router.back();
            }}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={9}
            style={styles.backButton}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </PressDim>
          <AppIcon packageName={packageName} size={32} />
          <ThemedText type="title" numberOfLines={1} style={styles.title}>
            {appLabel}
          </ThemedText>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          {opening ? (
            <AppDetailSkeleton />
          ) : (
            <>
              <TrendCard
                points={trend.points}
                days={days}
                onDaysChange={setDays}
                loading={trend.loading}
              />

              <View style={[styles.card, cardColors]}>
                <LimitInputRow
                  key={`${limitBytes}-${locale}`}
                  label={t('limits.mobileLimit')}
                  valueBytes={limitBytes}
                  onSave={handleSave}
                  onDirtyChange={handleDirtyChange}
                />
                <View accessible style={styles.statRow}>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.statLabel}>
                    {t('perApp.cycleUsage')}
                  </ThemedText>
                  <ThemedText type="smallBold" style={styles.statValue}>
                    {formatBytes(usedBytes, locale)}
                  </ThemedText>
                </View>
              </View>

              <PressDim
                onPress={() => {
                  Haptics.selectionAsync();
                  NetworkUsageReader.openAppInfo(packageName);
                }}
                accessibilityRole="button"
                accessibilityLabel={t('perApp.appInfo')}
                style={[styles.card, styles.linkRow, cardColors]}>
                <Ionicons name="information-circle-outline" size={20} color={iconColor} />
                <ThemedText type="smallBold" style={styles.statLabel}>
                  {t('perApp.appInfo')}
                </ThemedText>
                <Ionicons name="open-outline" size={18} color={colors.textSecondary} />
              </PressDim>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function AppDetailSkeleton() {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const cardColors = { backgroundColor: colors.backgroundElement, borderColor: colors.border };
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      style={styles.skeleton}>
      <TrendCardSkeleton />
      <View style={[styles.card, cardColors]}>
        <SkeletonPulse style={styles.limitSkeleton}>
          <View style={styles.statRow}>
            <BoneText>{t('limits.mobileLimit')}</BoneText>
            <Bone style={styles.skeletonInput} />
          </View>
          <View style={styles.statRow}>
            <BoneText type="small">{t('perApp.cycleUsage')}</BoneText>
            <Bone style={styles.skeletonValue} />
          </View>
        </SkeletonPulse>
      </View>
      <View style={[styles.card, cardColors]}>
        <SkeletonPulse style={styles.linkRow}>
          <Bone style={styles.skeletonIcon} />
          <BoneText type="smallBold">{t('perApp.appInfo')}</BoneText>
          <Bone style={[styles.skeletonIcon, styles.skeletonEnd]} />
        </SkeletonPulse>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  // Same header as App Usage, which this screen opens from.
  header: {
    minHeight: HeaderMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  backButton: {
    padding: Spacing.one,
    marginLeft: -Spacing.one,
  },
  title: {
    flex: 1,
    fontSize: 28,
    lineHeight: 34,
  },
  content: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  card: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
    ...CardShadow,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  statLabel: {
    flex: 1,
  },
  statValue: {
    fontVariant: ['tabular-nums'],
  },
  limitSkeleton: {
    gap: Spacing.three,
  },
  skeleton: {
    gap: Spacing.three,
  },
  skeletonInput: {
    width: 110,
    height: 36,
  },
  skeletonValue: {
    width: 64,
  },
  skeletonIcon: {
    width: 20,
    height: 20,
  },
  skeletonEnd: {
    marginLeft: 'auto',
  },
});
