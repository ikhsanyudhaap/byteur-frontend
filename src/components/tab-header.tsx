import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { HeaderMinHeight, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

interface Props {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  /** A button at the end of the header. */
  right?: ReactNode;
}

/** Fixed header of a tab screen: that tab's own icon in a small tile, then the title. */
export function TabHeader({ title, icon, right }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.header, { borderBottomColor: colors.border }]}>
      {/* 12 = 7% opacity, the same tile as in Mumet. */}
      <View style={[styles.iconTile, { backgroundColor: `${colors.text}12` }]}>
        <Ionicons name={icon} size={20} color={colors.text} />
      </View>
      <ThemedText type="title" accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: HeaderMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 28,
    lineHeight: 34,
  },
});
