'use no memo';
// Same reasoning as UsageWidget.tsx's header comment — walked statically by
// react-native-android-widget, needs the React Compiler opt-out.

import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import type { UsageWidgetProps } from './UsageWidget';
import { ByteurMark, CellularIcon, WifiIcon } from './widgetIcons';
import { widgetScale } from './widgetScale';

// Same reasoning as UsageWidget.tsx: Ionicons glyphs read bigger than their
// nominal size next to body text, and the ByteUR mark needs an even bigger
// multiplier to compensate for its own source SVG's extra internal padding.
const ROW_ICON_RATIO = 1.15;
const TITLE_MARK_RATIO = 1.5;
// Row label/value base sizes — the row icon tracks LABEL_BASE (via
// ROW_ICON_RATIO), same pairing UsageWidgetSmall.tsx/UsageWidget.tsx use.
const LABEL_BASE = 13;
const VALUE_BASE = 14;
// Same reasoning as UsageWidget.tsx's REFRESH_HIT_SIZE — a bounded, round
// tap target so the press ripple hugs just the icon, not the whole flex:1
// spacer it used to sit in. Bigger than Medium's to match this tier's
// larger glyph. Tightened from 34 — same "too much empty space once the
// glyph is actually centered" reasoning as Medium's own constant. Nudged
// down again, 28→26, per a direct "a bit smaller" ask.
const REFRESH_HIT_SIZE = 20;
// Base font for the refresh glyph specifically (not UsageRow's LABEL_BASE/
// VALUE_BASE above). Raised from 16 — Large's own `maxScale` (1.5) is well
// below Medium's (2.2), so on a real device the *rendered* size (base ×
// scale) could end up smaller than Medium's despite Large being the bigger
// tier, confirmed on-device via pixel measurement (Medium ~49×41px vs Large
// ~43×36px at base 16). 20 keeps Large's glyph bigger than Medium's even
// with both near their own maxScale ceiling (13 × 2.2 ≈ 28.6 vs 20 × 1.5 =
// 30) — briefly dropped to 19 for a "bit smaller" ask, kept back at 20 on
// request to preserve that margin.
const REFRESH_GLYPH_BASE = 19;

// This provider's `resizeMode` (app.json) is `"none"` — fixed-size, not
// user-resizable. The baseline this tier's fonts/icons were tuned against
// (see widgetScale.ts), not app.json's registered `minWidth`.
const DEFAULT_WIDTH = 250;
const DEFAULT_HEIGHT = 110;

// Own font scale rather than sharing UsageWidget's component — this tier is
// a visibly bigger footprint (250x110dp vs. 160x110dp), and reusing Medium's
// sizes as-is just rendered Medium's exact layout stretched into dead space
// (confirmed on-device, since `adjustsFontSizeToFit` only shrinks oversized
// text, it never grows text to fill extra room).

// Same row-layout reasoning as UsageWidget.tsx's UsageRow: only the
// icon+label side is `flex: 1, width: 0` (this library's `flex` only sets
// `LinearLayout.LayoutParams.weight`, never implies `width: 0`, so a
// weighted `value` column fought the label for leftover space and
// overlapped — confirmed on-device), `value` stays a bare `TextWidget` for
// its own full natural width, and both label and value use a fixed size +
// `truncate="END"` instead of `adjustsFontSizeToFit` (autosize shrank each
// row's label/value differently depending on the *other* row's text length
// — see UsageWidget.tsx's UsageRow comment for the full story).
function UsageRow({
  icon,
  label,
  value,
  scale,
}: {
  icon: number;
  label: string;
  value: string;
  scale: number;
}) {
  const iconSize = Math.round(LABEL_BASE * ROW_ICON_RATIO * scale);
  return (
    <FlexWidget
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        width: 'match_parent',
        flexGap: Math.round(5 * scale),
      }}>
      <FlexWidget
        style={{
          flex: 1,
          width: 0,
          flexDirection: 'row',
          alignItems: 'center',
          flexGap: Math.round(5 * scale),
        }}>
        <ImageWidget image={icon} imageWidth={iconSize} imageHeight={iconSize} />
        <FlexWidget style={{ flex: 1, width: 0 }}>
          <TextWidget
            text={label}
            maxLines={1}
            truncate="END"
            style={{
              fontSize: Math.round(LABEL_BASE * scale),
              color: 'rgba(255, 255, 255, 0.9)',
              fontWeight: '600',
              fontFamily: 'Inter_600SemiBold',
            }}
          />
        </FlexWidget>
      </FlexWidget>
      <TextWidget
        text={value}
        maxLines={1}
        truncate="END"
        style={{
          fontSize: Math.round(VALUE_BASE * scale),
          color: '#FFFFFF',
          fontWeight: '800',
          fontFamily: 'Inter_800ExtraBold',
        }}
      />
    </FlexWidget>
  );
}

export function UsageWidgetLarge({
  mobileLabel,
  wifiLabel,
  mobileText,
  wifiText,
  gradientColors,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
}: UsageWidgetProps) {
  const scale = widgetScale(width, height, DEFAULT_WIDTH, DEFAULT_HEIGHT, 1.5);
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel="ByteUR usage widget, tap to open the app"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'center',
        // Flat, not scaled — same reasoning as UsageWidgetSmall.tsx's
        // paddingHorizontal.
        paddingHorizontal: 26,
        paddingVertical: 14,
        borderRadius: 20,
        backgroundGradient: {
          from: gradientColors[0] as `#${string}`,
          to: gradientColors[1] as `#${string}`,
          orientation: 'TL_BR',
        },
      }}>
      <FlexWidget
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          width: 'match_parent',
          // Same compensation UsageWidget.tsx's title row uses — see that
          // file's comment for why (the mark's own box carries a lot of
          // built-in transparent padding the layout gap can't see).
          marginTop: -Math.round(37 * TITLE_MARK_RATIO * scale * 0.2),
          marginBottom: Math.round(6 * scale),
        }}>
        <FlexWidget style={{ flex: 1, width: 0 }} />
        <ImageWidget
          image={ByteurMark}
          imageWidth={Math.round(37 * TITLE_MARK_RATIO * scale)}
          imageHeight={Math.round(37 * TITLE_MARK_RATIO * scale)}
        />
        <FlexWidget
          style={{ flex: 1, width: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
          <FlexWidget
            clickAction="REFRESH"
            accessibilityLabel="Refresh"
            style={{
              width: Math.round(REFRESH_HIT_SIZE * scale),
              height: Math.round(REFRESH_HIT_SIZE * scale),
              borderRadius: Math.round((REFRESH_HIT_SIZE * scale) / 2),
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <TextWidget
              text="⟳"
              maxLines={1}
              style={{
                fontSize: Math.round(REFRESH_GLYPH_BASE * scale),
                color: 'rgba(255, 255, 255, 0.75)',
                fontFamily: 'Inter_400Regular',
                // Same reasoning as UsageWidget.tsx's refresh glyph —
                // without `textAlign` the library never calls Android's
                // `setGravity()`, so the glyph kept the default top/start
                // gravity inside its own box instead of centering in it.
                // `adjustsFontSizeToFit` dropped too — confirmed on-device
                // it left the glyph vertically off-center even with
                // `textAlign: 'center'` set; not needed now that the circle
                // is a comfortable fixed size the fixed fontSize always
                // fits inside.
                textAlign: 'center',
                // Confirmed on-device even with the two fixes above: the
                // glyph still sits visibly low in the circle — same "⟳"
                // font-metric issue as UsageWidget.tsx's refresh glyph, same
                // fix. 0.25 got it close but still measurably low; bumped to
                // 0.33 per a follow-up screenshot measurement.
                marginTop: -Math.round(REFRESH_GLYPH_BASE * scale * 0.33),
              }}
            />
          </FlexWidget>
        </FlexWidget>
      </FlexWidget>
      <UsageRow icon={CellularIcon} label={mobileLabel} value={mobileText} scale={scale} />
      <FlexWidget style={{ height: Math.round(6 * scale) }} />
      <UsageRow icon={WifiIcon} label={wifiLabel} value={wifiText} scale={scale} />
    </FlexWidget>
  );
}
