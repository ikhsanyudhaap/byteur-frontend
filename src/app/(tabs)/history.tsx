import { Ionicons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, useScrollToTop } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useConfirmModal } from '@/components/confirm-modal';
import { PressDim } from '@/components/press-dim';
import { PressScale } from '@/components/press-scale';
import { Bone, SkeletonPulse } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TrendChart } from '@/components/trend-chart';
import { UsageRow } from '@/components/usage-row';
import { BottomTabInset, CardShadow, HeaderMinHeight, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useDeviceUsageTrend } from '@/hooks/useDeviceUsageTrend';
import { useMonthTotals } from '@/hooks/useMonthTotals';
import { useNetworkUsage } from '@/hooks/useNetworkUsage';
import { fetchPerAppUsage, type PerAppUsageOptions } from '@/hooks/usePerAppUsage';
import { useRangeTotals } from '@/hooks/useRangeTotals';
import { useUsageHistory } from '@/hooks/useUsageHistory';
import { useI18n } from '@/i18n/I18nContext';
import type { Locale } from '@/i18n/translations';
import { darkenForContrast, mixTowardText } from '@/utils/color';
import { formatBytes } from '@/utils/formatBytes';
import { formatDate, formatMonth, parseDate } from '@/lib/historyDb';
import {
  buildExportFileName,
  buildUsageReportCsv,
  buildUsageReportHtml,
  shareUsageReportCsv,
  shareUsageReportPdf,
} from '@/lib/exportReport';

type PeriodMode = 'day' | 'month';

function dayLabel(dateStr: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
  }).format(parseDate(dateStr));
}

// Same as dayLabel but with the year included — the day-chip labels never
// need it (always within the same ~12-month window), but a Custom Range
// endpoint can land in a different year, so it has to be explicit the way
// CalcEI's own "Nov 1, 2026" range fields are.
function dayLabelWithYear(dateStr: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseDate(dateStr));
}

// Describes whatever period the Day/Month/Custom filter row currently has
// selected — the single source both the "View App Usage" push and the new
// header export menu resolve their actual query/label/filename from, so
// the two can never disagree about what "the current period" means.
type PeriodDescriptor =
  | { kind: 'day'; date: string }
  | { kind: 'month'; month: string }
  | { kind: 'range'; from: string; to: string };

function periodToParams(period: PeriodDescriptor): PerAppUsageOptions {
  switch (period.kind) {
    case 'day':
      return { date: period.date };
    case 'month':
      return { month: period.month };
    case 'range':
      return { from: period.from, to: period.to };
  }
}

// The period portion of the exported file name — mirrors CalcEI's own
// `periodFileSegment` (src/utils/export.ts): locale-aware month names,
// underscore-joined since this becomes part of a file name rather than
// on-screen text, range falling back to a start–end span.
function periodFileSegment(period: PeriodDescriptor, locale: string): string {
  const monthName = (d: Date) =>
    new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { month: 'long' }).format(d);
  switch (period.kind) {
    case 'day': {
      const d = parseDate(period.date);
      return `${d.getDate()}_${monthName(d)}_${d.getFullYear()}`;
    }
    case 'month': {
      const d = parseMonthKey(period.month);
      return `${monthName(d)}_${d.getFullYear()}`;
    }
    case 'range': {
      const from = parseDate(period.from);
      const to = parseDate(period.to);
      const sameYear = from.getFullYear() === to.getFullYear();
      const head = `${from.getDate()}_${monthName(from)}${sameYear ? '' : `_${from.getFullYear()}`}`;
      const tail = `${to.getDate()}_${monthName(to)}_${to.getFullYear()}`;
      return `${head}-${tail}`;
    }
  }
}

function parseMonthKey(monthKey: string): Date {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1);
}

function monthLabel(monthKey: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(parseMonthKey(monthKey));
}

// The row is always exactly "Today, Yesterday, <date>, <date>" (or fewer,
// on a fresh install with under 4 recorded days) — index position in the
// most-recent-first availableDates list, not the date itself, decides
// which of those labels a chip gets. Anything older is reached through the
// calendar picker, not a 5th chip.
function chipLabel(index: number, dateStr: string, locale: string, t: (key: string) => string) {
  if (index === 0) return t('home.today');
  if (index === 1) return t('history.yesterday');
  return dayLabel(dateStr, locale);
}

// Same label rule as the quick-pick chips above, but for whatever day is
// actually selected right now (which may be older than those 4 chips, if
// reached via the calendar picker instead) — this is what the filter row's
// value chip displays.
function selectedDayLabel(
  selectedDate: string | null,
  availableDates: string[],
  locale: string,
  t: (key: string) => string,
): string {
  if (!selectedDate) return '';
  const index = availableDates.indexOf(selectedDate);
  return chipLabel(index, selectedDate, locale, t);
}

// On-screen (not file-name) version of a period — what the export menu's
// title shows next to "Export", same "Export · <period>" shape CalcEI's
// own export sheet title uses.
function periodDisplayLabel(
  period: PeriodDescriptor,
  availableDates: string[],
  locale: string,
  t: (key: string) => string,
): string {
  switch (period.kind) {
    case 'day':
      return selectedDayLabel(period.date, availableDates, locale, t);
    case 'month':
      return monthLabel(period.month, locale);
    case 'range':
      return `${dayLabelWithYear(period.from, locale)} – ${dayLabelWithYear(period.to, locale)}`;
  }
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
    onValueChange: (_event, date) => options.onPick(date),
  });
}

// CalcEI's filter-pill look (icon + label + trailing chevron, dark
// surface, colored label text for the "value" side rather than a filled
// chip) — same visual language as `app/(tabs)/transactions.tsx`'s period
// bar. ByteUR only ever has two type options (Day/Month), so unlike
// CalcEI's type chip — which opens a popup since it juggles day/week/
// month/year/custom — this one just toggles directly on tap; a popup
// listing exactly two choices would be more taps for no real benefit.
function FilterChip({
  icon,
  label,
  color,
  selected,
  dimmed,
  fillColor,
  onPress,
}: {
  icon?: ReactNode;
  label: string;
  color?: string;
  // Filled/active state (the "Custom" chip once a range is applied) —
  // needs its own fill color since it's white-text-on-fill, the opposite
  // contrast direction from `color` (colored text on the plain surface).
  selected?: boolean;
  fillColor?: string;
  // Shown but not currently in effect (the Day/Month type+value chips
  // while Custom is active) — tapping one still works, it just reverts
  // Custom first.
  dimmed?: boolean;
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
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      hitSlop={{ top: 6, bottom: 6 }}
      style={[
        styles.filterChip,
        {
          backgroundColor: selected ? fillColor : colors.backgroundElement,
          borderColor: selected ? fillColor : colors.border,
        },
      ]}>
      {icon}
      <ThemedText
        type="smallBold"
        numberOfLines={1}
        style={[
          styles.filterChipLabel,
          selected ? styles.filterChipLabelSelected : dimmed ? { opacity: 0.5 } : color ? { color } : undefined,
        ]}>
        {label}
      </ThemedText>
      <Ionicons
        name="chevron-down"
        size={14}
        color={selected ? 'rgba(255, 255, 255, 0.8)' : colors.textSecondary}
      />
    </PressDim>
  );
}

/** Same card sizes as the loaded screen, so nothing moves when the numbers arrive. */
function HistorySkeleton() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const card = [styles.skeletonCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }];
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      style={styles.skeleton}>
      <SkeletonPulse style={styles.skeletonChips}>
        {[95, 140, 86].map((width) => (
          <Bone key={width} style={[styles.skeletonChip, { width }]} />
        ))}
      </SkeletonPulse>
      {/* Heights are those of the content: two usage cards, View App Usage, the trend card. */}
      {[60, 60, 20, 196].map((height, index) => (
        <View key={index} style={card}>
          <SkeletonPulse style={{ height, justifyContent: 'space-between' }}>
            <Bone style={{ width: '38%' }} />
            {height > 20 && <Bone style={height > 60 ? { height: 140 } : { width: '60%', height: 28 }} />}
          </SkeletonPulse>
        </View>
      ))}
    </View>
  );
}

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
        styles.filterChip,
        {
          backgroundColor: selected ? accentColor : colors.backgroundElement,
          borderColor: selected ? accentColor : colors.border,
        },
      ]}>
      <ThemedText
        type="smallBold"
        style={[styles.filterChipLabel, selected && styles.filterChipLabelSelected]}>
        {label}
      </ThemedText>
    </PressDim>
  );
}

// Ported from CalcEI's MonthPickerPopup (PickerPopups.tsx): a centered
// fade-in Modal — same backdrop/card/stopPropagation shape as per-app.tsx's
// SortMenu — with its own year-nav row and a 12-month grid, rather than
// cramming prev/next buttons into the main filter row itself. Year
// navigation is scoped entirely to this popup's own local state so opening
// it always starts on the currently selected month's year, not wherever a
// previous session left off.
function MonthPickerPopup({
  visible,
  value,
  minimumDate,
  accentColor,
  onClose,
  onSelect,
}: {
  visible: boolean;
  value: Date;
  minimumDate: Date;
  accentColor: string;
  onClose: () => void;
  onSelect: (date: Date) => void;
}) {
  const { colors } = useAppTheme();
  const { t, locale } = useI18n();
  const now = new Date();
  const [year, setYear] = useState(value.getFullYear());
  // Reset the shown year to the selected one each time the popup opens —
  // adjusting state during render (comparing against the previous `visible`
  // prop) instead of a setState-in-effect, same recipe CalcEI's version
  // uses for the same reason.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setYear(value.getFullYear());
  }

  const canGoPrevYear = year > minimumDate.getFullYear();
  const canGoNextYear = year < now.getFullYear();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" style={styles.popupBackdrop} onPress={onClose}>
        <Pressable
          accessibilityRole="button"
          style={[styles.popupCard, { backgroundColor: colors.backgroundElement }]}
          onPress={(e) => e.stopPropagation()}>
          <ThemedText type="smallBold" style={styles.popupTitle}>
            {t('history.selectMonth')}
          </ThemedText>
          <View style={styles.yearNavRow}>
            <PressDim
              onPress={() => {
                if (!canGoPrevYear) return;
                Haptics.selectionAsync();
                setYear((y) => y - 1);
              }}
              disabled={!canGoPrevYear}
              accessibilityRole="button"
              accessibilityLabel={t('history.previousYear')}
              accessibilityState={{ disabled: !canGoPrevYear }}
              hitSlop={6}
              style={[styles.yearNavButton, !canGoPrevYear && styles.yearNavButtonDisabled]}>
              <Ionicons name="chevron-back" size={18} color={colors.text} />
            </PressDim>
            <ThemedText type="smallBold">{year}</ThemedText>
            <PressDim
              onPress={() => {
                if (!canGoNextYear) return;
                Haptics.selectionAsync();
                setYear((y) => y + 1);
              }}
              disabled={!canGoNextYear}
              accessibilityRole="button"
              accessibilityLabel={t('history.nextYear')}
              accessibilityState={{ disabled: !canGoNextYear }}
              hitSlop={6}
              style={[styles.yearNavButton, !canGoNextYear && styles.yearNavButtonDisabled]}>
              <Ionicons name="chevron-forward" size={18} color={colors.text} />
            </PressDim>
          </View>
          <View style={styles.monthGrid}>
            {Array.from({ length: 12 }, (_, m) => {
              const future = year > now.getFullYear() || (year === now.getFullYear() && m > now.getMonth());
              const past =
                year < minimumDate.getFullYear() ||
                (year === minimumDate.getFullYear() && m < minimumDate.getMonth());
              const disabled = future || past;
              const selected = year === value.getFullYear() && m === value.getMonth();
              const label = new Date(year, m, 1).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
                month: 'short',
              });
              return (
                <PressDim
                  key={m}
                  onPress={() => {
                    if (disabled) return;
                    Haptics.selectionAsync();
                    onSelect(new Date(year, m, 1));
                    onClose();
                  }}
                  disabled={disabled}
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled }}
                  accessibilityLabel={label}
                  style={[
                    styles.monthCell,
                    selected && { backgroundColor: accentColor },
                    disabled && styles.monthCellDisabled,
                  ]}>
                  <ThemedText type="smallBold" style={selected && styles.monthCellTextSelected}>
                    {label}
                  </ThemedText>
                </PressDim>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Ported from CalcEI's ChoicePopup (PickerPopups.tsx) — same centered
// fade-in Modal, a title, and a plain list of options each checkmarked
// when active. This is what the type chip ("Day"/"Month") opens, instead
// of toggling directly on tap like the first attempt at this did.
function ChoicePopup<K extends string>({
  visible,
  title,
  options,
  value,
  accentColor,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: { key: K; label: string }[];
  value: K;
  accentColor: string;
  onSelect: (key: K) => void;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" style={styles.popupBackdrop} onPress={onClose}>
        <Pressable
          accessibilityRole="button"
          style={[styles.popupCard, { backgroundColor: colors.backgroundElement }]}
          onPress={(e) => e.stopPropagation()}>
          <ThemedText type="smallBold" style={styles.popupTitle}>
            {title}
          </ThemedText>
          {options.map((opt) => {
            const active = opt.key === value;
            return (
              <PressDim
                key={opt.key}
                onPress={() => {
                  Haptics.selectionAsync();
                  onSelect(opt.key);
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                // Solid fill + white text, same as every other "selected"
                // indicator on this screen (the Custom chip, the month
                // grid's selected cell) — the previous translucent
                // self-tinted version put text and background in the same
                // hue family, which measured well under WCAG AA contrast in
                // dark mode.
                style={[styles.choiceOption, active && { backgroundColor: accentColor }]}>
                <ThemedText
                  type="default"
                  style={[styles.choiceOptionLabel, active && styles.filterChipLabelSelected]}>
                  {opt.label}
                </ThemedText>
                {active && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
              </PressDim>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Ported from CalcEI's DateRangePopup — From/To rows, each opening the same
// native Android day picker the Day-mode value chip already uses, plus
// Cancel/Apply. `to` defaults to today and `from` to the oldest recorded
// day on first open, rather than starting blank, since there's no reason
// to make the user re-pick bounds they'd likely want anyway.
function DateRangePopup({
  visible,
  from,
  to,
  minimumDate,
  maximumDate,
  accentColor,
  onApply,
  onClose,
}: {
  visible: boolean;
  from: string;
  to: string;
  minimumDate: Date;
  maximumDate: Date;
  accentColor: string;
  onApply: (from: string, to: string) => void;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const { colors } = useAppTheme();
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);
  const { confirm, modal: confirmModal } = useConfirmModal();
  // Reset the draft to the last-applied range each time the popup opens,
  // same "compare visible to previous visible" recipe MonthPickerPopup
  // uses to avoid a setState-in-effect.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setDraftFrom(from);
      setDraftTo(to);
    }
  }

  const openField = (value: string, onPick: (dateStr: string) => void) => {
    Haptics.selectionAsync();
    openDayPicker({
      value: parseDate(value),
      minimumDate,
      maximumDate,
      onPick: (date) => onPick(formatDate(date)),
    });
  };

  // Back press only, same as CalcEI's DateRangePopup: Cancel and tapping
  // outside stay immediate, and an unchanged range closes without asking.
  const handleBackPress = () => {
    if (draftFrom === from && draftTo === to) {
      onClose();
      return;
    }
    confirm({
      title: t('common.discardTitle'),
      body: t('common.discardBody'),
      confirmLabel: t('common.discard'),
      cancelLabel: t('common.keepEditing'),
      onConfirm: onClose,
    });
  };

  return (
    <>
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleBackPress}>
      <Pressable accessibilityRole="button" style={styles.popupBackdrop} onPress={onClose}>
        <Pressable
          accessibilityRole="button"
          style={[styles.popupCard, { backgroundColor: colors.backgroundElement }]}
          onPress={(e) => e.stopPropagation()}>
          <ThemedText type="smallBold" style={styles.popupTitle}>
            {t('history.customRange')}
          </ThemedText>
          <PressDim
            onPress={() => openField(draftFrom, setDraftFrom)}
            accessibilityRole="button"
            accessibilityLabel={`${t('history.from')}, ${dayLabelWithYear(draftFrom, locale)}`}
            style={[styles.rangeField, { backgroundColor: colors.backgroundSelected, borderColor: colors.border }]}>
            <ThemedText type="small" style={{ opacity: 0.7 }}>
              {t('history.from')}
            </ThemedText>
            <View style={styles.rangeFieldValue}>
              <Ionicons name="calendar-outline" size={14} color={colors.text} />
              <ThemedText type="smallBold">{dayLabelWithYear(draftFrom, locale)}</ThemedText>
            </View>
          </PressDim>
          <PressDim
            onPress={() => openField(draftTo, setDraftTo)}
            accessibilityRole="button"
            accessibilityLabel={`${t('history.to')}, ${dayLabelWithYear(draftTo, locale)}`}
            style={[styles.rangeField, { backgroundColor: colors.backgroundSelected, borderColor: colors.border }]}>
            <ThemedText type="small" style={{ opacity: 0.7 }}>
              {t('history.to')}
            </ThemedText>
            <View style={styles.rangeFieldValue}>
              <Ionicons name="calendar-outline" size={14} color={colors.text} />
              <ThemedText type="smallBold">{dayLabelWithYear(draftTo, locale)}</ThemedText>
            </View>
          </PressDim>
          <View style={styles.rangeActionsRow}>
            <PressDim
              onPress={() => {
                Haptics.selectionAsync();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('common.cancel')}
              style={[styles.rangeActionButton, { backgroundColor: colors.backgroundSelected }]}>
              <ThemedText type="smallBold">{t('common.cancel')}</ThemedText>
            </PressDim>
            <PressDim
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                // From can't land after To — swap rather than reject, same
                // as just picking them in the other order would produce.
                const [applyFrom, applyTo] = draftFrom <= draftTo ? [draftFrom, draftTo] : [draftTo, draftFrom];
                onApply(applyFrom, applyTo);
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('history.apply')}
              style={[styles.rangeActionButton, styles.rangeApplyButton, { backgroundColor: accentColor }]}>
              <ThemedText type="smallBold" style={styles.filterChipLabelSelected}>
                {t('history.apply')}
              </ThemedText>
            </PressDim>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
    {confirmModal}
    </>
  );
}

// CalcEI's own export-sheet shape ("Export · <period>" title with an
// explicit close X, not just a plain title + backdrop-tap-to-close like
// this screen's other popups, since the period here names what's about to
// be exported, not a filter being chosen) — reuses `popupBackdrop`/
// `popupCard` for the shell, same as every other popup on this screen. The
// two format rows (colored icon badge + bold label, spinner replacing them
// while exporting) are the same shape ByteUR's per-app screen used to own,
// just moved here — see this round's own note on why: exporting a whole
// period's usage shouldn't require drilling into "View App Usage" first.
function ExportMenu({
  period,
  periodLabel,
  fileSegment,
  disabled,
  locale,
  colors,
  t,
}: {
  period: PeriodDescriptor | null;
  periodLabel: string;
  fileSegment: string;
  disabled: boolean;
  locale: Locale;
  colors: ReturnType<typeof useAppTheme>['colors'];
  t: ReturnType<typeof useI18n>['t'];
}) {
  const db = useSQLiteContext();
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { confirm, modal: confirmModal } = useConfirmModal();

  const options: {
    key: 'csv' | 'pdf';
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    badgeColor: string;
    iconColor: string;
  }[] = [
    {
      key: 'csv',
      label: t('perApp.exportAsCsv'),
      icon: 'document-text',
      badgeColor: '#10B98122',
      iconColor: '#10B981',
    },
    {
      key: 'pdf',
      label: t('perApp.exportAsPdf'),
      icon: 'document',
      badgeColor: '#DC262622',
      iconColor: '#DC2626',
    },
  ];

  // Fetches this period's rows fresh on each pick, rather than keeping a
  // live subscription open for however long the Export menu might sit
  // unused — see `fetchPerAppUsage`'s own comment on why that's the point
  // of it being a plain async function and not another hook.
  const handlePick = async (kind: 'csv' | 'pdf') => {
    if (!period) return;
    Haptics.selectionAsync();
    setExporting(true);
    try {
      const rows = await fetchPerAppUsage(db, periodToParams(period));
      const fileName = buildExportFileName(t('perApp.exportFileWord'), fileSegment);
      if (kind === 'csv') {
        const csv = buildUsageReportCsv(rows, t, locale);
        await shareUsageReportCsv(csv, t('perApp.exportDialogTitle'), fileName);
      } else {
        const html = buildUsageReportHtml(rows, t, locale);
        await shareUsageReportPdf(html, t('perApp.exportDialogTitle'), fileName);
      }
      setOpen(false);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      confirm({
        title: t('perApp.exportFailedTitle'),
        body: t('perApp.exportFailedBody'),
        confirmLabel: t('common.ok'),
        tone: 'accent',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PressDim
        onPress={() => {
          if (disabled) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={t('perApp.exportReport')}
        disabled={disabled}
        hitSlop={4}
        style={[
          styles.exportTrigger,
          { backgroundColor: colors.backgroundElement, borderColor: colors.border },
        ]}>
        {/* Disabled used to dim the whole button (bg+border+icon) to 40%
            opacity — but the card's own shell already has barely any
            contrast against the header to begin with (~1.1:1, white-ish on
            off-white), so the icon alone was carrying the button's visual
            shape. Fading everything together left no visible control at
            all, just a faint gray smudge. Dimming only the icon color (to
            the same muted token used for secondary/inactive content
            elsewhere, e.g. the "New" badge on per-app.tsx) keeps the
            button's shell legible while still reading as inactive. */}
        <Ionicons name="download-outline" size={20} color={disabled ? colors.textSecondary : colors.text} />
      </PressDim>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!exporting) setOpen(false);
        }}>
        <Pressable
          accessibilityRole="button"
          style={styles.exportBackdrop}
          onPress={() => !exporting && setOpen(false)}>
          <Pressable
            accessibilityRole="button"
            style={[styles.popupCard, { backgroundColor: colors.backgroundElement }]}
            onPress={(e) => e.stopPropagation()}>
            <View style={styles.exportHeader}>
              <ThemedText type="smallBold" style={styles.exportHeaderTitle} numberOfLines={1}>
                {t('history.exportTitle')} · {periodLabel}
              </ThemedText>
              <PressDim
                onPress={() => !exporting && setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                hitSlop={10}
                style={styles.exportCloseButton}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </PressDim>
            </View>
            {exporting ? (
              <View style={styles.exportSpinner}>
                <ActivityIndicator />
              </View>
            ) : (
              options.map((opt) => (
                <PressDim
                  key={opt.key}
                  accessibilityRole="button"
                  accessibilityLabel={opt.label}
                  onPress={() => handlePick(opt.key)}
                  style={[styles.exportOption, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <View style={[styles.exportOptionIcon, { backgroundColor: opt.badgeColor }]}>
                    <Ionicons name={opt.icon} size={22} color={opt.iconColor} />
                  </View>
                  <ThemedText type="smallBold">{opt.label}</ThemedText>
                </PressDim>
              ))
            )}
          </Pressable>
        </Pressable>
      </Modal>
      {confirmModal}
    </>
  );
}

export default function HistoryScreen() {
  // Tapping the already-active tab scrolls back to the top.
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);
  const { t, locale } = useI18n();
  const { colors, gradientColors } = useAppTheme();
  const { openUsageAccessSettings } = useNetworkUsage();
  const { hasAccess, isLoading, availableDates, dataVersion, selectedDate, selectedTotals, selectDate } =
    useUsageHistory();
  // Same darkened pair Home uses for its usage-row accent stripes — kept
  // consistent across both screens rather than introducing a second
  // accent-color convention.
  const heroColors = gradientColors.map((c) => darkenForContrast(c)) as [string, string];
  const accentColor = heroColors[0];
  // accentColor is darkened for white-text-on-fill use (selected day chip,
  // the month-grid's selected cell) — the filter row's value chip is plain
  // colored text on the card's own neutral surface instead, which needs the
  // surface-aware blend or it goes unreadably dark in dark mode on some
  // gradient variants (same bug/fix as UsageRow's icon).
  const chipTextColor = mixTowardText(accentColor, colors.text);

  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const currentMonthKey = formatMonth(new Date());
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [rangePickerOpen, setRangePickerOpen] = useState(false);
  // Custom is layered on top of periodMode, not a third PeriodMode value —
  // same shape as CalcEI's `value.custom` boolean alongside `value.preset`:
  // the Day/Month type+value chips keep showing (dimmed) whatever they'd
  // revert to, rather than being replaced outright while Custom is active.
  const [customActive, setCustomActive] = useState(false);
  const [customFrom, setCustomFrom] = useState<string | null>(null);
  const [customTo, setCustomTo] = useState<string | null>(null);
  const { totals: monthTotals } = useMonthTotals(selectedMonth, dataVersion);
  const { totals: rangeTotals } = useRangeTotals(customFrom, customTo, dataVersion);
  const activeTotals = customActive ? rangeTotals : periodMode === 'day' ? selectedTotals : monthTotals;
  // m7: independent of the Day/Month/Custom filter above — always a fixed
  // trailing window ending today, not whatever period is currently selected.
  const [trendWindow, setTrendWindow] = useState<7 | 30>(7);
  const { points: trendPoints } = useDeviceUsageTrend(trendWindow, dataVersion);
  const trendTotalBytes = trendPoints.reduce((sum, p) => sum + p.bytes, 0);
  // Oldest month with any recorded data — bounds the month-picker popup's
  // year navigation the same way the day picker's minimumDate bounds the
  // day view, so it's never possible to land on an empty month with no way
  // to tell whether that's "really empty" or "never queried."
  const oldestMonthKey =
    availableDates.length > 0 ? availableDates[availableDates.length - 1].slice(0, 7) : currentMonthKey;

  // What the Day/Month/Custom filter row currently resolves to — the same
  // thing "View App Usage" below already derives inline, factored out here
  // so the new header export button (which needs the identical period, not
  // a filtered/narrowed view of it) can't drift out of sync with it. `null`
  // only when Day mode has no selected date yet (no recorded data at all).
  const currentPeriod: PeriodDescriptor | null =
    customActive && customFrom && customTo
      ? { kind: 'range', from: customFrom, to: customTo }
      : periodMode === 'day'
        ? selectedDate
          ? { kind: 'day', date: selectedDate }
          : null
        : { kind: 'month', month: selectedMonth };
  const currentPeriodLabel = currentPeriod
    ? periodDisplayLabel(currentPeriod, availableDates, locale, t)
    : '';
  const currentPeriodFileSegment = currentPeriod ? periodFileSegment(currentPeriod, locale) : '';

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

  // FilterChip's own PressDim already fires the tap haptic — these only
  // handle the revert-custom-first logic, not a second haptic.
  const handleTypeChipPress = () => {
    setCustomActive(false);
    setTypePickerOpen(true);
  };

  const handleValueChipPress = () => {
    setCustomActive(false);
    if (periodMode === 'day') handleCalendarPress();
    else setMonthPickerOpen(true);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <ThemedText type="title" style={[styles.title, styles.titleFlex]}>
            {t('history.title')}
          </ThemedText>
          <ExportMenu
            period={currentPeriod}
            periodLabel={currentPeriodLabel}
            fileSegment={currentPeriodFileSegment}
            disabled={!hasAccess || !currentPeriod}
            locale={locale}
            colors={colors}
            t={t}
          />
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {!hasAccess ? (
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
                style={[styles.enableButton, { backgroundColor: accentColor }]}>
                <ThemedText type="smallBold" style={styles.onAccentText}>
                  {t('home.enableButton')}
                </ThemedText>
              </PressScale>
            </ThemedView>
          ) : isLoading ? (
            <HistorySkeleton />
          ) : availableDates.length === 0 ? (
            <ThemedView
              type="backgroundElement"
              style={[styles.permissionCard, { borderWidth: 1, borderColor: colors.border }]}>
              <ThemedText type="default">{t('history.noHistoryYet')}</ThemedText>
            </ThemedView>
          ) : (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filterScrollView}
                contentContainerStyle={styles.filterRow}>
                <FilterChip
                  icon={<Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />}
                  label={periodMode === 'day' ? t('history.day') : t('history.month')}
                  dimmed={customActive}
                  onPress={handleTypeChipPress}
                />
                <FilterChip
                  label={
                    periodMode === 'day'
                      ? selectedDayLabel(selectedDate, availableDates, locale, t)
                      : monthLabel(selectedMonth, locale)
                  }
                  color={chipTextColor}
                  dimmed={customActive}
                  onPress={handleValueChipPress}
                />
                <FilterChip
                  label={t('history.custom')}
                  selected={customActive}
                  fillColor={accentColor}
                  onPress={() => setRangePickerOpen(true)}
                />
              </ScrollView>

              <ChoicePopup
                visible={typePickerOpen}
                title={t('history.period')}
                options={[
                  { key: 'day' as PeriodMode, label: t('history.day') },
                  { key: 'month' as PeriodMode, label: t('history.month') },
                ]}
                value={periodMode}
                accentColor={accentColor}
                onSelect={setPeriodMode}
                onClose={() => setTypePickerOpen(false)}
              />

              <MonthPickerPopup
                visible={monthPickerOpen}
                value={parseMonthKey(selectedMonth)}
                minimumDate={parseMonthKey(oldestMonthKey)}
                accentColor={accentColor}
                onClose={() => setMonthPickerOpen(false)}
                onSelect={(date) => setSelectedMonth(formatMonth(date))}
              />

              <DateRangePopup
                visible={rangePickerOpen}
                from={customFrom ?? availableDates[availableDates.length - 1]}
                to={customTo ?? availableDates[0]}
                minimumDate={parseDate(availableDates[availableDates.length - 1])}
                maximumDate={parseDate(availableDates[0])}
                accentColor={accentColor}
                onApply={(from, to) => {
                  setCustomFrom(from);
                  setCustomTo(to);
                  setCustomActive(true);
                }}
                onClose={() => setRangePickerOpen(false)}
              />

              <UsageRow
                label={t('home.mobileData')}
                icon="cellular-outline"
                rxBytes={activeTotals.mobileRxBytes}
                txBytes={activeTotals.mobileTxBytes}
                accentColor={heroColors[0]}
              />
              <UsageRow
                label={t('home.wifi')}
                icon="wifi-outline"
                rxBytes={activeTotals.wifiRxBytes}
                txBytes={activeTotals.wifiTxBytes}
                accentColor={heroColors[1]}
              />
              <PressScale
                onPress={() => {
                  Haptics.selectionAsync();
                  if (currentPeriod) {
                    router.push({ pathname: '/per-app', params: periodToParams(currentPeriod) });
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={t('home.viewAppUsage')}
                style={[styles.viewAppUsageRow, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <ThemedText type="smallBold">{t('home.viewAppUsage')}</ThemedText>
                <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
              </PressScale>

              {/* Independent of the Day/Month/Custom filter above (see
                  trendWindow's own comment) — its own small card rather
                  than folded into the filtered UsageRows, since it answers
                  a different question ("is this climbing?" vs "what was
                  this period's total?"). */}
              <View
                style={[
                  styles.trendCard,
                  { backgroundColor: colors.backgroundElement, borderColor: colors.border },
                ]}>
                <View style={styles.trendHeader}>
                  <ThemedText type="smallBold">{t('history.trend')}</ThemedText>
                  <View style={styles.trendToggle}>
                    <TrendToggleChip
                      label={t('history.trend7Days')}
                      selected={trendWindow === 7}
                      accentColor={accentColor}
                      onPress={() => setTrendWindow(7)}
                    />
                    <TrendToggleChip
                      label={t('history.trend30Days')}
                      selected={trendWindow === 30}
                      accentColor={accentColor}
                      onPress={() => setTrendWindow(30)}
                    />
                  </View>
                </View>
                <TrendChart
                  data={trendPoints}
                  accessibilityLabel={`${t(trendWindow === 7 ? 'history.trendSummary7' : 'history.trendSummary30')}, ${formatBytes(trendTotalBytes, locale)}`}
                />
                <ThemedText type="small" style={[styles.trendSummary, { color: colors.textSecondary }]}>
                  {t(trendWindow === 7 ? 'history.trendSummary7' : 'history.trendSummary30')}:{' '}
                  {formatBytes(trendTotalBytes, locale)}
                </ThemedText>
              </View>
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
    minHeight: HeaderMinHeight,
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
  title: {
    fontSize: 28,
    lineHeight: 34,
  },
  titleFlex: {
    flex: 1,
  },
  exportTrigger: {
    width: 40,
    height: 40,
    borderRadius: Spacing.three,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    paddingBottom: Spacing.three,
  },
  exportHeaderTitle: {
    flex: 1,
  },
  exportCloseButton: {
    padding: Spacing.one,
    marginRight: -Spacing.one,
  },
  exportOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    marginTop: Spacing.two,
  },
  exportOptionIcon: {
    width: 42,
    height: 42,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportSpinner: {
    paddingVertical: Spacing.six,
    alignItems: 'center',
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
  // The padding in filterRow gives the chips' hitSlop room inside the ScrollView, which would
  // clip it; the negative margin keeps the spacing around the row unchanged.
  filterScrollView: {
    flexGrow: 0,
    marginVertical: -6,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: 6,
  },
  filterChip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.five,
    borderWidth: 1,
  },
  filterChipLabel: {
    fontSize: 13,
  },
  filterChipLabelSelected: {
    color: '#FFFFFF',
  },
  choiceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  choiceOptionLabel: {
    fontSize: 14,
  },
  rangeField: {
    gap: Spacing.half,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  rangeFieldValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  rangeActionsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  rangeActionButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  rangeApplyButton: {
    flex: 1.4,
  },
  // CalcEI's own shared "Popup"/SortMenu backdrop (PickerPopups.tsx,
  // SortMenu.tsx) uses `spacing['2xl']` (32) side padding for every "pick
  // one" menu — period type, month, custom range, avatar, sort — not the
  // 24 the export dialog uses below, and not a wider 64. Spacing.five (32)
  // matches that exactly.
  popupBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    padding: Spacing.five,
  },
  // Same shell as `popupBackdrop`, but Spacing.four (24) side padding, not
  // Spacing.six (64) — matches CalcEI's own export dialog's real margin
  // (`spacing.xl`, 24, in KeyboardSheet.tsx's `dialogWrap`). `popupBackdrop`
  // itself stays untouched for the other (deliberately narrower) picker
  // popups on this screen — this dialog is meant to read as a wide card
  // close to CalcEI's own, not a compact picker menu.
  exportBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  popupCard: {
    borderRadius: Spacing.four,
    padding: Spacing.three,
  },
  popupTitle: {
    padding: Spacing.two,
    paddingBottom: Spacing.three,
  },
  yearNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.two,
    paddingBottom: Spacing.two,
  },
  yearNavButton: {
    width: 36,
    height: 36,
    borderRadius: Spacing.five,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearNavButtonDisabled: {
    opacity: 0.3,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  monthCell: {
    width: '33.33%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
  },
  monthCellDisabled: {
    opacity: 0.3,
  },
  monthCellTextSelected: {
    color: '#FFFFFF',
  },
  permissionCard: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.three,
    ...CardShadow,
  },
  skeleton: {
    gap: Spacing.three,
  },
  skeletonCard: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
    ...CardShadow,
  },
  skeletonChips: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  skeletonChip: {
    height: 36,
    borderRadius: Spacing.five,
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
    ...CardShadow,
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
