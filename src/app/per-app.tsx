import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressDim } from '@/components/press-dim';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { usePerAppUsage, type FlagKind, type PerAppRow } from '@/hooks/usePerAppUsage';
import { useI18n } from '@/i18n/I18nContext';
import NetworkUsageReader from '@/modules/network-usage-reader';
import { mixTowardText } from '@/utils/color';
import { formatBytes } from '@/utils/formatBytes';

function flagBadgeText(flag: FlagKind, t: ReturnType<typeof useI18n>['t']): string | null {
  switch (flag) {
    case 'mobile':
      return t('perApp.flaggedBadgeMobile');
    case 'wifi':
      return t('perApp.flaggedBadgeWifi');
    case 'both':
      return t('perApp.flaggedBadge');
    case 'none':
      return null;
  }
}

function AppRow({ app, accentColor, flaggedBg }: { app: PerAppRow; accentColor: string; flaggedBg: string }) {
  const { t } = useI18n();
  const badgeText = flagBadgeText(app.flag, t);
  return (
    <PressDim
      onPress={() => {
        Haptics.selectionAsync();
        NetworkUsageReader.openAppInfo(app.packageName);
      }}
      accessibilityRole="button"
      accessibilityLabel={app.appLabel}
      style={styles.row}>
      <View style={styles.rowHeader}>
        <ThemedText type="smallBold" numberOfLines={1} style={styles.rowLabel}>
          {app.appLabel}
        </ThemedText>
        {badgeText && (
          <View style={[styles.badge, { backgroundColor: flaggedBg }]}>
            <ThemedText type="small" style={[styles.badgeText, { color: accentColor }]}>
              {badgeText}
            </ThemedText>
          </View>
        )}
      </View>
      <View style={styles.statsRow}>
        <ThemedText type="small" style={styles.statText}>
          {t('home.mobileData')}: {formatBytes(app.mobileTotalBytes)}
        </ThemedText>
        <ThemedText type="small" style={styles.statText}>
          {t('home.wifi')}: {formatBytes(app.wifiTotalBytes)}
        </ThemedText>
      </View>
      {/* The badge (or lack of one) is driven entirely by the background
          portion of these numbers, not the totals above — surfacing it is
          what actually lets someone verify the flag is working, instead of
          just trusting a total-vs-badge mismatch that looks wrong at a
          glance but usually just means the traffic was foreground. Combined
          across both channels (not split per-channel like the row above)
          to stay one short line per app in a long list. */}
      <View style={styles.statsRow}>
        <ThemedText type="small" style={styles.backgroundStatText}>
          {t('perApp.foreground')}: {formatBytes(app.mobileForegroundBytes + app.wifiForegroundBytes)}
        </ThemedText>
        <ThemedText type="small" style={styles.backgroundStatText}>
          {t('perApp.background')}: {formatBytes(app.mobileBackgroundBytes + app.wifiBackgroundBytes)}
        </ThemedText>
      </View>
    </PressDim>
  );
}

export default function PerAppScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const { t } = useI18n();
  const { colors, gradientColors } = useAppTheme();

  const { rows, loading } = usePerAppUsage(date);
  const accentColor = mixTowardText(gradientColors[0], colors.text);
  const flaggedBg = `${gradientColors[0]}22`;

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
            style={styles.backButton}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </PressDim>
          <ThemedText type="title" style={styles.title}>
            {t('perApp.title')}
          </ThemedText>
        </View>

        {loading ? (
          <View style={styles.centerFill}>
            <ActivityIndicator color={accentColor} />
          </View>
        ) : rows.length === 0 ? (
          <View style={styles.centerFill}>
            <ThemedText type="default" style={styles.emptyText}>
              {t('perApp.empty')}
            </ThemedText>
          </View>
        ) : (
          <FlatList
            data={rows}
            keyExtractor={(app) => app.packageName}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <AppRow app={item} accentColor={accentColor} flaggedBg={flaggedBg} />
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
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
    fontSize: 28,
    lineHeight: 34,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.7,
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  separator: {
    height: Spacing.three,
  },
  row: {
    gap: Spacing.one,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  rowLabel: {
    flex: 1,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
    borderRadius: Spacing.three,
  },
  badgeText: {
    fontSize: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
  statText: {
    opacity: 0.7,
  },
  backgroundStatText: {
    opacity: 0.5,
  },
});
