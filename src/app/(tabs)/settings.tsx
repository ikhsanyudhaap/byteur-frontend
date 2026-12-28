import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useScrollToTop } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { Linking, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useConfirmModal } from '@/components/confirm-modal';
import { LogoMark } from '@/components/logo-mark';
import { PressDim } from '@/components/press-dim';
import { TabHeader } from '@/components/tab-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  BottomTabInset,
  CardShadow,
  Colors,
  type GradientVariantKey,
  GradientVariants,
  MaxContentWidth,
  Spacing,
} from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useDataLimitsSettings } from '@/hooks/useDataLimitsSettings';
import { CYCLE_START_DAY_MAX, CYCLE_START_DAY_MIN } from '@/lib/billingCycle';
import { useI18n } from '@/i18n/I18nContext';
import type { Locale } from '@/i18n/translations';
import { darkenForContrast, mixTowardText } from '@/utils/color';
import { localizeDecimal } from '@/utils/formatBytes';

// Decimal, matching formatBytes' own 1000-based convention.
const GB_BYTES = 1_000_000_000;

const PRIVACY_POLICY_URL: Record<Locale, string> = {
  en: 'https://chatutuk.com/byteur/privacy',
  id: 'https://chatutuk.com/byteur/id/privacy',
};

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, gradientColors } = useAppTheme();
  // Darkened for contrast — same reason as Home's hero card: a raw
  // gradient-variant color has no contrast guarantee against fixed white
  // label text.
  const selectedFill = darkenForContrast(gradientColors[0]);

  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  return (
    <PressDim
      onPress={handlePress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      hitSlop={5}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? selectedFill : colors.backgroundElement,
          borderColor: selected ? selectedFill : colors.border,
        },
      ]}>
      <ThemedText
        type="smallBold"
        style={selected ? styles.chipLabelSelected : undefined}>
        {label}
      </ThemedText>
    </PressDim>
  );
}

function SectionTitle({
  icon,
  accentColor,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  // Same surface-vs-gradient distinction as UsageRow's icon fix — accentColor
  // here is darkened for the card's stripe/selected-fill use, not for an
  // icon sitting on the card's own neutral surface.
  const iconColor = mixTowardText(accentColor, colors.text);
  return (
    <View style={styles.sectionTitleRow}>
      <Ionicons name={icon} size={16} color={iconColor} />
      <ThemedText type="smallBold">{children}</ThemedText>
    </View>
  );
}

function SectionCard({
  accentColor,
  children,
}: {
  accentColor: string;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  // Same shadow-carried-by-an-unclipped-wrapper split as UsageRow — the
  // inner card's own `overflow: 'hidden'` (for the accent stripe) would
  // otherwise clip Android's elevation shadow away entirely.
  return (
    <View style={[styles.sectionShadow, CardShadow]}>
      <ThemedView
        type="backgroundElement"
        style={[styles.section, { borderWidth: 1, borderColor: colors.border }]}>
        <View style={[styles.sectionAccent, { backgroundColor: accentColor }]} />
        <View style={styles.sectionContent}>{children}</View>
      </ThemedView>
    </View>
  );
}

// Same glyph, size and stroke as Mumet's selected Theme Color swatch, so the
// active option reads the same way across both apps. Decorative: the swatch's
// own radio role + selected state already tell a screen reader it's chosen.
function CheckIcon({ color }: { color: string }) {
  return (
    <Svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Path d="M20 6 9 17l-5-5" />
    </Svg>
  );
}

function GradientSwatch({
  variantKey,
  label,
  selected,
  onPress,
  lastInRow,
}: {
  variantKey: GradientVariantKey;
  label: string;
  selected: boolean;
  onPress: () => void;
  lastInRow: boolean;
}) {
  const { colors, scheme } = useAppTheme();
  // One check color per color scheme, not per gradient, so every swatch
  // looks the same when selected: white check + dark ring in light mode,
  // near-black check + light ring in dark mode (ring is colors.text).
  const checkColor = scheme === 'dark' ? Colors.dark.background : Colors.light.backgroundElement;
  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  return (
    <PressDim
      onPress={handlePress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[styles.swatchWrapper, !lastInRow && styles.swatchWrapperGap]}>
      <View
        style={[
          styles.swatchRing,
          { borderColor: selected ? colors.text : 'transparent' },
        ]}>
        <LinearGradient
          colors={GradientVariants[variantKey].colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.swatch}>
          {selected && <CheckIcon color={checkColor} />}
        </LinearGradient>
      </View>
      <ThemedText type="small" style={styles.swatchLabel}>
        {label}
      </ThemedText>
    </PressDim>
  );
}

// A blank/zero input means "no limit," not an error — avoids needing a
// separate on/off switch component just for this one feature. Saves on
// blur/submit, not on every keystroke, so typing "5" then "0" for "50"
// doesn't briefly save a 5GB limit mid-type.
function limitText(bytes: number, locale: Locale): string {
  return localizeDecimal(String(bytes / GB_BYTES), locale);
}

function LimitInputRow({
  label,
  valueBytes,
  onSave,
}: {
  label: string;
  valueBytes: number | null;
  onSave: (bytes: number | null) => void;
}) {
  const { t, locale } = useI18n();
  const { colors } = useAppTheme();
  const [text, setText] = useState(valueBytes !== null ? limitText(valueBytes, locale) : '');

  const { confirm, modal: confirmModal } = useConfirmModal();

  const commit = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      // Blank is the only case that clears a configured limit, so ask first;
      // Cancel puts the saved value back. Nothing saved means nothing to clear.
      if (valueBytes === null) return;
      confirm({
        icon: 'trash-outline',
        title: t('limits.removeTitle'),
        body: t('limits.removeBody'),
        confirmLabel: t('limits.remove'),
        cancelLabel: t('common.cancel'),
        onConfirm: () => onSave(null),
        onCancel: () => setText(limitText(valueBytes, locale)),
      });
      return;
    }
    // Indonesian keyboards type decimals with a comma ("5,5").
    const parsed = Number(trimmed.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      // Malformed, not blank — e.g. a stray second decimal separator left
      // mid-edit. Revert the display back to the last real stored value
      // instead of silently deleting a configured limit (confirmed real
      // bug: this used to treat any unparseable text the same as an
      // intentional clear).
      setText(valueBytes !== null ? limitText(valueBytes, locale) : '');
      return;
    }
    onSave(Math.round(parsed * GB_BYTES));
  };

  return (
    <View style={styles.limitRow}>
      <ThemedText type="default" style={styles.limitLabel}>
        {label}
      </ThemedText>
      <View style={[styles.limitInputBox, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          onEndEditing={commit}
          placeholder={t('limits.limitPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
          accessibilityLabel={label}
          style={[styles.limitInput, { color: colors.text }]}
        />
        <ThemedText type="small" themeColor="textSecondary">
          GB
        </ThemedText>
      </View>
      {confirmModal}
    </View>
  );
}

function CycleDayStepper({ value, onChange }: { value: number; onChange: (day: number) => void }) {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const step = (delta: number) => {
    const next = Math.min(Math.max(value + delta, CYCLE_START_DAY_MIN), CYCLE_START_DAY_MAX);
    if (next === value) return;
    Haptics.selectionAsync();
    onChange(next);
  };
  return (
    <View style={styles.stepperRow}>
      <PressDim
        onPress={() => step(-1)}
        accessibilityRole="button"
        accessibilityLabel={t('limits.decreaseDay')}
        hitSlop={8}
        style={[styles.stepperButton, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <Ionicons name="remove" size={16} color={colors.text} />
      </PressDim>
      <ThemedText type="smallBold" style={styles.stepperValue}>
        {value}
      </ThemedText>
      <PressDim
        onPress={() => step(1)}
        accessibilityRole="button"
        accessibilityLabel={t('limits.increaseDay')}
        hitSlop={8}
        style={[styles.stepperButton, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <Ionicons name="add" size={16} color={colors.text} />
      </PressDim>
    </View>
  );
}

// Opens in the phone's browser: release builds block INTERNET, so ByteUR can't load the page itself.
function PrivacyPolicyRow({ accentColor }: { accentColor: string }) {
  const { t, locale } = useI18n();
  const { colors } = useAppTheme();
  const { confirm, modal: confirmModal } = useConfirmModal();

  const open = async () => {
    Haptics.selectionAsync();
    const url = PRIVACY_POLICY_URL[locale];
    try {
      await Linking.openURL(url);
    } catch {
      // No browser on the phone: at least show the address.
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      confirm({
        icon: 'alert-circle-outline',
        title: t('settings.openPageFailedTitle'),
        body: url,
        confirmLabel: t('common.ok'),
        tone: 'accent',
      });
    }
  };

  return (
    <>
      <PressDim
        onPress={open}
        accessibilityRole="link"
        accessibilityLabel={t('settings.privacyPolicy')}
        hitSlop={14}
        style={styles.linkRow}>
        <Ionicons name="shield-checkmark-outline" size={20} color={mixTowardText(accentColor, colors.text)} />
        <ThemedText type="smallBold" style={styles.linkLabel}>
          {t('settings.privacyPolicy')}
        </ThemedText>
        <Ionicons name="open-outline" size={18} color={colors.textSecondary} />
      </PressDim>
      {confirmModal}
    </>
  );
}

export default function SettingsScreen() {
  // Tapping the already-active tab scrolls back to the top.
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);
  const {
    colorSchemePreference,
    setColorSchemePreference,
    gradientVariant,
    setGradientVariant,
    gradientColors,
  } = useAppTheme();
  const { locale, setLocale, t } = useI18n();
  const accentColor = darkenForContrast(gradientColors[0]);
  const {
    mobileLimitBytes,
    wifiLimitBytes,
    cycleStartDay,
    backgroundIntervalMinutes,
    digestFrequency,
    saveMobileLimit,
    saveWifiLimit,
    setCycleStartDay,
    setBackgroundIntervalMinutes,
    setDigestFrequency,
  } = useDataLimitsSettings();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <TabHeader title={t('settings.title')} icon="settings-outline" />

        <ScrollView
          ref={scrollRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          <ThemedText type="smallBold" style={styles.groupLabel}>
            {t('settings.appearance')}
          </ThemedText>

          <SectionCard accentColor={accentColor}>
            <SectionTitle icon="contrast-outline" accentColor={accentColor}>
              {t('settings.colorScheme')}
            </SectionTitle>
            <View style={styles.chipRow} accessibilityRole="radiogroup">
              <Chip
                label={t('settings.colorSchemeLight')}
                selected={colorSchemePreference === 'light'}
                onPress={() => setColorSchemePreference('light')}
              />
              <Chip
                label={t('settings.colorSchemeDark')}
                selected={colorSchemePreference === 'dark'}
                onPress={() => setColorSchemePreference('dark')}
              />
              <Chip
                label={t('settings.colorSchemeSystem')}
                selected={colorSchemePreference === 'system'}
                onPress={() => setColorSchemePreference('system')}
              />
            </View>
          </SectionCard>

          <SectionCard accentColor={accentColor}>
            <SectionTitle icon="color-palette-outline" accentColor={accentColor}>
              {t('settings.gradientVariant')}
            </SectionTitle>
            <View style={styles.swatchRow} accessibilityRole="radiogroup">
              {(Object.keys(GradientVariants) as GradientVariantKey[]).map((key, index) => (
                <GradientSwatch
                  key={key}
                  variantKey={key}
                  label={GradientVariants[key].label}
                  selected={gradientVariant === key}
                  onPress={() => setGradientVariant(key)}
                  lastInRow={(index + 1) % 4 === 0}
                />
              ))}
            </View>
          </SectionCard>

          <ThemedText type="smallBold" style={styles.groupLabel}>
            {t('limits.title')}
          </ThemedText>

          <SectionCard accentColor={accentColor}>
            <LimitInputRow
              key={`mobile-${mobileLimitBytes}-${locale}`}
              label={t('limits.mobileLimit')}
              valueBytes={mobileLimitBytes}
              onSave={saveMobileLimit}
            />
            <LimitInputRow
              key={`wifi-${wifiLimitBytes}-${locale}`}
              label={t('limits.wifiLimit')}
              valueBytes={wifiLimitBytes}
              onSave={saveWifiLimit}
            />
            <View style={styles.limitSubsection}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('limits.cycleStartDay')}
              </ThemedText>
              <CycleDayStepper value={cycleStartDay} onChange={setCycleStartDay} />
            </View>
            <View style={styles.limitSubsection}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('limits.backgroundCheckInterval')}
              </ThemedText>
              <View style={styles.chipRow} accessibilityRole="radiogroup">
                <Chip
                  label={t('limits.interval15')}
                  selected={backgroundIntervalMinutes === 15}
                  onPress={() => setBackgroundIntervalMinutes(15)}
                />
                <Chip
                  label={t('limits.interval30')}
                  selected={backgroundIntervalMinutes === 30}
                  onPress={() => setBackgroundIntervalMinutes(30)}
                />
                <Chip
                  label={t('limits.interval60')}
                  selected={backgroundIntervalMinutes === 60}
                  onPress={() => setBackgroundIntervalMinutes(60)}
                />
              </View>
            </View>
          </SectionCard>

          <ThemedText type="smallBold" style={styles.groupLabel}>
            {t('settings.language')}
          </ThemedText>

          <SectionCard accentColor={accentColor}>
            <View style={styles.chipRow} accessibilityRole="radiogroup">
              <Chip
                label={t('settings.languageEnglish')}
                selected={locale === 'en'}
                onPress={() => setLocale('en')}
              />
              <Chip
                label={t('settings.languageIndonesian')}
                selected={locale === 'id'}
                onPress={() => setLocale('id')}
              />
            </View>
          </SectionCard>

          <ThemedText type="smallBold" style={styles.groupLabel}>
            {t('digest.title')}
          </ThemedText>

          <SectionCard accentColor={accentColor}>
            <View style={styles.chipRow} accessibilityRole="radiogroup">
              <Chip
                label={t('digest.off')}
                selected={digestFrequency === 'off'}
                onPress={() => setDigestFrequency('off')}
              />
              <Chip
                label={t('digest.daily')}
                selected={digestFrequency === 'daily'}
                onPress={() => setDigestFrequency('daily')}
              />
              <Chip
                label={t('digest.weekly')}
                selected={digestFrequency === 'weekly'}
                onPress={() => setDigestFrequency('weekly')}
              />
            </View>
          </SectionCard>

          <ThemedText type="smallBold" style={styles.groupLabel}>
            {t('settings.privacy')}
          </ThemedText>

          <SectionCard accentColor={accentColor}>
            <PrivacyPolicyRow accentColor={accentColor} />
          </SectionCard>

          <ThemedText type="smallBold" style={styles.groupLabel}>
            {t('settings.about')}
          </ThemedText>

          <SectionCard accentColor={accentColor}>
            <View style={styles.aboutRow}>
              <LinearGradient
                colors={[accentColor, darkenForContrast(gradientColors[1])]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.aboutTile}>
                <LogoMark size={30} />
              </LinearGradient>
              <View>
                <ThemedText type="smallBold">ByteUR</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('settings.version')} {Constants.expoConfig?.version}
                </ThemedText>
              </View>
            </View>
          </SectionCard>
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
  groupLabel: {
    marginTop: Spacing.one,
    opacity: 0.7,
  },
  sectionShadow: {
    borderRadius: Spacing.four,
  },
  section: {
    flexDirection: 'row',
    borderRadius: Spacing.four,
    overflow: 'hidden',
  },
  sectionAccent: {
    width: 4,
  },
  sectionContent: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    // Room for each chip's hitSlop, so wrapped rows' touch areas don't overlap.
    rowGap: 10,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
    borderWidth: 1,
  },
  chipLabelSelected: {
    color: '#FFFFFF',
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.three,
  },
  // Fixed-width columns (not content-sized) so every row lines up on a real
  // 4-column grid regardless of label length — "Midnight"/"Electric" are
  // wider than "Mint", which threw off a content-sized flex-wrap layout.
  // Spacing is a per-item right-margin (skipped on the 4th of each row),
  // not justifyContent:'space-between' — that spread a partial last row's
  // 2 items to the far edges instead of keeping them packed together.
  swatchWrapper: {
    width: '22%',
    alignItems: 'center',
    gap: Spacing.one,
  },
  swatchWrapperGap: {
    marginRight: '4%',
  },
  // A plain View's border — not a border on the LinearGradient itself.
  // Android renders a border on a LinearGradient's custom background
  // drawable as a square regardless of borderRadius (the gradient fill
  // clips to the radius fine; only the border stroke ignores it). A
  // separate ring wrapping an unbordered, always-circular gradient avoids
  // the bug entirely. Constant borderWidth (only the color toggles) so
  // selecting doesn't shift the swatch's size/position.
  swatchRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchLabel: {
    textAlign: 'center',
  },
  // The logo on the picked gradient, darkened like Home's hero card so the white mark stays
  // readable on every theme.
  aboutTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  linkLabel: {
    flex: 1,
  },
  limitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  limitLabel: {
    flex: 1,
  },
  limitInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    height: 36,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.two,
    borderWidth: 1,
    width: 110,
  },
  limitInput: {
    flex: 1,
    padding: 0,
    fontSize: 14,
    textAlign: 'right',
  },
  limitSubsection: {
    gap: Spacing.two,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: Spacing.two,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    minWidth: 24,
    textAlign: 'center',
  },
});
