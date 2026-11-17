import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  BottomTabInset,
  type GradientVariantKey,
  GradientVariants,
  MaxContentWidth,
  Spacing,
} from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';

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

  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? gradientColors[0] : colors.backgroundElement,
          borderColor: selected ? gradientColors[0] : colors.border,
        },
      ]}>
      <ThemedText
        type="smallBold"
        style={selected ? styles.chipLabelSelected : undefined}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function GradientSwatch({
  variantKey,
  label,
  selected,
  onPress,
}: {
  variantKey: GradientVariantKey;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={styles.swatchWrapper}>
      <LinearGradient
        colors={GradientVariants[variantKey].colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.swatch,
          selected && { borderColor: colors.text, borderWidth: 3 },
        ]}
      />
      <ThemedText type="small">{label}</ThemedText>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const {
    colorSchemePreference,
    setColorSchemePreference,
    gradientVariant,
    setGradientVariant,
  } = useAppTheme();
  const { locale, setLocale, t } = useI18n();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="title" style={styles.title}>
          {t('settings.title')}
        </ThemedText>

        <ThemedView type="backgroundElement" style={styles.section}>
          <ThemedText type="smallBold">{t('settings.colorScheme')}</ThemedText>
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
        </ThemedView>

        <ThemedView type="backgroundElement" style={styles.section}>
          <ThemedText type="smallBold">{t('settings.gradientVariant')}</ThemedText>
          <View style={styles.swatchRow} accessibilityRole="radiogroup">
            {(Object.keys(GradientVariants) as GradientVariantKey[]).map((key) => (
              <GradientSwatch
                key={key}
                variantKey={key}
                label={GradientVariants[key].label}
                selected={gradientVariant === key}
                onPress={() => setGradientVariant(key)}
              />
            ))}
          </View>
        </ThemedView>

        <ThemedView type="backgroundElement" style={styles.section}>
          <ThemedText type="smallBold">{t('settings.language')}</ThemedText>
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
        </ThemedView>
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
  title: {
    marginTop: Spacing.three,
  },
  section: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.three,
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
    gap: Spacing.three,
  },
  swatchWrapper: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  swatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
});
