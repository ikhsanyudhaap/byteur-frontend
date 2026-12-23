// ByteUR has no links of its own, but expo-router makes every screen reachable through
// `byteur://`, so a web page could open App Usage with a made-up date. An outside link only opens
// the app: on Home at launch, or as it is when already running. Shortcuts and widgets don't use
// links.
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string | null {
  // Development builds keep links, for opening a screen directly over adb.
  if (__DEV__) return path;
  return initial ? '/' : null;
}
