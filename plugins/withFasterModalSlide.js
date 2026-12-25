// Expo config plugin: makes the slide-from-right screen transition open and close faster on
// Android, and gives `animation: 'default'` a small shift + cross-fade shape instead of react-
// native-screens' stock scale+fade — the house standard for a screen that should read as genuine
// two-screen motion (per-app.tsx, matching CalcEI's MODAL; see that app's mobile-ui-checklist.md
// "Known gotchas" entry for the full rationale).
//
// react-native-screens plays every `animation: "slide_from_right"` transition using the system's
// "medium animation time" (400 ms, stock Android, scaled by the user's animator-duration
// setting), and the JS `animationDuration` option is iOS-only. But an app's own resources
// override a library's resources of the same name, so we ship replacements for all four files
// that can make up this transition, depending on presentation style:
//   rns_slide_in_from_right  - the new screen sliding in from the right (any 'card' or
//                              'transparentModal' open)
//   rns_slide_out_to_right   - that same screen sliding back out to the right (close)
//   rns_slide_out_to_left    - a plain 'card' push's *outgoing* screen (open only — see below)
//   rns_slide_in_from_left   - a plain 'card' pop's *revealed* screen (close only)
// per-app.tsx's own `Stack.Screen` uses `presentation: 'transparentModal'` (see
// _layout.tsx's RootStack), so for that screen specifically the screen underneath is never
// added/removed by the same FragmentTransaction and never runs an exit/enter animation of its
// own at all — confirmed by reading react-native-screens' ScreenStack.kt `onUpdate()`, not
// assumed — meaning the two `_left` files never actually apply there. They're included anyway
// so a *future* screen added with the default plain 'card' presentation doesn't quietly hit the
// identical bug this file's own history already found once: react-native-screens'
// FragmentTransactionKt maps SLIDE_FROM_RIGHT's open to (rns_slide_in_from_right,
// rns_slide_out_to_left) — a plugin that only overrides the `_right`-named pair (the obvious
// pattern-match for "slide from right") leaves the outgoing screen playing the stock 400ms while
// the incoming one runs this plugin's 250ms, a genuine duration mismatch (confirmed on-device as
// a visible lag/desync for per-app.tsx before it was switched to transparentModal — see git
// history). Covering all four here means either presentation style gets a consistent duration,
// not just the one screen that happens to use transparentModal today.
// rns_no_animation_medium — CalcEI's own withFasterModalSlide.js overrides it too, correctly,
// for slide_from_bottom specifically (confirmed in FragmentTransactionKt: only
// SLIDE_FROM_BOTTOM/FADE_FROM_BOTTOM ever reference it) — was mistakenly carried over into an
// earlier version of this file under the belief it also backed slide_from_right's "hold the
// screen underneath" effect. It doesn't, and ByteUR has no slide_from_bottom/fade transition
// anywhere in the app to begin with, so it stays dropped here as genuinely dead weight, not
// trimmed scope.
// rns_default_enter_in/out, rns_default_exit_in/out — the small-shift (±20%) + cross-fade shape
// for animation: 'default' (per-app.tsx, 'card' presentation). The pop/close side
// (rns_default_exit_out) needs android:zAdjustment="top", copied from react-native-screens' own
// stock file for this exact animation name — without it, the reappearing screen draws over the
// closing one during the pop, and the two screens' content visibly washes out at the midpoint
// instead of cross-fading cleanly (confirmed root cause on CalcEI's own identical trial).
// react-native-screens ships a second set in res/anim-v33, which Android 13 and newer picks over
// res/anim. So both folders are written: with res/anim alone, those phones play the stock motion.
// Takes effect in native builds (the EAS APK); Expo Go's native code is fixed, so it keeps the
// stock speed.
const { withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const DURATION_MS = 250;

const FOLDERS = ["anim", "anim-v33"];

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
  "rns_slide_out_to_left.xml":
    HEADER +
    `<translate xmlns:android="http://schemas.android.com/apk/res/android"\n` +
    `    android:fromXDelta="0%"\n    android:toXDelta="-100%"\n    android:duration="${DURATION_MS}" />\n`,
  "rns_slide_in_from_left.xml":
    HEADER +
    `<translate xmlns:android="http://schemas.android.com/apk/res/android"\n` +
    `    android:fromXDelta="-100%"\n    android:toXDelta="0%"\n    android:duration="${DURATION_MS}" />\n`,
  "rns_default_enter_in.xml":
    HEADER +
    `<set xmlns:android="http://schemas.android.com/apk/res/android">\n` +
    `    <translate android:fromXDelta="20%" android:toXDelta="0%" android:duration="${DURATION_MS}" />\n` +
    `    <alpha android:fromAlpha="0.0" android:toAlpha="1.0" android:duration="${DURATION_MS}" />\n` +
    `</set>\n`,
  "rns_default_enter_out.xml":
    HEADER +
    `<set xmlns:android="http://schemas.android.com/apk/res/android">\n` +
    `    <translate android:fromXDelta="0%" android:toXDelta="-20%" android:duration="${DURATION_MS}" />\n` +
    `    <alpha android:fromAlpha="1.0" android:toAlpha="0.0" android:duration="${DURATION_MS}" />\n` +
    `</set>\n`,
  "rns_default_exit_in.xml":
    HEADER +
    `<set xmlns:android="http://schemas.android.com/apk/res/android">\n` +
    `    <translate android:fromXDelta="-20%" android:toXDelta="0%" android:duration="${DURATION_MS}" />\n` +
    `    <alpha android:fromAlpha="0.0" android:toAlpha="1.0" android:duration="${DURATION_MS}" />\n` +
    `</set>\n`,
  "rns_default_exit_out.xml":
    HEADER +
    `<set xmlns:android="http://schemas.android.com/apk/res/android" android:zAdjustment="top">\n` +
    `    <translate android:fromXDelta="0%" android:toXDelta="20%" android:duration="${DURATION_MS}" />\n` +
    `    <alpha android:fromAlpha="1.0" android:toAlpha="0.0" android:duration="${DURATION_MS}" />\n` +
    `</set>\n`,
};

module.exports = function withFasterModalSlide(config) {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      for (const folder of FOLDERS) {
        const dir = path.join(cfg.modRequest.platformProjectRoot, "app", "src", "main", "res", folder);
        fs.mkdirSync(dir, { recursive: true });
        for (const [name, xml] of Object.entries(FILES)) {
          fs.writeFileSync(path.join(dir, name), xml);
        }
      }
      return cfg;
    },
  ]);
};
