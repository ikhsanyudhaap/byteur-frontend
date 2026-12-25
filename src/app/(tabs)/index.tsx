import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { LogoMark } from '@/components/logo-mark';
import { PressScale } from '@/components/press-scale';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UsageRow } from '@/components/usage-row';
import { BottomTabInset, CardShadow, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useDeviceUsageTrend } from '@/hooks/useDeviceUsageTrend';
import { useExitConfirmation } from '@/hooks/useExitConfirmation';
import { useNetworkUsage } from '@/hooks/useNetworkUsage';
import { useUsageHistory } from '@/hooks/useUsageHistory';
import { useI18n } from '@/i18n/I18nContext';
import { checkAllDataLimits } from '@/lib/dataLimits';
import { darkenForContrast } from '@/utils/color';
import { formatBytes } from '@/utils/formatBytes';

// A radar-ping ring: expands outward and fades, repeating — the "idea from
// the subject" for a network-monitoring hero (a signal being watched), not
// a decorative flourish picked at random.
function RadarRing({ delay }: { delay: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.ease) }), -1, false),
    );
  }, [delay, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - progress.value),
    transform: [{ scale: 1 + progress.value * 1.6 }],
  }));

  return <Animated.View style={[styles.radarRing, animatedStyle]} />;
}

export default function HomeScreen() {
  // Tapping the already-active tab scrolls back to the top.
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);
  const { colors, gradientColors } = useAppTheme();
  const { t, locale } = useI18n();
  const { hasAccess, totals, openUsageAccessSettings } = useNetworkUsage();
  const exitConfirmModal = useExitConfirmation();
  const db = useSQLiteContext();
  // A plain daily-average baseline for today's still-accumulating totals —
  // "every relative figure names its baseline" (the taste-critique pass's
  // own finding): rather than a colored up/down delta (there's no inherent
  // "good direction" for personal data usage, unlike a B2B metric), this
  // just states the number and the exact window it covers. `availableDates`
  // (from the same `daily_usage` table History's trend chart reads) is what
  // bounds the window honestly — requesting more days than have ever been
  // backfilled would zero-pad pre-install dates into the average and drag
  // it down. The trailing point is always today itself (still live,
  // partial) and is dropped before averaging, never compared against a
  // full day in progress.
  const { availableDates, dataVersion } = useUsageHistory();
  const trendDays = Math.max(1, Math.min(8, availableDates.length));
  const { points: recentTrend } = useDeviceUsageTrend(trendDays, dataVersion);
  const completedDays = recentTrend.slice(0, -1);
  const dailyAverageBytes =
    completedDays.length > 0
      ? completedDays.reduce((sum, p) => sum + p.bytes, 0) / completedDays.length
      : null;
  // m8: the foreground half of limit checking — instant, free (a couple of
  // already-cheap native calls), once per Home visit rather than on every
  // 5-second poll tick, since a billing-cycle-to-date total doesn't need
  // sub-5-second freshness. The background task (src/tasks/backgroundCheckTask.ts)
  // covers the same check for whenever the app isn't open at all.
  useFocusEffect(
    useCallback(() => {
      checkAllDataLimits(db);
    }, [db]),
  );
  // Darkened for contrast — the true gradientColors stay vivid for the
  // Settings swatches; white text only ever sits on this darkened pair.
  const heroColors = gradientColors.map((c) => darkenForContrast(c)) as [string, string];

  const handleEnablePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    openUsageAccessSettings();
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* The content fits on a normal phone; this only scrolls on a small
            screen or with a large system font, where it would otherwise clip. */}
        <ScrollView
          ref={scrollRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <LinearGradient
            colors={heroColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}>
            <View style={styles.radarWrap} pointerEvents="none">
              <RadarRing delay={0} />
              <RadarRing delay={1100} />
              <View style={styles.radarCore} />
            </View>

            <View style={styles.heroLogoWrap}>
              <LogoMark size={104} color="#FFFFFF" />
            </View>
            <ThemedText type="subtitle" style={[styles.heroTitle, styles.onGradientText]}>
              {t('home.title')}
            </ThemedText>
            <ThemedText type="small" style={[styles.heroSubtitle, styles.onGradientText]}>
              {t('home.subtitle')}
            </ThemedText>
          </LinearGradient>

          {hasAccess ? (
            <>
              <ThemedText type="smallBold">{t('home.today')}</ThemedText>
              <UsageRow
                label={t('home.mobileData')}
                icon="cellular-outline"
                rxBytes={totals.mobileRxBytes}
                txBytes={totals.mobileTxBytes}
                accentColor={heroColors[0]}
              />
              <UsageRow
                label={t('home.wifi')}
                icon="wifi-outline"
                rxBytes={totals.wifiRxBytes}
                txBytes={totals.wifiTxBytes}
                accentColor={heroColors[1]}
              />
              {dailyAverageBytes !== null && (
                <ThemedText type="small" themeColor="textSecondary" style={styles.dailyAverageCaption}>
                  {t('home.dailyAveragePrefix')}
                  {completedDays.length}
                  {t('home.dailyAverageSuffix')}: {formatBytes(dailyAverageBytes, locale)}
                </ThemedText>
              )}
              <PressScale
                onPress={() => {
                  Haptics.selectionAsync();
                  router.push('/per-app');
                }}
                accessibilityRole="button"
                accessibilityLabel={t('home.viewAppUsage')}
                style={[styles.viewAppUsageRow, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <ThemedText type="smallBold">{t('home.viewAppUsage')}</ThemedText>
                <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
              </PressScale>
            </>
          ) : (
            <ThemedView
              type="backgroundElement"
              style={[styles.permissionCard, { borderWidth: 1, borderColor: colors.border }]}>
              <ThemedText type="smallBold">{t('home.permissionTitle')}</ThemedText>
              <ThemedText type="small" style={styles.permissionBody}>
                {t('home.permissionBody')}
              </ThemedText>
              <PressScale
                onPress={handleEnablePress}
                accessibilityRole="button"
                accessibilityLabel={t('home.enableButton')}
                style={[styles.enableButton, { backgroundColor: heroColors[0] }]}>
                <ThemedText type="smallBold" style={styles.onGradientText}>
                  {t('home.enableButton')}
                </ThemedText>
              </PressScale>
            </ThemedView>
          )}
        </ScrollView>
      </SafeAreaView>
      {exitConfirmModal}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  hero: {
    marginTop: Spacing.three,
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.one,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  radarWrap: {
    position: 'absolute',
    top: -24,
    right: -24,
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRing: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  radarCore: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  heroTitle: {
    opacity: 1,
    fontSize: 26,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  // LogoMark's own SVG content only fills the middle ~55% of its square box
  // (the mark is a grounded dot with arcs fanning above it, not a
  // full-bleed glyph) — so its box carries ~22% of invisible transparent
  // padding top and bottom that the surrounding layout gap/padding can't
  // see. Negative margins pull the *visible* ink up to cancel that out:
  // marginTop matches the top card-edge-to-icon gap to the bottom
  // card-edge-to-subtitle gap (which has no such hidden padding), and
  // marginBottom tightens the icon-to-title gap specifically, on top of
  // that same correction.
  heroLogoWrap: {
    alignItems: 'center',
    marginTop: -22,
    marginBottom: -18,
  },
  heroSubtitle: {
    opacity: 0.9,
    textAlign: 'center',
  },
  onGradientText: {
    color: '#FFFFFF',
  },
  dailyAverageCaption: {
    textAlign: 'center',
    marginTop: -Spacing.one,
  },
  viewAppUsageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
    ...CardShadow,
  },
  permissionCard: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.three,
    ...CardShadow,
  },
  permissionBody: {
    opacity: 0.85,
  },
  enableButton: {
    borderRadius: Spacing.four,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
});
