import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { mixTowardText } from '@/utils/color';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  /** Defaults to the picked theme color. */
  iconColor?: string;
  numberOfLines?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** The title of every popup: an icon, then the text. */
export function PopupTitle({ icon, iconColor, numberOfLines, style, children }: Props) {
  const { colors, gradientColors } = useAppTheme();
  return (
    <View style={[styles.row, style]}>
      <Ionicons name={icon} size={20} color={iconColor ?? mixTowardText(gradientColors[0], colors.text)} />
      <ThemedText type="smallBold" numberOfLines={numberOfLines} style={styles.text}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  text: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 22,
  },
});
