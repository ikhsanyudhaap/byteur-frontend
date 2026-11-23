import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import {
  DarkTheme,
  DefaultTheme,
  router,
  Stack,
  ThemeProvider as RouterThemeProvider,
} from 'expo-router';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import * as QuickActions from 'expo-quick-actions';
import { useQuickActionCallback } from 'expo-quick-actions/hooks';
import { SQLiteProvider } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { LogoMark } from '@/components/logo-mark';
import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { I18nProvider, useI18n } from '@/i18n/I18nContext';
import { logCrash, shareCrash } from '@/lib/crashLog';
import { HISTORY_DB_NAME, migrateHistoryDb } from '@/lib/historyDb';
import { registerNotificationHandler } from '@/lib/notifications';
import { darkenForContrast } from '@/utils/color';
// m8/m9: importing this module at all is partly for its side effect —
// TaskManager.defineTask must run in the global scope (per
// expo-background-task's own docs), not inside a component, so the module
// body needs to execute once, here — but `reconcileBackgroundCheckTask` is
// also used directly, below, so it's one normal named import, not a bare
// side-effect-only one.
import { reconcileBackgroundCheckTask } from '@/tasks/backgroundCheckTask';

registerNotificationHandler();

// Re-arms the periodic background check on every cold start, in case
// Android force-stopped the app or an OEM battery optimizer cancelled the
// periodic job since the last launch — see reconcileBackgroundCheckTask's
// own comment for why this can't just be "whenever Settings is next
// opened." Fire-and-forget: nothing in the UI depends on this resolving
// before the app can render.
//
// Platform-guarded: ByteUR is Android-only, but `app.json`'s default
// `web.output: "server"` still makes EAS's Android build evaluate this
// entire module once for a web/static-export pass, in a plain Node
// context with no `window` — AsyncStorage's web implementation needs one,
// so calling this unconditionally broke that pass with a bare
// `ReferenceError: window is not defined` (confirmed via the EAS build
// log's actual stack trace, not guessed). `registerNotificationHandler()`
// above has no such call chain, which is why it never hit this.
if (Platform.OS !== 'web') {
  reconcileBackgroundCheckTask();
}

SplashScreen.preventAutoHideAsync();
// expo-splash-screen's own native Android exit handler (SplashScreenManager.kt)
// always fades the splash view's *own* alpha 1->0 over `duration` (400ms
// default) independently of the `fade` option (iOS-only, confirmed in
// SplashScreenOptions' own JSDoc) — this is not an Android-12-specific system
// animation, it's the library's universal implementation, so it ran on every
// cold launch regardless of entry point. It was only ever noticeable landing
// on Home (whose own branded gradient card visually blends with the fading
// splash logo), but reading as a broken "ghost logo over content" overlay
// when a shortcut routes straight to a busier screen (History) with nothing
// to mask it — confirmed via the native source, not assumed. It also
// duplicated `StackFadeIn` below, which already provides its own deliberate
// ~280ms cover-fade *after* content renders — two independent fades
// compounding into the same visible glitch. Setting duration to 0 makes the
// native dismiss instant, leaving `StackFadeIn`'s fade as the only transition
// the user actually sees, which is what this was designed around from the
// start.
SplashScreen.setOptions({ duration: 0 });

// Android's native SplashScreen API (12+, what app.json's expo-splash-screen
// config and this app's Theme.App.SplashScreen actually render through) is
// architecturally icon-on-flat-background only — confirmed by reading
// expo-splash-screen's own Android plugin source
// (withAndroidSplashImages.js), which hardcodes `resizeMode: 'contain'` for
// the composited icon regardless of the `resizeMode` config value; there is
// no OS-level way to show a true full-bleed custom image as the native
// splash, on any version of this library. A `resizeMode: "cover"` attempt
// was reverted after verifying this via a real `expo prebuild` — the
// generated drawable was still the image shrunk into a small centered icon
// square, not full-bleed. The native splash's flat `backgroundColor`
// (`#636ED4`, app.json) and small icon stay exactly as they were — the only
// place a true full-bleed gradient is achievable is here, in JS, which isn't
// bound by that native constraint.

// Android home-screen shortcut menu (long-press the app icon): "History" / "Settings".
// Re-registered whenever the in-app language changes, so labels stay in sync — no role/auth
// gating needed here, unlike CalcEI/CuanDesk's versions, since ByteUR has no accounts. Icon
// keys match app.json's expo-quick-actions androidIcons config (the same time/settings
// Ionicons glyphs app-tabs.tsx uses for the History/Settings tabs themselves).
function QuickActionsGate() {
  const { t } = useI18n();

  useEffect(() => {
    QuickActions.setItems([
      { id: 'history', title: t('tabs.history'), icon: 'shortcut_history', params: { target: 'history' } },
      { id: 'settings', title: t('tabs.settings'), icon: 'shortcut_settings', params: { target: 'settings' } },
    ]);
  }, [t]);

  const handleQuickAction = useCallback((action: QuickActions.Action) => {
    const target = action.params?.target;
    if (target === 'history' || target === 'settings') {
      router.push(`/${target}` as any);
    }
  }, []);
  useQuickActionCallback(handleQuickAction);

  return null;
}

// Ported from CalcEI's `StackFadeIn` (app/_layout.tsx) — fades a cover's own
// opacity out over the first reveal, rather than fading the real content in.
// Content renders at full opacity immediately and only needs one clean
// paint; the cheap-to-composite cover is what animates, regardless of how
// heavy what's underneath is (CalcEI confirmed fading real content on its
// own very first layout/paint pass was janky on a real device). CalcEI
// tracks "is this a genuine cold start" explicitly because its root tree
// conditionally re-renders through a login/lock-screen branch; ByteUR has
// no such branching, so `StackFadeIn` only ever mounts once per app
// lifetime by construction — no extra first-mount tracking needed.
//
// The cover itself is the full gradient + mark + "ByteUR" wordmark, not a
// flat color — the only place in the whole launch sequence a true full-bleed
// gradient is achievable (see the native-splash comment above). `gradientColors`
// is caller-supplied (RootStack passes ThemeContext's own value, darkened —
// see RootStack's comment) so this component itself stays color-agnostic,
// just like every other gradient surface in the app.
function StackFadeIn({
  gradientColors,
  children,
}: {
  gradientColors: readonly [string, string];
  children: ReactNode;
}) {
  const [coverVisible, setCoverVisible] = useState(true);
  // `useState`'s lazy initializer (not `useRef(...).current`) — React
  // Compiler's hooks lint rejects reading a ref's `.current` during render,
  // even for this common "stable value, created once" pattern.
  const [opacity] = useState(() => new Animated.Value(1));
  // Sized as a fraction of real screen height, not a fixed dp constant — the
  // fixed `size={64}` this used to be read disproportionately small/low on a
  // real device next to `docs/branding/gen_splash_fullbleed.py`'s own design
  // reference (`docs/branding/splash-image.png`, the abandoned full-bleed
  // native-splash mockup this JS cover was built to visually match — see
  // that script's own "NOT WIRED UP" header comment), whose mark/gap/
  // wordmark are 300/40/100px on a 2400px-tall canvas: 12.5%/1.67%/4.17% of
  // height. Reusing those exact ratios here keeps the two compositions
  // proportionally identical regardless of the real device's screen size.
  const { height: screenHeight } = useWindowDimensions();
  const markSize = Math.round(screenHeight * 0.125);
  const markGap = Math.round(screenHeight * (40 / 2400));
  const wordmarkSize = Math.round(screenHeight * (100 / 2400));

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 280,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setCoverVisible(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {coverVisible && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.splashCover, { gap: markGap }]}>
            <LogoMark size={markSize} />
            {/* Plain RN Text, not `ThemedText` — always white-on-gradient
                here, same as every other place the mark+wordmark pair
                appears, so there's no light/dark resolution to depend on. */}
            <Text style={[styles.splashWordmark, { fontSize: wordmarkSize }]}>ByteUR</Text>
          </LinearGradient>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  splashCover: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashWordmark: {
    fontFamily: 'Inter_800ExtraBold',
    color: '#FFFFFF',
  },
});

// (tabs) holds Home/History/Settings; per-app is pushed on top of them
// (and hides the tab bar) — m4's shared breakdown screen, reachable from
// both Home ("today") and History (the selected day).
function RootStack() {
  const { scheme, gradientColors } = useAppTheme();
  // Darkened, not the raw ThemeContext value — same transform Home/History's
  // hero cards and the widget apply, since this cover has the exact same
  // white-text-on-gradient contrast need. Keeps the splash-image.png ->
  // this cover handoff seamless too: splash-image.png's own flat background
  // is now this same darkened pair's midpoint color (see app.json's
  // expo-splash-screen.backgroundColor and docs/branding/recolor_splash.py).
  const coverGradientColors = gradientColors.map((c) => darkenForContrast(c)) as [string, string];
  return (
    <RouterThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StackFadeIn gradientColors={coverGradientColors}>
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
          <Stack.Screen name="(tabs)" />
          {/* 'transparentModal' (Android-only app, so no iOS card/transparentModal split
              needed like CalcEI's) — react-native-screens' plain 'card' push animates BOTH
              screens: the entering one via the overridden, sped-up rns_slide_in_from_right,
              but the outgoing one via rns_slide_out_to_left, which withFasterModalSlide.js
              never overrides (confirmed in react-native-screens' own FragmentTransactionKt —
              SLIDE_FROM_RIGHT's exit pairs with rns_slide_out_to_left/rns_slide_in_from_left,
              not rns_no_animation_medium as the plugin's own comment assumed; that file is
              only ever used for SLIDE_FROM_BOTTOM). That left the underlying screen visibly
              sliding at the native stock 400ms while the new screen slid in at 250ms — a real
              duration mismatch, not just a missed speed-up, and why Home/History looked like
              they kept moving under App Usage instead of staying put the way every CalcEI
              secondary screen does. 'transparentModal' sidesteps the whole gap: the screen
              underneath isn't part of the closing FragmentTransaction at all, so it never runs
              either exit animation, matching CalcEI's MODAL constant's proven Android value. */}
          <Stack.Screen name="per-app" options={{ presentation: 'transparentModal', contentStyle: { backgroundColor: 'transparent' } }} />
        </Stack>
      </StackFadeIn>
    </RouterThemeProvider>
  );
}

// expo-router's own route-level error-boundary convention — a route file
// (including the root layout) can export a named `ErrorBoundary` and the
// router renders it in place of whatever crashed. Deliberately plain
// react-native primitives, no `ThemedText`/`ThemedView`/`useAppTheme`/
// `useI18n` — this screen exists for the case where something has already
// gone wrong, so it can't lean on any of the app's own context providers
// possibly being part of what's broken. Logs locally (see crashLog.ts for
// why this isn't a network call, unlike CalcEI/CuanDesk's self-hosted
// pattern) and offers a share action for the one already on screen.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  useEffect(() => {
    logCrash(error);
  }, [error]);

  return (
    <View style={errorBoundaryStyles.container}>
      <Text style={errorBoundaryStyles.title}>Something went wrong</Text>
      <Text style={errorBoundaryStyles.message}>{error.message}</Text>
      <Pressable onPress={retry} style={errorBoundaryStyles.button}>
        <Text style={errorBoundaryStyles.buttonText}>Try Again</Text>
      </Pressable>
      <Pressable onPress={() => shareCrash(error)} style={[errorBoundaryStyles.button, errorBoundaryStyles.secondaryButton]}>
        <Text style={errorBoundaryStyles.buttonText}>Share Crash Report</Text>
      </Pressable>
    </View>
  );
}

const errorBoundaryStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    backgroundColor: '#1A1A1A',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  message: {
    color: '#CCCCCC',
    fontSize: 14,
    textAlign: 'center',
  },
  button: {
    marginTop: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#363C74',
  },
  secondaryButton: {
    backgroundColor: '#3A3A3A',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Keep the splash screen up rather than flashing default system-font text
  // for a frame before Inter loads.
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SQLiteProvider databaseName={HISTORY_DB_NAME} onInit={migrateHistoryDb}>
      <ThemeProvider>
        <I18nProvider>
          <QuickActionsGate />
          <RootStack />
        </I18nProvider>
      </ThemeProvider>
    </SQLiteProvider>
  );
}
