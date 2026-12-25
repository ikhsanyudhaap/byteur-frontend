import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import NetworkUsageReader from '@/modules/network-usage-reader';
import type { NetworkUsageTotals } from '@/modules/network-usage-reader';
import { refreshAllWidgets } from '@/widgets/refreshWidgets';

const POLL_INTERVAL_MS = 5000;

const ZERO_TOTALS: NetworkUsageTotals = {
  mobileRxBytes: 0,
  mobileTxBytes: 0,
  wifiRxBytes: 0,
  wifiTxBytes: 0,
};

export function useNetworkUsage() {
  const [hasAccess, setHasAccess] = useState(false);
  const [totals, setTotals] = useState<NetworkUsageTotals>(ZERO_TOTALS);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearPolling = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      const refreshTotals = async () => {
        const next = await NetworkUsageReader.getTodayTotals();
        if (!cancelled) setTotals(next);
      };

      // Re-checks the permission (not just re-fetching totals) and
      // (re)starts/stops polling to match — shared by the initial run below
      // and the AppState listener, since both need the exact same logic.
      const recheckAccess = () => {
        clearPolling();
        const granted = NetworkUsageReader.hasUsageAccess();
        setHasAccess(granted);
        if (granted) {
          refreshTotals();
          intervalRef.current = setInterval(refreshTotals, POLL_INTERVAL_MS);
        } else {
          setTotals(ZERO_TOTALS);
        }
      };

      const pushToWidgets = () => {
        if (NetworkUsageReader.hasUsageAccess()) refreshAllWidgets();
      };

      recheckAccess();

      // `useFocusEffect` only fires on an in-app route/tab change — it does
      // NOT fire when the whole app is backgrounded and foregrounded again,
      // which is exactly what happens granting Usage Access: that's an
      // external system Settings screen (`openUsageAccessSettings` below),
      // not an in-app navigation, so returning from it never re-triggered
      // this effect and Home kept showing the stale "permission needed"
      // card even after the permission was actually granted (confirmed
      // on-device, first-install flow). Re-checking on every foreground
      // while Home is focused closes that gap; the listener itself is
      // registered/torn down by this same focus effect, so it's inert
      // whenever a different tab is active.
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') recheckAccess();
        // Leaving the app doesn't blur the tab, so the cleanup below doesn't run.
        else if (state === 'background') pushToWidgets();
      });

      return () => {
        cancelled = true;
        clearPolling();
        subscription.remove();
        // The OS-driven `updatePeriodMillis` refresh (app.json) is clamped
        // to a 30-minute floor by Android itself — not something this app
        // can shorten. Pushing an update here instead means the widget
        // catches up to the latest number the moment you leave Home,
        // rather than only whenever that 30-minute timer next fires.
        // Covers all three widget sizes, not just one.
        pushToWidgets();
      };
    }, [clearPolling]),
  );

  const openUsageAccessSettings = useCallback(() => {
    // Unlike ACTION_NOTIFICATION_LISTENER_SETTINGS, this constant's actual
    // intent-action string drops the "ACTION_" prefix that's in its Java
    // name — confirmed against Android's own Settings docs after an
    // on-device "Could not launch Intent" failure with the ACTION_-prefixed
    // guess.
    Linking.sendIntent?.('android.settings.USAGE_ACCESS_SETTINGS');
  }, []);

  return { hasAccess, totals, openUsageAccessSettings };
}
