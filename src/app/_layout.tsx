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
import * as QuickActions from 'expo-quick-actions';
import { useQuickActionCallback } from 'expo-quick-actions/hooks';
import { SQLiteProvider } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { I18nProvider, useI18n } from '@/i18n/I18nContext';
import { logCrash, shareCrash } from '@/lib/crashLog';
import { HISTORY_DB_NAME, migrateHistoryDb } from '@/lib/historyDb';
import { registerNotificationHandler } from '@/lib/notifications';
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
// A JS-rendered gradient+logo cover (`StackFadeIn`) was tried here before,
// meant to extend the native splash into a full-bleed brand gradient — but
// it rendered a second copy of the logo/wordmark on top of the native
// splash's own icon, which read as "two splashes" flashing in sequence
// (most visible on a shortcut/widget-triggered cold start landing on a
// busy screen, not Home). Dropped entirely at the time, back to just the
// native splash with its own default ~400ms exit fade.
//
// `duration: 0` here (matching CalcEI's `app/_layout.tsx` pattern) skips
// that native exit fade instead — the native splash's icon+wordmark image
// disappears in one frame, with nothing visible fading. `StackFadeIn`
// below is NOT a repeat of the old gradient+logo cover: it's a flat,
// logo-free color panel, pre-set to `SPLASH_BACKGROUND_COLOR` (must match
// app.json's `expo-splash-screen.backgroundColor` below, or the instant
// native cut would itself show as a color snap), which then fades to
// transparent in JS instead. Net effect: only one rendering of the actual
// branded image is ever on screen (the native one, cut instantly, never
// mid-fade), and the user only ever sees a plain color fade into content —
// same total transition length as before, just nothing left to "ghost."
SplashScreen.setOptions({ duration: 0 });

const SPLASH_BACKGROUND_COLOR = '#363C74';

function StackFadeIn({ fadeIn, coverColor, children }: { fadeIn: boolean; coverColor: string; children: ReactNode }) {
  const [coverVisible, setCoverVisible] = useState(fadeIn);
  // useState's lazy initializer, not useRef — ByteUR has `reactCompiler: true` (CalcEI, where
  // this pattern was ported from, doesn't), and the compiler rejects reading `ref.current`
  // during render. A one-time `useState` value is referentially stable the same way a ref
  // would be, without that restriction.
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (fadeIn) {
      Animated.timing(opacity, { toValue: 0, duration: 400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start(({ finished }) => {
        if (finished) setCoverVisible(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={{ flex: 1 }}>
      {children}
      {coverVisible && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: coverColor, opacity }]} />
      )}
    </View>
  );
}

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

// (tabs) holds Home/History/Settings; per-app is pushed on top of them
// (and hides the tab bar) — m4's shared breakdown screen, reachable from
// both Home ("today") and History (the selected day).
function RootStack() {
  const { scheme } = useAppTheme();
  return (
    <RouterThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      {/* Follows the app's own Color Scheme setting, which can differ from the phone's. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <StackFadeIn fadeIn coverColor={SPLASH_BACKGROUND_COLOR}>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        {/* 'card' + animation: 'default' — the house "shared axis X" cross-fade (small shift +
            alpha fade on both screens), matching CalcEI's MODAL constant. 'card' is required so
            the screen underneath genuinely participates in the animation (confirmed in
            react-native-screens' ScreenStack.kt — a 'transparentModal' screen's push never
            adds/removes the screen beneath it, so it would run zero enter/exit animation there).
            'default' reuses withFasterModalSlide.js's rns_default_enter/exit overrides, kept at
            the same duration as this file's own rns_slide_* pair so nothing mismatches the way
            an earlier plain-'card'+slide_from_right attempt did here (see git history/
            mobile-ui-checklist.md's matching gotcha) — that mismatch was specific to
            slide_from_right's own _left/_right file pairing, not a reason to avoid 'card'
            outright; animation: 'default' sidesteps it entirely by using its own dedicated,
            fully-overridden file set instead. */}
        <Stack.Screen name="per-app" options={{ presentation: 'card', animation: 'default', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="app-detail" options={{ presentation: 'card', animation: 'default', contentStyle: { backgroundColor: 'transparent' } }} />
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
      <StatusBar style="light" />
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
