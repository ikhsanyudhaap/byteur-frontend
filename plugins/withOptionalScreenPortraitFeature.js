const { withAndroidManifest } = require('@expo/config-plugins');

// app.json's "orientation": "portrait" makes Android's build tools auto-add a
// <uses-feature android:name="android.hardware.screen.portrait" android:required="true"/>
// to the merged manifest. That blocks install on devices that don't support portrait mode
// (Play Console: "Required hardware feature declarations are restricting your app's
// availability" — Phone/Tablet/Desktop/Android XR). ByteUR is locked to portrait for layout
// simplicity, not because it genuinely requires portrait-capable hardware, so this marks the
// feature optional.
module.exports = function withOptionalScreenPortraitFeature(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    manifest['uses-feature'] = manifest['uses-feature'] || [];
    const existing = manifest['uses-feature'].find(
      (f) => f.$['android:name'] === 'android.hardware.screen.portrait'
    );
    if (existing) {
      existing.$['android:required'] = 'false';
    } else {
      manifest['uses-feature'].push({
        $: { 'android:name': 'android.hardware.screen.portrait', 'android:required': 'false' },
      });
    }
    return config;
  });
};
