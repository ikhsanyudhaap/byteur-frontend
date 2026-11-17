import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';

type TabDef = {
  name: string;
  labelKey: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconOutline: keyof typeof Ionicons.glyphMap;
};

const TAB_DEFS: TabDef[] = [
  { name: 'index', labelKey: 'tabs.home', icon: 'home', iconOutline: 'home-outline' },
  { name: 'history', labelKey: 'tabs.history', icon: 'time', iconOutline: 'time-outline' },
  { name: 'settings', labelKey: 'tabs.settings', icon: 'settings', iconOutline: 'settings-outline' },
];

// CuanDesk's FloatingTabBar recipe: an opaque floating pill (not blurred),
// with a full-width backdrop + top divider behind it so scrolled content
// never shows through the side/bottom gutters, plus a soft tab-width
// tinted pill behind whichever tab is active — distinct from CalcEI's
// version, which has no pill at all behind the active icon.
function FloatingTabBar({ state, emitter, navigateToTab }: any) {
  const { colors, gradientColors } = useAppTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}
      pointerEvents="box-none">
      <View style={[styles.backdrop, { backgroundColor: colors.background, borderTopColor: colors.border }]} pointerEvents="none" />
      <View
        style={[
          styles.bar,
          { backgroundColor: colors.backgroundSelected, borderColor: colors.border },
        ]}>
        {TAB_DEFS.map((tab) => {
          const routeIndex = state.routes.findIndex((r: any) => r.name === tab.name);
          const focused = state.index === routeIndex;
          return (
            <Pressable
              key={tab.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={t(tab.labelKey)}
              style={styles.tab}
              onPress={() => {
                Haptics.selectionAsync();
                const event = emitter.emit({
                  type: 'tabPress',
                  target: state.routes[routeIndex].key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(state.routes[routeIndex].key);
              }}>
              {focused && (
                <View
                  style={[styles.pill, { backgroundColor: `${gradientColors[0]}2E` }]}
                />
              )}
              <Ionicons
                name={focused ? tab.icon : tab.iconOutline}
                size={19}
                color={focused ? gradientColors[0] : colors.textSecondary}
              />
              <ThemedText
                type="small"
                style={[
                  styles.label,
                  { color: focused ? gradientColors[0] : colors.textSecondary },
                  focused && styles.labelFocused,
                ]}>
                {t(tab.labelKey)}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.three,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
  },
  bar: {
    flexDirection: 'row',
    borderRadius: Spacing.four,
    borderWidth: 1,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
    ...Platform.select({
      android: { elevation: 10 },
    }),
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
  },
  pill: {
    position: 'absolute',
    top: 0,
    left: Spacing.two,
    right: Spacing.two,
    bottom: 0,
    borderRadius: Spacing.three,
  },
  label: {
    fontSize: 10,
    lineHeight: 13,
  },
  labelFocused: {
    fontWeight: '700',
  },
});
