import { useEffect, useState } from 'react';

/**
 * Delays reflecting a fast-changing value (search box text) until it's
 * stopped changing for delayMs — so a filter keyed off the debounced value
 * doesn't recompute and re-render a long list (App Usage) on every
 * keystroke while typing.
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
