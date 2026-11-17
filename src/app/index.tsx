import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { PressScale } from '@/components/press-scale';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useNetworkUsage } from '@/hooks/useNetworkUsage';
import { useI18n } from '@/i18n/I18nContext';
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

function UsageRow({
  label,
  rxBytes,
  txBytes,
  accentColor,
}: {
  label: string;
  rxBytes: number;
  txBytes: number;
  accentColor: string;
}) {
  return (
    <ThemedView type="backgroundSelected" style={styles.usageRow}>
      <View style={[styles.usageAccent, { backgroundColor: accentColor }]} />
      <View style={styles.usageRowContent}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <ThemedText type="title" style={styles.usageValue}>
          {formatBytes(rxBytes + txBytes)}
        </ThemedText>
      </View>
    </ThemedView>
  );
}

export default function HomeScreen() {
  const { gradientColors } = useAppTheme();
  const { t } = useI18n();
  const { hasAccess, totals, openUsageAccessSettings } = useNetworkUsage();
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
              rxBytes={totals.mobileRxBytes}
              txBytes={totals.mobileTxBytes}
              accentColor={heroColors[0]}
            />
            <UsageRow
              label={t('home.wifi')}
              rxBytes={totals.wifiRxBytes}
              txBytes={totals.wifiTxBytes}
              accentColor={heroColors[1]}
            />
          </>
        ) : (
          <ThemedView type="backgroundElement" style={styles.permissionCard}>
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
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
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
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  heroSubtitle: {
    opacity: 0.9,
    textAlign: 'center',
  },
  onGradientText: {
    color: '#FFFFFF',
  },
  usageRow: {
    flexDirection: 'row',
    borderRadius: Spacing.four,
    overflow: 'hidden',
  },
  usageAccent: {
    width: 4,
  },
  usageRowContent: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.one,
  },
  usageValue: {
    fontSize: 32,
    lineHeight: 36,
  },
  permissionCard: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.three,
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
