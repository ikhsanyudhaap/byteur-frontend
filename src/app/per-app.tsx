import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressDim } from '@/components/press-dim';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { usePerAppUsage, type FlagKind, type PerAppRow } from '@/hooks/usePerAppUsage';
import { useTransitionDone } from '@/hooks/useTransitionDone';
import { useI18n } from '@/i18n/I18nContext';
import { buildUsageReportCsv, buildUsageReportHtml, shareUsageReportCsv, shareUsageReportPdf } from '@/lib/exportReport';
import NetworkUsageReader from '@/modules/network-usage-reader';
import type { SensitivePermission } from '@/modules/network-usage-reader';
import { mixTowardText } from '@/utils/color';
import { formatBytes } from '@/utils/formatBytes';

const PERMISSION_ICONS: Record<SensitivePermission, keyof typeof Ionicons.glyphMap> = {
  location: 'location-outline',
  camera: 'camera-outline',
  microphone: 'mic-outline',
  contacts: 'people-outline',
  sms: 'chatbubble-outline',
  call_log: 'call-outline',
};

function permissionLabel(permission: SensitivePermission, t: ReturnType<typeof useI18n>['t']): string {
  switch (permission) {
    case 'location':
      return t('perApp.permissionLocation');
    case 'camera':
      return t('perApp.permissionCamera');
    case 'microphone':
      return t('perApp.permissionMicrophone');
    case 'contacts':
      return t('perApp.permissionContacts');
    case 'sms':
      return t('perApp.permissionSms');
    case 'call_log':
      return t('perApp.permissionCallLog');
  }
}

type SortMode = 'usage-desc' | 'usage-asc' | 'alpha-asc' | 'alpha-desc';

const SORT_ICONS: Record<SortMode, keyof typeof MaterialCommunityIcons.glyphMap> = {
  'usage-desc': 'sort-numeric-descending',
  'usage-asc': 'sort-numeric-ascending',
  'alpha-asc': 'sort-alphabetical-ascending',
  'alpha-desc': 'sort-alphabetical-descending',
};

function sortRows(rows: PerAppRow[], mode: SortMode): PerAppRow[] {
  const sorted = [...rows];
  switch (mode) {
    case 'usage-desc':
      return sorted.sort((a, b) => b.totalBytes - a.totalBytes);
    case 'usage-asc':
      return sorted.sort((a, b) => a.totalBytes - b.totalBytes);
    case 'alpha-asc':
      return sorted.sort((a, b) => a.appLabel.localeCompare(b.appLabel));
    case 'alpha-desc':
      return sorted.sort((a, b) => b.appLabel.localeCompare(a.appLabel));
  }
}

// One compact bordered icon button, same shape as the badge triggers
// elsewhere in the app — shows the icon for the *current* sort so it
// visibly changes when another option is picked, rather than always
// looking like the same static "sort" glyph. Opens a centered fade-in
// dialog with the active option checkmarked. No text input inside the
// dialog itself, so a plain Modal is fine here — this is specifically the
// input-free popup case, not a form that would need its own route.
function SortMenu({
  mode,
  onChange,
  accentColor,
  colors,
  t,
}: {
  mode: SortMode;
  onChange: (mode: SortMode) => void;
  accentColor: string;
  colors: ReturnType<typeof useAppTheme>['colors'];
  t: ReturnType<typeof useI18n>['t'];
}) {
  const [open, setOpen] = useState(false);
  const options: { key: SortMode; label: string }[] = [
    { key: 'usage-desc', label: t('perApp.sortUsageDesc') },
    { key: 'usage-asc', label: t('perApp.sortUsageAsc') },
    { key: 'alpha-asc', label: t('perApp.sortAlphaAsc') },
    { key: 'alpha-desc', label: t('perApp.sortAlphaDesc') },
  ];

  return (
    <>
      <PressDim
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={t('perApp.sortBy')}
        style={[styles.sortTrigger, { borderColor: accentColor, backgroundColor: colors.backgroundElement }]}>
        <MaterialCommunityIcons name={SORT_ICONS[mode]} size={20} color={accentColor} />
      </PressDim>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityRole="button"
          style={styles.sortBackdrop}
          onPress={() => setOpen(false)}>
          <Pressable
            accessibilityRole="button"
            style={[styles.sortCard, { backgroundColor: colors.backgroundElement }]}
            onPress={(e) => e.stopPropagation()}>
            <ThemedText type="smallBold" style={styles.sortTitle}>
              {t('perApp.sortBy')}
            </ThemedText>
            {options.map((opt) => {
              const active = opt.key === mode;
              return (
                <PressDim
                  key={opt.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    Haptics.selectionAsync();
                    onChange(opt.key);
                    setOpen(false);
                  }}
                  style={[styles.sortOption, active && { backgroundColor: `${accentColor}26` }]}>
                  <ThemedText type="default" style={active && { color: accentColor }}>
                    {opt.label}
                  </ThemedText>
                  {active && <Ionicons name="checkmark" size={18} color={accentColor} />}
                </PressDim>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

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

function AppRow({
  app,
  accentColor,
  flaggedBg,
  colors,
}: {
  app: PerAppRow;
  accentColor: string;
  flaggedBg: string;
  colors: ReturnType<typeof useAppTheme>['colors'];
}) {
  const { t } = useI18n();
  const badgeText = flagBadgeText(app.flag, t);
  // Name alone left a screen-reader user with no way to hear the New tag,
  // flag state, permissions, or usage total that sighted users see on the
  // same row — same comma-joined "name, key value(s)" shape CalcEI's own
  // data-row labels use (networth.tsx/goals.tsx/debts.tsx), not a new
  // convention. The icon row below is left unlabeled (decorative) since
  // its content is already spoken here.
  const percentileText =
    app.backgroundPercentile !== null
      ? `${t('perApp.percentilePrefix')} ${app.backgroundPercentile}% ${t('perApp.percentileSuffix')}`
      : null;
  const accessibilityLabel = [
    app.appLabel,
    app.isNew ? t('perApp.newTag') : null,
    badgeText,
    app.permissions.length > 0 ? app.permissions.map((p) => permissionLabel(p, t)).join(', ') : null,
    percentileText,
    formatBytes(app.totalBytes),
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <PressDim
      onPress={() => {
        Haptics.selectionAsync();
        NetworkUsageReader.openAppInfo(app.packageName);
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={styles.row}>
      <View style={styles.rowHeader}>
        <ThemedText type="smallBold" numberOfLines={1} style={styles.rowLabel}>
          {app.appLabel}
        </ThemedText>
        {app.isNew && (
          <View style={[styles.badge, { backgroundColor: colors.backgroundElement, borderWidth: 1, borderColor: colors.border }]}>
            <ThemedText type="small" style={[styles.badgeText, { color: colors.textSecondary }]}>
              {t('perApp.newTag')}
            </ThemedText>
          </View>
        )}
        {badgeText && (
          <View style={[styles.badge, { backgroundColor: flaggedBg }]}>
            <ThemedText type="small" style={[styles.badgeText, { color: accentColor }]}>
              {badgeText}
            </ThemedText>
          </View>
        )}
      </View>
      {app.permissions.length > 0 && (
        <View style={styles.permissionRow} importantForAccessibility="no-hide-descendants">
          {app.permissions.map((permission) => (
            <Ionicons
              key={permission}
              name={PERMISSION_ICONS[permission]}
              size={14}
              color={colors.textSecondary}
            />
          ))}
        </View>
      )}
      {percentileText && (
        <ThemedText
          type="small"
          style={[styles.percentileText, { color: accentColor }]}
          importantForAccessibility="no-hide-descendants">
          {percentileText}
        </ThemedText>
      )}
      <View style={styles.statsRow}>
        <ThemedText type="small" style={styles.statText}>
          {t('home.mobileData')}: {formatBytes(app.mobileTotalBytes)}
        </ThemedText>
        {/* The badge (or lack of one) is driven entirely by the background
            portion of these numbers, not the totals on this side — surfacing
            it is what actually lets someone verify the flag is working,
            instead of just trusting a total-vs-badge mismatch that looks
            wrong at a glance but usually just means the traffic was
            foreground. Combined across both channels (not split per-channel
            like Mobile Data/Wi-Fi) to stay one short line per app. */}
        <ThemedText type="small" style={styles.backgroundStatText}>
          {t('perApp.foreground')}: {formatBytes(app.mobileForegroundBytes + app.wifiForegroundBytes)}
        </ThemedText>
      </View>
      <View style={styles.statsRow}>
        <ThemedText type="small" style={styles.statText}>
          {t('home.wifi')}: {formatBytes(app.wifiTotalBytes)}
        </ThemedText>
        <ThemedText type="small" style={styles.backgroundStatText}>
          {t('perApp.background')}: {formatBytes(app.mobileBackgroundBytes + app.wifiBackgroundBytes)}
        </ThemedText>
      </View>
    </PressDim>
  );
}

// Same shape as SortMenu above (centered fade-in Modal, backdrop-press to
// close) but an action menu, not a persistent mode picker — no option is
// ever "active," picking one just closes the menu and runs that export.
// Same two-format popup CalcEI's and CuanDesk's own Reports screens use
// (their ExportSheet/export-sheet dialogs): a colored icon badge per format
// (document-text/green for the spreadsheet-ish flat format, document/red
// for PDF — the same cross-app color convention both siblings already use,
// not reinvented here) and a spinner that replaces the options while the
// export is actually running, so a slow device can't look unresponsive or
// let a second tap queue a second export. Rows use PressDim, matching
// CuanDesk's own ExportSheet (not PressScale, despite having a visible
// bordered container — CuanDesk's own press-feedback note says POS screens
// stay dim-only; ByteUR has no PressScale precedent for a row like this
// either, SortMenu's own option rows above use PressDim too).
function ExportMenu({
  onExportCsv,
  onExportPdf,
  colors,
  t,
}: {
  onExportCsv: () => Promise<void>;
  onExportPdf: () => Promise<void>;
  colors: ReturnType<typeof useAppTheme>['colors'];
  t: ReturnType<typeof useI18n>['t'];
}) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const options: {
    key: 'csv' | 'pdf';
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    badgeColor: string;
    iconColor: string;
    run: () => Promise<void>;
  }[] = [
    {
      key: 'csv',
      label: t('perApp.exportAsCsv'),
      icon: 'document-text',
      badgeColor: '#10B98122',
      iconColor: '#10B981',
      run: onExportCsv,
    },
    {
      key: 'pdf',
      label: t('perApp.exportAsPdf'),
      icon: 'document',
      badgeColor: '#DC262622',
      iconColor: '#DC2626',
      run: onExportPdf,
    },
  ];

  const handlePick = async (run: () => Promise<void>) => {
    Haptics.selectionAsync();
    setExporting(true);
    try {
      await run();
      setOpen(false);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t('perApp.exportFailedTitle'), t('perApp.exportFailedBody'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PressDim
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={t('perApp.exportReport')}
        style={styles.exportButton}>
        <Ionicons name="share-outline" size={22} color={colors.text} />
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
          style={styles.sortBackdrop}
          onPress={() => !exporting && setOpen(false)}>
          <Pressable
            accessibilityRole="button"
            style={[styles.sortCard, { backgroundColor: colors.backgroundElement }]}
            onPress={(e) => e.stopPropagation()}>
            <ThemedText type="smallBold" style={styles.sortTitle}>
              {t('perApp.exportFormatTitle')}
            </ThemedText>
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
                  onPress={() => handlePick(opt.run)}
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
    </>
  );
}

export default function PerAppScreen() {
  const { date, month, from, to } = useLocalSearchParams<{
    date?: string;
    month?: string;
    from?: string;
    to?: string;
  }>();
  const { t, locale } = useI18n();
  const { colors, gradientColors } = useAppTheme();

  const { rows, loading } = usePerAppUsage({ date, month, from, to });
  const transitionDone = useTransitionDone();
  const accentColor = mixTowardText(gradientColors[0], colors.text);
  const flaggedBg = `${gradientColors[0]}22`;

  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('usage-desc');
  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = query
      ? rows.filter((app) => app.appLabel.toLowerCase().includes(query))
      : rows;
    return sortRows(filtered, sortMode);
  }, [rows, search, sortMode]);

  // Both export the full fetched set for this period (`rows`), not whatever
  // a search/sort has currently narrowed `visibleRows` down to — "export my
  // usage report" means the period's data, not a filtered subset the user
  // happens to be looking at right now.
  const handleExportCsv = async () => {
    const csv = buildUsageReportCsv(rows, t);
    await shareUsageReportCsv(csv, t('perApp.exportDialogTitle'));
  };
  const handleExportPdf = async () => {
    const html = buildUsageReportHtml(rows, t, locale);
    await shareUsageReportPdf(html, t('perApp.exportDialogTitle'));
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
            style={styles.backButton}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </PressDim>
          <ThemedText type="title" style={[styles.title, styles.titleFlex]}>
            {t('perApp.title')}
          </ThemedText>
          <ExportMenu
            onExportCsv={handleExportCsv}
            onExportPdf={handleExportPdf}
            colors={colors}
            t={t}
          />
        </View>

        {loading || !transitionDone ? (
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
          <>
            <View style={[styles.searchRow, { borderBottomColor: colors.border }]}>
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: colors.backgroundElement, borderColor: colors.border },
                ]}>
                <Ionicons name="search" size={16} color={colors.textSecondary} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder={t('perApp.searchPlaceholder')}
                  placeholderTextColor={colors.textSecondary}
                  autoCorrect={false}
                  accessibilityLabel={t('perApp.searchPlaceholder')}
                  style={[styles.searchInput, { color: colors.text }]}
                />
              </View>
              <SortMenu
                mode={sortMode}
                onChange={setSortMode}
                accentColor={accentColor}
                colors={colors}
                t={t}
              />
            </View>

            <FlatList
              data={visibleRows}
              keyExtractor={(app) => app.packageName}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <AppRow app={item} accentColor={accentColor} flaggedBg={flaggedBg} colors={colors} />
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              ListEmptyComponent={
                <View style={styles.centerFill}>
                  <ThemedText type="default" style={styles.emptyText}>
                    {t('perApp.noResults')}
                  </ThemedText>
                </View>
              }
            />
          </>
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
  titleFlex: {
    flex: 1,
  },
  exportButton: {
    padding: Spacing.one,
    marginRight: -Spacing.one,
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
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    // Small breathing room after the divider, same rhythm `searchRow` uses
    // for its own paddingTop right below `header`'s divider — not a
    // scroll-clip buffer (the divider itself is what the clip disappears
    // under now), just matching spacing after a divider line.
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    // The search row is a static sibling above the FlatList, not something
    // that scrolls with it — list content always ends up scrolling past
    // underneath it no matter how much buffer precedes the first row (that
    // was the earlier, wrong fix: more buffer only delays the same clip,
    // it doesn't remove it). A `borderBottomWidth`, matching `header`'s own
    // divider right above it, gives the clip a real visual edge to
    // disappear under instead of slicing mid-row in open space — the same
    // pattern `header`'s own divider already establishes for the title.
    paddingBottom: Spacing.three,
    borderBottomWidth: 1,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 40,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    fontSize: 14,
  },
  sortTrigger: {
    width: 40,
    height: 40,
    borderRadius: Spacing.three,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    padding: Spacing.six,
  },
  sortCard: {
    borderRadius: Spacing.four,
    padding: Spacing.two,
  },
  sortTitle: {
    padding: Spacing.three,
    paddingBottom: Spacing.two,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderRadius: Spacing.three,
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
  permissionRow: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  percentileText: {
    fontSize: 11,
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
    justifyContent: 'space-between',
  },
  // Smaller than the shared `small` type's 14/20 (ThemedText) — a per-row
  // override, not a change to `small` itself, since that type is shared
  // app-wide. Keeps these two value rows from reading as cramped once a
  // row holds 4 stat values across 2 lines, without shrinking the app
  // name above (`rowLabel`, `type="smallBold"`, untouched at 14).
  statText: {
    opacity: 0.7,
    fontSize: 12,
    lineHeight: 17,
  },
  backgroundStatText: {
    opacity: 0.5,
    fontSize: 12,
    lineHeight: 17,
  },
});
