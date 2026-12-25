import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CardShadow, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { mixTowardText } from '@/utils/color';
import { formatBytes } from '@/utils/formatBytes';

export function UsageRow({
  label,
  icon,
  rxBytes,
  txBytes,
  accentColor,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  rxBytes: number;
  txBytes: number;
  accentColor: string;
}) {
  const { colors } = useAppTheme();
  const { locale } = useI18n();
  // `accentColor` is darkened for white-text-on-gradient use (the hero
  // card, the selected day-chip fill) — correct for the decorative stripe
  // below, which is just a solid bar with nothing drawn over it, but wrong
  // for the icon: that's colored content sitting on the card's own neutral
  // surface, which needs the surface-aware blend instead, or it goes
  // unreadably dark against a dark-mode card on darker gradient variants
  // (confirmed real bug: Midnight gradient, both light/dark modes).
  const iconColor = mixTowardText(accentColor, colors.text);

  return (
    // Elevation's shadow has to be carried by a View with no `overflow:
    // 'hidden'` of its own — the inner card below needs it (to clip the
    // accent stripe to the rounded corners), so the shadow goes on this
    // separate, unclipped wrapper instead of directly on the card. Putting
    // `elevation` and `overflow: 'hidden'` on the same Android View clips
    // the shadow away entirely, since elevation draws outside the view's
    // own bounds.
    <View style={[styles.usageRowShadow, CardShadow]}>
      <ThemedView
        type="backgroundSelected"
        style={[styles.usageRow, { borderWidth: 1, borderColor: colors.border }]}>
        <View style={[styles.usageAccent, { backgroundColor: accentColor }]} />
        <View style={styles.usageRowContent}>
          <View style={styles.usageLabelRow}>
            <Ionicons name={icon} size={16} color={iconColor} />
            <ThemedText type="smallBold">{label}</ThemedText>
          </View>
          <ThemedText type="title" style={styles.usageValue}>
            {formatBytes(rxBytes + txBytes, locale)}
          </ThemedText>
        </View>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  usageRowShadow: {
    borderRadius: Spacing.four,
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
  usageLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  usageValue: {
    fontSize: 32,
    lineHeight: 36,
  },
});
