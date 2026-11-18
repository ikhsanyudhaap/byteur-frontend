// Expo config plugin: requests the display's highest available refresh rate on Android.
//
// A high-refresh-rate panel (90/120Hz) does not get used automatically just because the
// hardware supports it — an app has to explicitly request it, or Android renders at the OS
// default (60Hz) regardless of the panel's true maximum. This injects a request into
// MainActivity's onCreate() for the highest refreshRate among the display's supportedModes at
// the current resolution — dynamic per device, not hardcoded to 120Hz, so a 90Hz phone gets
// 90Hz and a 60Hz-only phone is unaffected (no higher mode exists to pick). Ported from CalcEI's
// plugin of the same name. Takes effect in native builds only (the EAS build); Expo Go's native
// shell is fixed, so this can never be observed there.
const { withMainActivity } = require("expo/config-plugins");
const { mergeContents } = require("@expo/config-plugins/build/utils/generateCode");

const KOTLIN_SNIPPET =
  `    // Request the display's highest available refresh rate at the current resolution.\n` +
  `    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {\n` +
  `      val currentMode = window.windowManager.defaultDisplay.mode\n` +
  `      val bestMode = window.windowManager.defaultDisplay.supportedModes\n` +
  `        .filter { it.physicalWidth == currentMode.physicalWidth && it.physicalHeight == currentMode.physicalHeight }\n` +
  `        .maxByOrNull { it.refreshRate }\n` +
  `      if (bestMode != null && bestMode.modeId != currentMode.modeId) {\n` +
  `        val params = window.attributes\n` +
  `        params.preferredDisplayModeId = bestMode.modeId\n` +
  `        window.attributes = params\n` +
  `      }\n` +
  `    }`;

module.exports = function withHighRefreshRate(config) {
  return withMainActivity(config, (cfg) => {
    if (cfg.modResults.language !== "kt") {
      throw new Error("withHighRefreshRate only supports Kotlin MainActivity (Expo's default).");
    }
    const result = mergeContents({
      tag: "byteur-high-refresh-rate",
      src: cfg.modResults.contents,
      newSrc: KOTLIN_SNIPPET,
      anchor: /super\.onCreate\(null\)/,
      offset: 1,
      comment: "//",
    });
    cfg.modResults.contents = result.contents;
    return cfg;
  });
};
