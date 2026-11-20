'use no memo';
// react-native-android-widget walks this file's JSX tree statically to
// build the native widget layout — it never runs through React's own
// reconciler, so it can't tolerate the React Compiler's injected
// memoization hook. The directive above opts the file out of that
// compilation (must stay the literal first line).

import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import { ByteurMark, CellularIcon, WifiIcon } from './widgetIcons';
import { widgetScale } from './widgetScale';

// Ionicons glyphs read noticeably bigger than their nominal size next to
// body text (same ratio Home/History's real `<Ionicons size={16}/>` next to
// ~14px text uses) — applied to the row icons' base size. The ByteUR mark
// needs an even bigger multiplier: its own source SVG has much more
// internal transparent padding than an Ionicons glyph (by design, built as
// part of a taller stacked lockup, not a tight icon glyph), so at a 1:1
// size it reads visibly smaller than the title text it replaces.
const ROW_ICON_RATIO = 1.15;
const TITLE_MARK_RATIO = 1.4;
// Row label/value base sizes — the row icon tracks LABEL_BASE (via
// ROW_ICON_RATIO), same pairing UsageWidgetSmall.tsx uses.
const LABEL_BASE = 9;
const VALUE_BASE = 10;
// The refresh glyph's own tap target — sized bigger than the glyph for a
// comfortable hit area, round so the press ripple (see the FlexWidget
// below) reads as a circle hugging just the icon, not the whole flex:1
// spacer it used to sit in (confirmed on-device: without a bounded, round
// box, the ripple/press highlight matches the clickable view's own bounds,
// which stretched across the entire right half of the title row). Tightened
// from 24, then 20→19 per a direct ask — that 19 was tuned while Medium's
// width (110dp) didn't match DEFAULT_WIDTH (160dp), flooring `scale` at 1.
// Now that Medium is back to its registered 160dp, `scale` floats up to
// 1.15, inflating the untouched 19 along with it (19dp -> 22dp) and reading
// oversized on-device — rescaled down to compensate, same target circle
// size as before.
const REFRESH_HIT_SIZE = 15;

export type UsageWidgetProps = {
  // Full form ("Mobile Data" / "Data Seluler") — only UsageWidgetLarge.tsx
  // uses it now, the only tier with room for the full label.
  mobileLabel: string;
  // Short form ("Mobile" / "Seluler") — used by this file's own UsageWidget
  // (Medium) per explicit ask; UsageWidgetSmall.tsx dropped its label
  // entirely rather than using this.
  mobileShortLabel: string;
  wifiLabel: string;
  mobileText: string;
  wifiText: string;
  gradientColors: readonly [string, string];
  // Live dp size from WidgetInfo — optional since widgetData.ts's snapshot
  // (the data-only half of these props) is built before any instance's
  // size is known; each renderer (widgetTaskHandler.tsx/refreshWidgets.tsx)
  // fills these in per-instance right before render.
  width?: number;
  height?: number;
};

// This provider's `resizeMode` (app.json) is `"none"` — fixed-size, not
// user-resizable. The baseline this tier's fonts/icons were tuned against
// (see widgetScale.ts), matching app.json's registered `minWidth` again
// (160dp/3 cells) after a brief 110dp/2-cell detour — widened back out per
// explicit ask once the narrower card read as too cramped on-device.
const DEFAULT_WIDTH = 160;
const DEFAULT_HEIGHT = 110;

// Row text uses a fixed size + `truncate="END"` rather than
// `adjustsFontSizeToFit`: with two independently-measured columns (icon+
// label vs. value) in the same row, autosize shrinks each to whatever's
// left over from the *other* column's natural width, which differs by
// value length — "Mobile Data" rendered at a visibly different size next to
// a short "0 MB" than next to a long "1.6 GB" (confirmed on-device). A
// fixed size renders identically no matter what the sibling text is;
// `truncate="END"` is the fallback for the rare case a value gets long
// enough to not fit.
//
// Only the icon+label side is `flex: 1, width: 0` — this library's `flex`
// only sets `LinearLayout.LayoutParams.weight`, it never implies `width: 0`
// the way real flexbox does, so a weighted `value` column still measured at
// its own full natural width while also fighting the label for leftover
// space, causing an overlap (confirmed on-device). Leaving `value` as a
// bare, unwrapped `TextWidget` gives it its own full natural width first,
// and the icon+label side (the sole weighted sibling) absorbs whatever's
// left — secondary info, fine to shrink via `truncate`.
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
        flexGap: Math.round(4 * scale),
      }}>
      <FlexWidget
        style={{
          flex: 1,
          width: 0,
          flexDirection: 'row',
          alignItems: 'center',
          flexGap: Math.round(4 * scale),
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

// Headless widget tree — no React Context (ThemeContext/I18nContext) is
// available here, so every value this renders comes in as a prop already
// resolved by widgetData.ts's own AsyncStorage/native-module reads.
export function UsageWidget({
  // Per explicit ask, this tier's Mobile row uses the short "Mobile"/
  // "Seluler" label (same one UsageWidgetSmall.tsx used) instead of the
  // full "Mobile Data" — Large keeps the full label unchanged.
  mobileShortLabel,
  wifiLabel,
  mobileText,
  wifiText,
  gradientColors,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
}: UsageWidgetProps) {
  const scale = widgetScale(width, height, DEFAULT_WIDTH, DEFAULT_HEIGHT, 2.2, 'both', 1.15);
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
        paddingHorizontal: 22,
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
          // Compensates the mark's own built-in transparent padding (its
          // content only fills the middle ~55% of its square box — see
          // index.tsx's heroLogoWrap comment for the full story) so the gap
          // from the card's top edge to the *visible* icon roughly matches
          // the gap from row 2's text to the card's bottom edge, instead of
          // reading bigger just because the icon's box is taller than its
          // actual ink.
          marginTop: -Math.round(27 * TITLE_MARK_RATIO * scale * 0.2),
          marginBottom: Math.round(6 * scale),
        }}>
        <FlexWidget style={{ flex: 1, width: 0 }} />
        <ImageWidget
          image={ByteurMark}
          imageWidth={Math.round(27 * TITLE_MARK_RATIO * scale)}
          imageHeight={Math.round(27 * TITLE_MARK_RATIO * scale)}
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
                fontSize: Math.round(13 * scale),
                color: 'rgba(255, 255, 255, 0.75)',
                fontFamily: 'Inter_400Regular',
                // The outer circle's alignItems/justifyContent center the
                // TextWidget's own box within the circle, not the glyph
                // within that box — this library's TextWidget only calls
                // Android's `setGravity()` when `textAlign` is set
                // (confirmed in TextWidget.java), so without it the glyph
                // kept Android's default top/start gravity inside its own
                // box, reading as bottom-heavy/off-center within the circle.
                // `adjustsFontSizeToFit` dropped too — confirmed on-device
                // that `textAlign: 'center'` alone fixed horizontal
                // centering but left the glyph ~17px below true vertical
                // center; Android's autosize measurement changes how the
                // TextView resolves its own bounds in a way plain
                // gravity-centering doesn't fully account for. Not needed
                // anyway now that the circle is a comfortable fixed size
                // the fixed fontSize always fits inside.
                textAlign: 'center',
                // Confirmed on-device even with the two fixes above: the
                // glyph still sits visibly low in the circle — the "⟳"
                // character's own font-rendered line box isn't vertically
                // centered on its ink, same class of "icon has built-in
                // padding the layout can't see" issue already handled for
                // the ByteUR mark above with a manual offset. 0.25 got it
                // close but still measurably low; bumped to 0.33, same fix
                // applied to UsageWidgetLarge.tsx's refresh glyph.
                marginTop: -Math.round(13 * scale * 0.33),
              }}
            />
          </FlexWidget>
        </FlexWidget>
      </FlexWidget>
      <UsageRow icon={CellularIcon} label={mobileShortLabel} value={mobileText} scale={scale} />
      <FlexWidget style={{ height: Math.round(6 * scale) }} />
      <UsageRow icon={WifiIcon} label={wifiLabel} value={wifiText} scale={scale} />
    </FlexWidget>
  );
}
