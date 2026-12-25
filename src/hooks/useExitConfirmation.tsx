import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { BackHandler, Platform } from 'react-native';

import { useConfirmModal } from '@/components/confirm-modal';
import { useI18n } from '@/i18n/I18nContext';

/**
 * Guards a root screen (nothing underneath it in the stack for Android's
 * back button/gesture to land on) against exiting the app instantly with
 * zero confirmation — Home, the root of the tab navigator, is the only one
 * in ByteUR (no auth flow, unlike CalcEI/CuanDesk's login screen).
 *
 * useFocusEffect (not a plain useEffect) matters here: expo-router's tab
 * screens stay mounted when you switch tabs, so a plain useEffect's
 * listener would still be registered — and would hijack the back button
 * with an "Exit app?" prompt — while on History or Settings instead.
 * Ported from CuanDesk's `src/lib/useExitConfirmation.ts` (same pattern
 * also used inline on CalcEI's Home).
 *
 * Returns the popup element, which the screen must render.
 */
export function useExitConfirmation() {
  const { t } = useI18n();
  const { confirm, modal } = useConfirmModal();
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        Haptics.selectionAsync();
        confirm({
          icon: 'exit-outline',
          title: t('common.exitAppTitle'),
          body: t('common.exitAppBody'),
          confirmLabel: t('common.exit'),
          cancelLabel: t('common.cancel'),
          tone: 'accent',
          onConfirm: () => BackHandler.exitApp(),
        });
        return true;
      });
      return () => sub.remove();
    }, [t, confirm]),
  );
  return modal;
}
