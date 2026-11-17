import { Ionicons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressDim } from '@/components/press-dim';
import { PressScale } from '@/components/press-scale';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UsageRow } from '@/components/usage-row';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useNetworkUsage } from '@/hooks/useNetworkUsage';
import { useUsageHistory } from '@/hooks/useUsageHistory';
import { useI18n } from '@/i18n/I18nContext';
import { darkenForContrast } from '@/utils/color';
import { formatDate, parseDate } from '@/lib/historyDb';

function dayLabel(dateStr: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
  }).format(parseDate(dateStr));
}

// Android's own date-picker dialog, same imperative API CalcEI uses for a
// single-day pick (its custom calendar Modal is an iOS-only fallback —
// irrelevant here, this app is Android-only). Bounded to the days we
// actually have recorded data for, so picking an earlier day never shows a
// misleading "0 usage" for a day that was simply never queried.
function openDayPicker(options: {
  value: Date;
  minimumDate: Date;
  maximumDate: Date;
  onPick: (date: Date) => void;
}) {
  DateTimePickerAndroid.open({
    value: options.value,
    mode: 'date',
    minimumDate: options.minimumDate,
    maximumDate: options.maximumDate,
    onChange: (event, date) => {
      if (event.type === 'set' && date) options.onPick(date);
    },
  });
}

function DayChip({
  dateStr,
  label,
  selected,
  accentColor,
  onPress,
}: {
  dateStr: string;
  label: string;
  selected: boolean;
  accentColor: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  return (
    <PressDim
      onPress={handlePress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={dateStr}
      style={[
        styles.dayChip,
        {
          backgroundColor: selected ? accentColor : colors.backgroundElement,
          borderColor: selected ? accentColor : colors.border,
        },
      ]}>
      <ThemedText type="smallBold" style={selected && styles.dayChipLabelSelected}>
        {label}
      </ThemedText>
    </PressDim>
  );
}

export default function HistoryScreen() {
  const { t, locale } = useI18n();
  const { colors, gradientColors } = useAppTheme();
  const { openUsageAccessSettings } = useNetworkUsage();
  const { hasAccess, availableDates, selectedDate, selectedTotals, selectDate } =
    useUsageHistory();
  // Same darkened pair Home uses for its usage-row accent stripes — kept
  // consistent across both screens rather than introducing a second
  // accent-color convention.
  const heroColors = gradientColors.map((c) => darkenForContrast(c)) as [string, string];
  const accentColor = heroColors[0];

  const handleEnablePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    openUsageAccessSettings();
  };

  const handleCalendarPress = () => {
    if (availableDates.length === 0) return;
    Haptics.selectionAsync();
    const oldest = availableDates[availableDates.length - 1];
    const current = selectedDate ?? availableDates[0];
    openDayPicker({
      value: parseDate(current),
      minimumDate: parseDate(oldest),
      maximumDate: parseDate(availableDates[0]),
      onPick: (date) => selectDate(formatDate(date)),
    });
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <ThemedText type="title" style={styles.title}>
            {t('history.title')}
          </ThemedText>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {!hasAccess ? (
            <ThemedView type="backgroundElement" style={styles.permissionCard}>
              <ThemedText type="smallBold">{t('home.permissionTitle')}</ThemedText>
              <ThemedText type="small" style={styles.permissionBody}>
                {t('home.permissionBody')}
              </ThemedText>
              <PressScale
                onPress={handleEnablePress}
                accessibilityRole="button"
                accessibilityLabel={t('home.enableButton')}
                style={[styles.enableButton, { backgroundColor: accentColor }]}>
                <ThemedText type="smallBold" style={styles.onAccentText}>
                  {t('home.enableButton')}
                </ThemedText>
              </PressScale>
            </ThemedView>
          ) : availableDates.length === 0 ? (
            <ThemedView type="backgroundElement" style={styles.permissionCard}>
              <ThemedText type="default">{t('history.noHistoryYet')}</ThemedText>
            </ThemedView>
          ) : (
            <>
              <View style={styles.dayPickerRow}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.dayRow}
                  style={styles.dayScrollView}>
                  {availableDates.map((dateStr) => (
                    <DayChip
                      key={dateStr}
                      dateStr={dateStr}
                      label={dayLabel(dateStr, locale)}
                      selected={dateStr === selectedDate}
                      accentColor={accentColor}
                      onPress={() => selectDate(dateStr)}
                    />
                  ))}
                </ScrollView>
                <PressDim
                  onPress={handleCalendarPress}
                  accessibilityRole="button"
                  accessibilityLabel={t('history.pickDate')}
                  style={[
                    styles.calendarButton,
                    { backgroundColor: colors.backgroundElement, borderColor: colors.border },
                  ]}>
                  <Ionicons name="calendar-outline" size={18} color={colors.text} />
                </PressDim>
              </View>

              <UsageRow
                label={t('home.mobileData')}
                rxBytes={selectedTotals.mobileRxBytes}
                txBytes={selectedTotals.mobileTxBytes}
                accentColor={heroColors[0]}
              />
              <UsageRow
                label={t('home.wifi')}
                rxBytes={selectedTotals.wifiRxBytes}
                txBytes={selectedTotals.wifiTxBytes}
                accentColor={heroColors[1]}
              />
              <PressScale
                onPress={() => {
                  Haptics.selectionAsync();
                  if (selectedDate) router.push({ pathname: '/per-app', params: { date: selectedDate } });
                }}
                accessibilityRole="button"
                accessibilityLabel={t('home.viewAppUsage')}
                style={[styles.viewAppUsageRow, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <ThemedText type="smallBold">{t('home.viewAppUsage')}</ThemedText>
                <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
              </PressScale>
            </>
          )}
        </ScrollView>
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
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    borderBottomWidth: 1,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  dayPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dayScrollView: {
    flex: 1,
  },
  dayRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  calendarButton: {
    width: 40,
    height: 40,
    borderRadius: Spacing.three,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
    borderWidth: 1,
  },
  dayChipLabelSelected: {
    color: '#FFFFFF',
  },
  permissionCard: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  permissionBody: {
    opacity: 0.85,
  },
  onAccentText: {
    color: '#FFFFFF',
  },
  enableButton: {
    borderRadius: Spacing.four,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  viewAppUsageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
  },
});
