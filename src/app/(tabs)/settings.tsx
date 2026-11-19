import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/logo-mark';
import { PressDim } from '@/components/press-dim';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  BottomTabInset,
  CardShadow,
  type GradientVariantKey,
  GradientVariants,
  MaxContentWidth,
  Spacing,
} from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { darkenForContrast, mixTowardText } from '@/utils/color';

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
          style={styles.swatch}
        />
      </View>
      <ThemedText type="small" style={styles.swatchLabel}>
        {label}
      </ThemedText>
    </PressDim>
  );
}

export default function SettingsScreen() {
  const {
    colorSchemePreference,
    setColorSchemePreference,
    gradientVariant,
    setGradientVariant,
    gradientColors,
    colors,
  } = useAppTheme();
  const { locale, setLocale, t } = useI18n();
  const accentColor = darkenForContrast(gradientColors[0]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <ThemedText type="title" style={styles.title}>
            {t('settings.title')}
          </ThemedText>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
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
            {t('settings.language')}
          </ThemedText>

          <SectionCard accentColor={accentColor}>
            <SectionTitle icon="language-outline" accentColor={accentColor}>
              {t('settings.language')}
            </SectionTitle>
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
            {t('settings.about')}
          </ThemedText>

          <SectionCard accentColor={accentColor}>
            <View style={styles.aboutRow}>
              <LogoMark size={36} color={mixTowardText(accentColor, colors.text)} />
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
    // Was the same 48px/ExtraBold size as the hero's live-usage figure —
    // fine for a one-off splash, too large now that this is a sticky
    // header pinned above the scroll permanently.
    fontSize: 28,
    lineHeight: 34,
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
    gap: Spacing.two,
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
  },
  swatchLabel: {
    textAlign: 'center',
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
});
