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
import { useCallback, useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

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
// Previously a JS-rendered gradient cover (`StackFadeIn`) faded in over the
// native splash after content mounted, meant to extend the native splash
// into a full-bleed brand gradient — Android's native SplashScreen API is
// icon-on-flat-background only (confirmed by reading expo-splash-screen's
// own Android plugin source, and via a real `expo prebuild`: a
// `resizeMode: "cover"` attempt still got shrunk into a small centered icon
// square), so a true full-bleed gradient can only ever be drawn in JS, not
// natively. But the two layers never fully read as one continuous splash —
// even color/size-matched, the native-to-JS handoff still looked like two
// splashes to the user. Reverted: the native splash (flat `backgroundColor`
// + small icon, both in app.json) is now the only splash, and
// `SplashScreen.hideAsync()` below lets its own default ~400ms fade play,
// instead of forcing an instant cut for a JS cover to pick up after.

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
