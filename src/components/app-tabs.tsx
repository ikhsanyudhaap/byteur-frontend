import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { mixTowardText } from '@/utils/color';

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

// Ported from CalcEI's TabButton (app/(tabs)/_layout.tsx), Android-only
// branch: the pill's fill/visibility is the persistent focused state, but
// it also fades in on a bare opacity (0 -> 1, via the same shared value as
// the content's press-scale) while an UNFOCUSED tab is held — a highlight
// flash on press, not just the scale shrink. CalcEI deliberately skips an
// elevation shadow here on Android: animating elevation reorders paint
// among siblings (a raised view draws above its siblings regardless of JSX
// order), which made the pill rise above and fully occlude the icon/label
// while held.
function TabButton({
  tab,
  focused,
  activeAccent,
  onPress,
}: {
  tab: TabDef;
  focused: boolean;
  activeAccent: string;
  onPress: () => void;
}) {
  const { colors, gradientColors } = useAppTheme();
  const { t } = useI18n();
  const pressed = useSharedValue(0);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: focused ? 1 : pressed.value,
  }));
  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - 0.06 * pressed.value }],
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={t(tab.labelKey)}
      style={styles.tab}
      onPressIn={() => {
        // Reanimated's SharedValue.value is an intentional mutable escape
        // hatch from React's own render purity rules, predating and not
        // yet modeled by the React Compiler lint's static analysis — same
        // pattern as PressScale/PressDim elsewhere in this app.
        // eslint-disable-next-line react-hooks/immutability
        pressed.value = withTiming(1, { duration: 80 });
      }}
      onPressOut={() => {
        // eslint-disable-next-line react-hooks/immutability -- see above.
        pressed.value = withTiming(0, { duration: 120 });
      }}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}>
      <Animated.View
        style={[styles.pill, { backgroundColor: `${gradientColors[0]}2E` }, pillStyle]}
        pointerEvents="none"
      />
      <Animated.View style={[styles.tabContent, contentStyle]}>
        <Ionicons
          name={focused ? tab.icon : tab.iconOutline}
          size={19}
          color={focused ? activeAccent : colors.textSecondary}
        />
        <ThemedText
          type="small"
          style={[
            styles.label,
            { color: focused ? activeAccent : colors.textSecondary },
            focused && styles.labelFocused,
          ]}>
          {t(tab.labelKey)}
        </ThemedText>
      </Animated.View>
    </Pressable>
  );
}

// CuanDesk's FloatingTabBar recipe: an opaque floating pill (not blurred),
// with a full-width backdrop + top divider behind it so scrolled content
// never shows through the side/bottom gutters, plus a soft tab-width
// tinted pill behind whichever tab is active — distinct from CalcEI's
// version, which has no pill at all behind the active icon.
function FloatingTabBar({ state, emitter, navigateToTab }: any) {
  const { colors, gradientColors } = useAppTheme();
  const insets = useSafeAreaInsets();
  // The raw accent color has no contrast guarantee against colors.text
  // read on colors.backgroundSelected — blending toward colors.text fixes
  // it in both light and dark (verified: worst case 4.76:1 light, 6.0:1
  // dark across all 4 gradient variants).
  const activeAccent = mixTowardText(gradientColors[0], colors.text);

  return (
    <View
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom * (Platform.OS === 'ios' ? 0.5 : 1), Spacing.two) }]}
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
            <TabButton
              key={tab.name}
              tab={tab}
              focused={focused}
              activeAccent={activeAccent}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: state.routes[routeIndex].key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(state.routes[routeIndex].key);
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function AppTabs() {
  const { colors } = useAppTheme();
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      // Each tab is backed by its own native screen (react-native-screens).
      // By default it's created lazily on first visit, which has two
      // separate costs: the brand-new screen briefly shows through to the
      // plain window behind it before its own content paints (fixed below
      // via sceneStyle's explicit background), AND — a distinct bug still
      // visible after that fix — the screen's whole component tree (every
      // hook's initial render, every conditional branch, the first Yoga
      // layout pass) has to run from scratch on that same first visit,
      // which is real JS+layout work that costs a visible blank frame of
      // its own: no background mismatch, just nothing painted yet. `lazy:
      // false` pre-mounts all three tabs (still off-screen, still behind
      // Home) the moment AppTabs itself mounts, so that construction cost
      // is paid once at launch instead of on the user's first tap — each
      // screen's own data-fetching (e.g. History's useFocusEffect) still
      // only runs once actually focused, so this doesn't fetch anything
      // early, just pre-builds the static UI tree.
      //
      // `lazy: false` only pre-builds the React tree, though — it doesn't
      // stop react-native-screens from detaching every inactive tab's
      // native view (its default for this navigator on every platform we
      // ship). The first time a detached screen is actually switched to,
      // its native view has to be attached and laid out from scratch, a
      // one-time native-thread cost `lazy: false` never touched — visible
      // as a brief blank/garbled frame (tab bar icons included) on the
      // very first Home→History or Home→Settings switch after a cold
      // start, never again after that. All three tabs are cheap enough to
      // keep attached permanently, so disable the detach entirely instead
      // of paying that one-time cost on the user's first tap.
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        lazy: false,
        sceneStyle: { backgroundColor: colors.background },
      }}>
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
  },
  tabContent: {
    alignItems: 'center',
    gap: 3,
    paddingVertical: Spacing.two,
  },
  pill: {
    position: 'absolute',
    // 50 high inside the 51 high tab.
    top: 0.5,
    left: Spacing.two,
    right: Spacing.two,
    bottom: 0.5,
    borderRadius: Spacing.three,
  },
  label: {
    fontSize: 11,
    lineHeight: 13,
  },
  labelFocused: {
    // Overrides "small" type's Inter_400Regular — a numeric fontWeight
    // alone wouldn't pick a different static font file on Android.
    fontFamily: 'Inter_700Bold',
  },
});
