import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

/**
 * False until this screen's slide-in transition has finished.
 *
 * A screen that fetches on mount (App Usage, querying NetworkStatsManager
 * for a day/month range) can get its data back mid-animation, and the
 * resulting list render lands as a burst of native layout work right while
 * the slide is still playing — reads as laggy/stuttery rather than a clean
 * slide-then-content sequence. The fetch still starts immediately; the
 * screen just keeps showing its spinner until this flips, so the heavy
 * render happens after the animation instead of during it. Ported from
 * CuanDesk's `use-transition-done.ts`.
 *
 * The timeout is a fallback in case `transitionEnd` never arrives (e.g. a
 * screen reached with no animation) — content must never stay hidden.
 */
export function useTransitionDone() {
  const navigation = useNavigation();
  const [done, setDone] = useState(false);

  useEffect(() => {
    const unsub = (navigation as any).addListener('transitionEnd', (e: { data?: { closing?: boolean } }) => {
      if (!e.data?.closing) setDone(true);
    });
    const fallback = setTimeout(() => setDone(true), 700);
    return () => {
      unsub();
      clearTimeout(fallback);
    };
  }, [navigation]);

  return done;
}
