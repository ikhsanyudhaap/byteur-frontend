// Expo config plugin: makes the slide-from-right screen transition open and close faster on
// Android.
//
// react-native-screens plays every `animation: "slide_from_right"` transition using the system's
// "medium animation time" (400 ms, stock Android, scaled by the user's animator-duration
// setting), and the JS `animationDuration` option is iOS-only. But an app's own resources
// override a library's resources of the same name, so we ship replacements for the two files
// that make up this transition:
//   rns_slide_in_from_right  - the new screen (per-app.tsx) sliding in from the right (open)
//   rns_slide_out_to_right   - that same screen sliding back out to the right (close)
// Only these two: per-app.tsx's `Stack.Screen` uses `presentation: 'transparentModal'` (see
// _layout.tsx's RootStack), so the screen underneath is never added/removed by the same
// FragmentTransaction and never runs an exit/enter animation of its own at all — confirmed by
// reading react-native-screens' ScreenStack.kt `onUpdate()`, not assumed. A plain 'card' push
// was tried first and was wrong: react-native-screens' FragmentTransactionKt maps
// SLIDE_FROM_RIGHT's open to (rns_slide_in_from_right, rns_slide_out_to_left) — the *outgoing*
// screen's real file is rns_slide_out_to_left, which this plugin never overrode, so it kept
// playing at the stock 400ms while the incoming screen ran at this plugin's 250ms, a genuine
// duration mismatch (confirmed on-device as a visible lag/desync, not just a missed speed-up).
// rns_no_animation_medium — CalcEI's own withFasterModalSlide.js overrides it too, correctly,
// for slide_from_bottom specifically (confirmed in FragmentTransactionKt: only
// SLIDE_FROM_BOTTOM/FADE_FROM_BOTTOM ever reference it) — was mistakenly carried over into an
// earlier version of this file under the belief it also backed slide_from_right's "hold the
// screen underneath" effect. It doesn't, and ByteUR has no slide_from_bottom/fade transition
// anywhere in the app to begin with, so it's dropped here as genuinely dead weight, not trimmed
// scope.
// Takes effect in native builds (the EAS APK); Expo Go's native code is fixed, so it keeps the
// stock speed.
const { withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const DURATION_MS = 250;

const HEADER = '<?xml version="1.0" encoding="utf-8"?>\n';
const FILES = {
  "rns_slide_in_from_right.xml":
    HEADER +
    `<translate xmlns:android="http://schemas.android.com/apk/res/android"\n` +
    `    android:fromXDelta="100%"\n    android:toXDelta="0%"\n    android:duration="${DURATION_MS}" />\n`,
  "rns_slide_out_to_right.xml":
    HEADER +
    `<translate xmlns:android="http://schemas.android.com/apk/res/android"\n` +
    `    android:fromXDelta="0%"\n    android:toXDelta="100%"\n    android:duration="${DURATION_MS}" />\n`,
};

module.exports = function withFasterModalSlide(config) {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, "app", "src", "main", "res", "anim");
      fs.mkdirSync(dir, { recursive: true });
      for (const [name, xml] of Object.entries(FILES)) {
        fs.writeFileSync(path.join(dir, name), xml);
      }
      return cfg;
    },
  ]);
};
