import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

// Inter ships as separate static font files per weight (not a single
// variable font), so Android needs the exact fontFamily name per weight —
// a numeric fontWeight alone won't select the right file.
const styles = StyleSheet.create({
  small: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  smallBold: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    lineHeight: 20,
  },
  default: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  title: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 48,
    // Was 52 — tighter than every other type's ratio here (1.08x vs.
    // 1.4-1.5x elsewhere) and not enough room for ExtraBold's descenders on
    // Android, clipping the bottom of letters like "g"/"y" ("Pengaturan",
    // "Riwayat"). 56 matches the others' proportions.
    lineHeight: 56,
  },
  subtitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 32,
    lineHeight: 44,
  },
  link: {
    fontFamily: 'Inter_400Regular',
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    fontFamily: 'Inter_600SemiBold',
    lineHeight: 30,
    fontSize: 14,
    color: '#3c87f7',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
