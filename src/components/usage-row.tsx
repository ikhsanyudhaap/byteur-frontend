import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formatBytes } from '@/utils/formatBytes';

export function UsageRow({
  label,
  rxBytes,
  txBytes,
  accentColor,
}: {
  label: string;
  rxBytes: number;
  txBytes: number;
  accentColor: string;
}) {
  return (
    <ThemedView type="backgroundSelected" style={styles.usageRow}>
      <View style={[styles.usageAccent, { backgroundColor: accentColor }]} />
      <View style={styles.usageRowContent}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <ThemedText type="title" style={styles.usageValue}>
          {formatBytes(rxBytes + txBytes)}
        </ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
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
  usageValue: {
    fontSize: 32,
    lineHeight: 36,
  },
});
