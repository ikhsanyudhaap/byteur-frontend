// Expo config plugin: makes the slide-from-right screen transition open and close faster on
// Android.
//
// react-native-screens plays every `animation: "slide_from_right"` transition using the system's
// "medium animation time" (400 ms, stock Android, scaled by the user's animator-duration
// setting), and the JS `animationDuration` option is iOS-only. But an app's own resources
// override a library's resources of the same name, so we ship replacements for the three files
// that make up this transition:
//   rns_slide_in_from_right  - the new screen sliding in from the right (open)
//   rns_slide_out_to_right   - the screen sliding back out to the right (close)
//   rns_no_animation_medium  - the screen underneath, held in place for the same length so both
//                               end together (verified in react-native-screens'
//                               FragmentTransactionKt)
// Trimmed from CalcEI's withFasterModalSlide.js, which also overrides slide_from_bottom and fade
// — ByteUR has no bottom-sheet modal or fade transition anywhere in the app, only
// per-app.tsx's slide_from_right push, so those four files would be dead weight here.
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
  "rns_no_animation_medium.xml":
    HEADER +
    `<alpha xmlns:android="http://schemas.android.com/apk/res/android"\n` +
    `    android:fromAlpha="1.0"\n    android:toAlpha="1.0"\n    android:duration="${DURATION_MS}" />\n`,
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
