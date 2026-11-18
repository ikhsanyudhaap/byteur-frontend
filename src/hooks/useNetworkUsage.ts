import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Linking } from 'react-native';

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

      const granted = NetworkUsageReader.hasUsageAccess();
      setHasAccess(granted);

      if (granted) {
        refreshTotals();
        intervalRef.current = setInterval(refreshTotals, POLL_INTERVAL_MS);
      } else {
        setTotals(ZERO_TOTALS);
      }

      return () => {
        cancelled = true;
        clearPolling();
        // The OS-driven `updatePeriodMillis` refresh (app.json) is clamped
        // to a 30-minute floor by Android itself — not something this app
        // can shorten. Pushing an update here instead means the widget
        // catches up to the latest number the moment you leave Home,
        // rather than only whenever that 30-minute timer next fires.
        // Covers all three widget sizes, not just one.
        if (granted) {
          refreshAllWidgets();
        }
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
