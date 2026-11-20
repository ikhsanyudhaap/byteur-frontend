const fs = require('fs');
const path = require('path');
const { withDangerousMod, withStringsXml } = require('expo/config-plugins');

// A static `previewImage` bitmap has a fixed intrinsic aspect ratio that the
// widget picker must preserve when fitting it into its own preview-card
// slot — if the slot's real shape (picker/launcher-determined, not under our
// control) doesn't match our image's ratio, the picker's own background
// shows through the gap as a letterboxing bar. Confirmed repeatedly
// on-device (ByteUR 2026-11-20 session): tuning the image's own canvas
// ratio only ever reduces the mismatch, never guarantees it away, since the
// real slot shape isn't reliably predictable.
//
// `android:previewLayout` (API 31+) sidesteps the whole problem: instead of
// a bitmap, the OS inflates a real Android layout for the preview. A layout
// built with `match_parent` root dimensions (same as this app's actual
// RemoteViews widgets already use) simply resizes to fill whatever slot
// the picker gives it — no fixed aspect ratio to preserve, so no
// letterboxing is possible regardless of how the picker sizes that slot.
// `previewImage` is left in place as the pre-31 fallback (`react-native-
// android-widget`'s own plugin already writes it); this one adds
// `previewLayout` on top, after that plugin has already generated each
// widgetprovider_<name>.xml — must run after `react-native-android-widget`
// in app.json's `plugins` array.
//
// Static placeholder content only (same numbers the previewImage mockups
// use) — a previewLayout, like previewImage, has no live data binding.
// Text uses the system default bold sans-serif, not the app's bundled Inter
// — `withFonts` (react-native-android-widget's own plugin) copies font
// files to `assets/fonts/`, not `res/font/`, so they're not available to a
// plain Android layout resource without separately re-copying them there;
// not worth the extra complexity for a preview-only card.

// Darkened 45% via darkenForContrast() — same transform widgetData.ts
// applies before the real widget ever renders this gradient, so this
// preview matches what actually ships on the home screen instead of the
// brighter raw brand color (docs/branding/gen_widget_previews.py's own
// GRADIENT constant applies the identical transform, same reasoning).
const ELECTRIC_START = '#6A1574';
const ELECTRIC_END = '#036475';

const GRADIENT_DRAWABLE = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <corners android:radius="20dp" />
    <gradient
        android:type="linear"
        android:angle="315"
        android:startColor="${ELECTRIC_START}"
        android:endColor="${ELECTRIC_END}" />
</shape>
`;

function row({ iconDrawable, iconSize, label, value, labelSize, valueSize, marginTop }) {
  return `
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="horizontal"
        android:gravity="center_vertical"
        ${marginTop ? `android:layout_marginTop="${marginTop}dp"` : ''}>
        <ImageView
            android:layout_width="${iconSize}dp"
            android:layout_height="${iconSize}dp"
            android:layout_marginEnd="6dp"
            android:src="@drawable/${iconDrawable}" />
        <TextView
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:maxLines="1"
            android:ellipsize="end"
            android:textColor="#E6FFFFFF"
            android:textStyle="bold"
            android:textSize="${labelSize}sp"
            android:text="${label}" />
        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:maxLines="1"
            android:textColor="#FFFFFF"
            android:textStyle="bold"
            android:textSize="${valueSize}sp"
            android:text="${value}" />
    </LinearLayout>`;
}

function smallLayout() {
  return `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:gravity="center_vertical"
    android:background="@drawable/widget_preview_gradient"
    android:paddingHorizontal="16dp"
    android:paddingVertical="6dp">
    ${row({ iconDrawable: 'widget_icon_cellular', iconSize: 14, label: 'Mobile', value: '128 MB', labelSize: 13, valueSize: 14 })}
    ${row({ iconDrawable: 'widget_icon_wifi', iconSize: 14, label: 'Wi-Fi', value: '1.2 GB', labelSize: 13, valueSize: 14, marginTop: 6 })}
</LinearLayout>
`;
}

function markAndRefreshRow(markSize) {
  return `
    <RelativeLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginBottom="10dp">
        <ImageView
            android:layout_width="${markSize}dp"
            android:layout_height="${markSize}dp"
            android:layout_centerHorizontal="true"
            android:src="@drawable/widget_mark" />
        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_alignParentEnd="true"
            android:layout_centerVertical="true"
            android:textColor="#BFFFFFFF"
            android:textSize="16sp"
            android:text="&#8635;" />
    </RelativeLayout>`;
}

function mediumLayout() {
  return `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:gravity="center_vertical"
    android:background="@drawable/widget_preview_gradient"
    android:paddingHorizontal="18dp"
    android:paddingVertical="16dp">
    ${markAndRefreshRow(36)}
    ${row({ iconDrawable: 'widget_icon_cellular', iconSize: 15, label: 'Mobile Data', value: '128 MB', labelSize: 13, valueSize: 15 })}
    ${row({ iconDrawable: 'widget_icon_wifi', iconSize: 15, label: 'Wi-Fi', value: '1.2 GB', labelSize: 13, valueSize: 15, marginTop: 10 })}
</LinearLayout>
`;
}

function largeLayout() {
  return `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:gravity="center_vertical"
    android:background="@drawable/widget_preview_gradient"
    android:paddingHorizontal="18dp"
    android:paddingVertical="14dp">
    ${markAndRefreshRow(44)}
    ${row({ iconDrawable: 'widget_icon_cellular', iconSize: 18, label: 'Mobile Data', value: '128 MB', labelSize: 16, valueSize: 18 })}
    ${row({ iconDrawable: 'widget_icon_wifi', iconSize: 18, label: 'Wi-Fi', value: '1.2 GB', labelSize: 16, valueSize: 18, marginTop: 10 })}
</LinearLayout>
`;
}

// Maps each app.json widget `name` (lowercased, matching how react-native-
// android-widget names its generated widgetprovider_<name>.xml) to the
// preview layout resource name this plugin writes for it.
const PREVIEW_LAYOUTS = {
  usagewidgetsmall: { fileName: 'widget_preview_small', build: smallLayout },
  usagewidget: { fileName: 'widget_preview_medium', build: mediumLayout },
  usagewidgetlarge: { fileName: 'widget_preview_large', build: largeLayout },
};

const ICON_SOURCES = {
  widget_icon_cellular: 'assets/images/widget-icon-cellular.png',
  widget_icon_wifi: 'assets/images/widget-icon-wifi.png',
  widget_mark: 'assets/images/widget-mark.png',
};

module.exports = function withWidgetPreviewLayout(config) {
  // Two separate mod registrations, not one — react-native-android-widget
  // writes each widgetprovider_<name>.xml from its own `withDangerousMod`
  // call (one per widget, nested inside a forEach in its plugin source),
  // and empirically (confirmed by running prebuild) that doesn't execute
  // before a second plugin's own `withDangerousMod`, even when this plugin
  // is registered later in app.json's `plugins` array — Expo merges every
  // dangerousMod registration into one combined phase with no guaranteed
  // inter-plugin order. The drawable/layout files below have no ordering
  // requirement (nothing reads them from another plugin), so they stay in
  // `withDangerousMod`. Patching the already-written provider XML does
  // have one, so it runs as a `withStringsXml` mod instead — Expo compiles
  // every "safe" (non-dangerous) mod strictly after the whole dangerousMod
  // phase finishes, which is what actually guarantees the provider XML
  // exists by the time this callback runs. strings.xml itself is
  // untouched; this only borrows its guaranteed-later execution point.
  config = withDangerousMod(config, [
    'android',
    (config) => {
      const androidRoot = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res');
      const drawableDir = path.join(androidRoot, 'drawable');
      const layoutDir = path.join(androidRoot, 'layout');
      fs.mkdirSync(drawableDir, { recursive: true });
      fs.mkdirSync(layoutDir, { recursive: true });

      fs.writeFileSync(path.join(drawableDir, 'widget_preview_gradient.xml'), GRADIENT_DRAWABLE);

      for (const [drawableName, relativeSrc] of Object.entries(ICON_SOURCES)) {
        const src = path.join(config.modRequest.projectRoot, relativeSrc);
        fs.copyFileSync(src, path.join(drawableDir, `${drawableName}.png`));
      }

      for (const { fileName, build } of Object.values(PREVIEW_LAYOUTS)) {
        fs.writeFileSync(path.join(layoutDir, `${fileName}.xml`), build());
      }

      return config;
    },
  ]);

  return withStringsXml(config, (config) => {
    const xmlDir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    for (const [providerName, { fileName }] of Object.entries(PREVIEW_LAYOUTS)) {
      const providerXmlPath = path.join(xmlDir, `widgetprovider_${providerName}.xml`);
      const xml = fs.readFileSync(providerXmlPath, 'utf8');
      if (xml.includes('android:previewLayout=')) continue;
      const patched = xml.replace(
        /android:previewImage="[^"]*"/,
        (match) => `${match}\n    android:previewLayout="@layout/${fileName}"`,
      );
      fs.writeFileSync(providerXmlPath, patched);
    }
    return config;
  });
};
