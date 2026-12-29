import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, PixelRatio, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import NetworkUsageReader from '@/modules/network-usage-reader';

// Drawn once at the largest size used, so an app's own screen reuses the icon its row already has.
const MAX_SIZE = 32;

// Kept until ByteUR closes. null: Android has no icon for this app.
const icons = new Map<string, string | null>();

async function loadIcon(packageName: string): Promise<string | null> {
  let icon: string | null = null;
  try {
    icon = await NetworkUsageReader.getAppIcon(packageName, PixelRatio.getPixelSizeForLayoutSize(MAX_SIZE));
  } catch {
    // An older native build without getAppIcon: show the stand-in.
  }
  icons.set(packageName, icon);
  return icon;
}

/** Another app's launcher icon. Decorative: the app's name always stands next to it. */
export function AppIcon({ packageName, size }: { packageName: string; size: 24 | 32 }) {
  const { colors } = useAppTheme();
  const [icon, setIcon] = useState(() => icons.get(packageName));

  useEffect(() => {
    if (icons.has(packageName)) return;
    let cancelled = false;
    loadIcon(packageName).then((loaded) => {
      if (!cancelled) setIcon(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [packageName]);

  if (icon) {
    return (
      <Image
        source={{ uri: icon }}
        fadeDuration={0}
        accessible={false}
        importantForAccessibility="no"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[styles.placeholder, { width: size, height: size, backgroundColor: `${colors.textSecondary}2E` }]}>
      {icon === null && <Ionicons name="cube-outline" size={size * 0.6} color={colors.textSecondary} />}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Spacing.two,
  },
});
