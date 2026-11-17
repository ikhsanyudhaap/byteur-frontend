import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useNetworkUsage } from '@/hooks/useNetworkUsage';
import { useI18n } from '@/i18n/I18nContext';
import { formatBytes } from '@/utils/formatBytes';

function UsageRow({
  label,
  rxBytes,
  txBytes,
}: {
  label: string;
  rxBytes: number;
  txBytes: number;
}) {
  return (
    <ThemedView type="backgroundSelected" style={styles.usageRow}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <ThemedText type="title" style={styles.usageValue}>
        {formatBytes(rxBytes + txBytes)}
      </ThemedText>
    </ThemedView>
  );
}

export default function HomeScreen() {
  const { gradientColors } = useAppTheme();
  const { t } = useI18n();
  const { hasAccess, totals, openUsageAccessSettings } = useNetworkUsage();

  const handleEnablePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    openUsageAccessSettings();
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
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
            />
            <UsageRow
              label={t('home.wifi')}
              rxBytes={totals.wifiRxBytes}
              txBytes={totals.wifiTxBytes}
            />
          </>
        ) : (
          <ThemedView type="backgroundElement" style={styles.permissionCard}>
            <ThemedText type="smallBold">{t('home.permissionTitle')}</ThemedText>
            <ThemedText type="small" style={styles.permissionBody}>
              {t('home.permissionBody')}
            </ThemedText>
            <Pressable
              onPress={handleEnablePress}
              accessibilityRole="button"
              accessibilityLabel={t('home.enableButton')}
              style={[styles.enableButton, { backgroundColor: gradientColors[0] }]}>
              <ThemedText type="smallBold" style={styles.onGradientText}>
                {t('home.enableButton')}
              </ThemedText>
            </Pressable>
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
  },
  heroTitle: {
    opacity: 1,
  },
  heroSubtitle: {
    opacity: 0.9,
  },
  onGradientText: {
    color: '#FFFFFF',
  },
  usageRow: {
    borderRadius: Spacing.four,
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
