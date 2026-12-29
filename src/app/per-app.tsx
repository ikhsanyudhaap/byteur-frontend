import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { memo, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { PopupTitle } from '@/components/popup-title';
import { PressDim } from '@/components/press-dim';
import { Bone, SkeletonPulse } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, HeaderMinHeight, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePerAppUsage, type FlagKind, type PerAppRow } from '@/hooks/usePerAppUsage';
import { useTransitionDone } from '@/hooks/useTransitionDone';
import { useI18n } from '@/i18n/I18nContext';
import type { SensitivePermission } from '@/modules/network-usage-reader';
import { darkenForContrast, mixTowardText } from '@/utils/color';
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
  fillColor,
  colors,
  t,
}: {
  mode: SortMode;
  onChange: (mode: SortMode) => void;
  accentColor: string;
  // Separate from accentColor: accentColor is mixed toward colors.text for
  // use as colored-text-on-plain-surface (the trigger button's icon/border
  // here), which has no contrast guarantee as a solid fill behind white
  // text — measured as low as 4.05:1 in dark mode (fails WCAG AA 4.5:1)
  // when the active row used accentColor for both. fillColor is the same
  // solid-fill-plus-white-text convention as the Custom chip and month-grid
  // cell on history.tsx (verified 6.99:1 worst case across every gradient
  // variant, both themes).
  fillColor: string;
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
            <PopupTitle icon="swap-vertical-outline" style={styles.sortTitle}>
              {t('perApp.sortBy')}
            </PopupTitle>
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
                  style={[styles.sortOption, active && { backgroundColor: fillColor }]}>
                  <ThemedText type="default" style={active && styles.sortOptionLabelSelected}>
                    {opt.label}
                  </ThemedText>
                  {active && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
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

// React.memo'd — per-app.tsx's FlatList can show every installed app (can
// run into the hundreds on a real device), and `visibleRows` is recomputed
// on every search/sort change without rebuilding the underlying `app`
// objects themselves, so an unaffected row's props stay referentially
// identical across those re-renders and this skips re-rendering it.
const AppRow = memo(function AppRow({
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
  const { t, locale } = useI18n();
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
    formatBytes(app.totalBytes, locale),
  ]
    .filter(Boolean)
    .join(', ');
  return (
    // No layout/entering/exiting animation here — Reanimated's FadeIn/FadeOut/LinearTransition on
    // a FlatList row clashed with its cell recycling on-device (rows briefly rendered on top of
    // each other, overlapping text, same bug confirmed via screenshot on CalcEI's equivalent
    // screen), on top of reading as stutter once this list gets long. Every search/sort change
    // just swaps the row set instantly now, the same way across both triggers.
    <View>
    <PressDim
      onPress={() => {
        Haptics.selectionAsync();
        router.push({ pathname: '/app-detail', params: { packageName: app.packageName, appLabel: app.appLabel } });
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={styles.row}>
      <View style={styles.rowHeader}>
        <AppIcon packageName={app.packageName} size={24} />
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
        <View style={styles.statCell}>
          <ThemedText type="small" style={styles.statLabel}>
            {t('home.mobileData')}
          </ThemedText>
          <ThemedText type="small" style={styles.statValue}>
            {formatBytes(app.mobileTotalBytes, locale)}
          </ThemedText>
        </View>
        {/* The badge (or lack of one) is driven entirely by the background
            portion of these numbers, not the totals on this side — surfacing
            it is what actually lets someone verify the flag is working,
            instead of just trusting a total-vs-badge mismatch that looks
            wrong at a glance but usually just means the traffic was
            foreground. Combined across both channels (not split per-channel
            like Mobile Data/Wi-Fi) to stay one short line per app. */}
        <View style={styles.statCell}>
          <ThemedText type="small" style={[styles.statLabel, styles.backgroundStatText]}>
            {t('perApp.foreground')}
          </ThemedText>
          <ThemedText type="small" style={[styles.statValue, styles.backgroundStatText]}>
            {formatBytes(app.mobileForegroundBytes + app.wifiForegroundBytes, locale)}
          </ThemedText>
        </View>
      </View>
      <View style={styles.statsRow}>
        <View style={styles.statCell}>
          <ThemedText type="small" style={styles.statLabel}>
            {t('home.wifi')}
          </ThemedText>
          <ThemedText type="small" style={styles.statValue}>
            {formatBytes(app.wifiTotalBytes, locale)}
          </ThemedText>
        </View>
        <View style={styles.statCell}>
          <ThemedText type="small" style={[styles.statLabel, styles.backgroundStatText]}>
            {t('perApp.background')}
          </ThemedText>
          <ThemedText type="small" style={[styles.statValue, styles.backgroundStatText]}>
            {formatBytes(app.mobileBackgroundBytes + app.wifiBackgroundBytes, locale)}
          </ThemedText>
        </View>
      </View>
    </PressDim>
    </View>
  );
});

// Enough rows to fill a tall phone; the container clips the rest.
const SKELETON_ROWS = Array.from({ length: 12 }, (_, i) => i);

/** Same sizes as the search row and AppRow, so nothing moves when the list replaces it. */
function PerAppSkeleton() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      style={styles.skeleton}>
      <View style={[styles.searchRow, { borderBottomColor: colors.border }]}>
        <View style={[styles.searchBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]} />
        <View style={[styles.sortTrigger, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]} />
      </View>
      <SkeletonPulse style={styles.skeletonList}>
        {SKELETON_ROWS.map((row) => (
          <View key={row} style={styles.row}>
            <View style={styles.skeletonName}>
              <Bone style={styles.skeletonIcon} />
              <Bone style={{ width: row % 2 === 0 ? '45%' : '32%' }} />
            </View>
            {[0, 1].map((line) => (
              <View key={line} style={[styles.statsRow, styles.skeletonStats]}>
                {[0, 1].map((cell) => (
                  <View key={cell} style={styles.statCell}>
                    <Bone style={[styles.skeletonStat, { width: '42%' }]} />
                    <Bone style={[styles.skeletonStat, { width: '32%' }]} />
                  </View>
                ))}
              </View>
            ))}
          </View>
        ))}
      </SkeletonPulse>
    </View>
  );
}

export default function PerAppScreen() {
  const { date, month, from, to } = useLocalSearchParams<{
    date?: string;
    month?: string;
    from?: string;
    to?: string;
  }>();
  const { t } = useI18n();
  const { colors, gradientColors } = useAppTheme();

  const { rows, loading } = usePerAppUsage({ date, month, from, to });
  const transitionDone = useTransitionDone();
  const accentColor = mixTowardText(gradientColors[0], colors.text);
  const sortFillColor = darkenForContrast(gradientColors[0]);
  const flaggedBg = `${gradientColors[0]}22`;

  const [search, setSearch] = useState('');
  // The input stays bound to the raw state so typing never lags; only the
  // filtering below waits for typing to pause.
  const debouncedSearch = useDebouncedValue(search, 300);
  const [sortMode, setSortMode] = useState<SortMode>('usage-desc');
  const visibleRows = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const filtered = query
      ? rows.filter((app) => app.appLabel.toLowerCase().includes(query))
      : rows;
    return sortRows(filtered, sortMode);
  }, [rows, debouncedSearch, sortMode]);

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
          <ThemedText type="title" style={[styles.title, styles.titleFlex]}>
            {t('perApp.title')}
          </ThemedText>
        </View>

        {loading || !transitionDone ? (
          <PerAppSkeleton />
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
                {search.length > 0 && (
                  <PressDim
                    onPress={() => { Haptics.selectionAsync(); setSearch(''); }}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.clearSearch')}
                    hitSlop={10}>
                    <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
                  </PressDim>
                )}
              </View>
              <SortMenu
                mode={sortMode}
                onChange={setSortMode}
                accentColor={accentColor}
                fillColor={sortFillColor}
                colors={colors}
                t={t}
              />
            </View>

            <FlatList
              data={visibleRows}
              keyExtractor={(app) => app.packageName}
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <AppRow
                  app={item}
                  accentColor={accentColor}
                  flaggedBg={flaggedBg}
                  colors={colors}
                />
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
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  skeleton: {
    flex: 1,
    overflow: 'hidden',
  },
  skeletonList: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  // Heights of the app icon (24) and the stat lines (17).
  skeletonName: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  skeletonIcon: {
    width: 24,
    height: 24,
  },
  skeletonStats: {
    height: 17,
    alignItems: 'center',
  },
  skeletonStat: {
    height: 9,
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
  // Matches CalcEI's own SortMenu.tsx backdrop padding (`spacing['2xl']`,
  // 32) — same "pick one" menu shape, not the wider 64 this used to be.
  sortBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    padding: Spacing.five,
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
  sortOptionLabelSelected: {
    color: '#FFFFFF',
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
    gap: Spacing.two,
  },
  // Each half of a stats row is its own label-left/value-right pair, not one
  // "Label: value" sentence — a sentence's value lands at a different x
  // position on every row depending on the label's own width ("Mobile
  // Data: " vs "Wi-Fi: "), so the actual numbers never lined up scanning
  // down the list. Splitting into a flex cell with space-between puts every
  // row's value flush against the same two edges (the row's midpoint and
  // its right edge) instead.
  statCell: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  // Smaller than the shared `small` type's 14/20 (ThemedText) — a per-row
  // override, not a change to `small` itself, since that type is shared
  // app-wide. Keeps these two value rows from reading as cramped once a
  // row holds 4 stat values across 2 lines, without shrinking the app
  // name above (`rowLabel`, `type="smallBold"`, untouched at 14).
  statLabel: {
    opacity: 0.7,
    fontSize: 12,
    lineHeight: 17,
  },
  // Tabular figures so the digits themselves line up row to row, not just
  // the value's left edge — "937.4 MB" and "33.3 GB" would otherwise jitter
  // against each other under a proportional-width font.
  statValue: {
    opacity: 0.7,
    fontSize: 12,
    lineHeight: 17,
    fontVariant: ['tabular-nums'],
  },
  // 0.6 is the lowest step that clears WCAG AA (4.5:1) on both themes' background; 0.5 was
  // 3.5:1 in light mode.
  backgroundStatText: {
    opacity: 0.6,
  },
});
