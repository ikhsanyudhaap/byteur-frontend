const fs = require('fs');
const path = require('path');
// expo/config-plugins' own sub-export, not @expo/config-plugins directly — both functions
// used here are part of its public surface (confirmed), and expo-doctor flags installing the
// full package directly unless a plugin genuinely needs something the sub-export doesn't
// re-export (see withHighRefreshRate.js's own mergeContents import for that real case).
const { withDangerousMod, withAndroidManifest } = require('expo/config-plugins');

// expo-quick-actions' androidIcons config bakes "shortcut_history"/"shortcut_settings" into
// res/mipmap-anydpi-v26 at prebuild time, but the shortcut module only ever looks them up at
// runtime via Resources.getIdentifier(name, "mipmap", packageName) — a dynamic string lookup
// AGP's resource shrinker (enableShrinkResourcesInReleaseBuilds, see expo-build-properties above)
// can't see, unlike ic_launcher which survives because AndroidManifest.xml references it
// directly. Same bug class CalcEI/CuanDesk both hit with their own shortcut icons — res/raw/
// keep.xml's tools:keep was NOT enough on its own across two separate CalcEI production .aab
// builds, so this applies the known-working manifest <meta-data> fix straight away instead of
// re-discovering it the hard way.
const KEEP_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="@mipmap/shortcut_history,@mipmap/shortcut_history_round,@mipmap/shortcut_settings,@mipmap/shortcut_settings_round" />
`;

const KEPT_MIPMAPS = [
  'shortcut_history', 'shortcut_history_round',
  'shortcut_settings', 'shortcut_settings_round',
];

module.exports = function withQuickActionIconKeep(config) {
  config = withDangerousMod(config, [
    'android',
    (config) => {
      const rawDir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/raw');
      fs.mkdirSync(rawDir, { recursive: true });
      fs.writeFileSync(path.join(rawDir, 'keep.xml'), KEEP_XML);
      return config;
    },
  ]);

  return withAndroidManifest(config, (config) => {
    const app = config.modResults.manifest.application[0];
    app['meta-data'] = app['meta-data'] || [];
    for (const name of KEPT_MIPMAPS) {
      const metaDataName = `com.byteur.app.quickActionIconKeep.${name}`;
      const existing = app['meta-data'].find((m) => m.$['android:name'] === metaDataName);
      if (existing) {
        existing.$['android:resource'] = `@mipmap/${name}`;
      } else {
        app['meta-data'].push({
          $: { 'android:name': metaDataName, 'android:resource': `@mipmap/${name}` },
        });
      }
    }
    return config;
  });
};
