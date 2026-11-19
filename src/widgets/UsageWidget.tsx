'use no memo';
// react-native-android-widget walks this file's JSX tree statically to
// build the native widget layout — it never runs through React's own
// reconciler, so it can't tolerate the React Compiler's injected
// memoization hook. The directive above opts the file out of that
// compilation (must stay the literal first line).

import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import { ByteurMark, CellularIcon, WifiIcon } from './widgetIcons';

// Ionicons glyphs read noticeably bigger than their nominal size next to
// body text (same ratio Home/History's real `<Ionicons size={16}/>` next to
// ~14px text uses) — applied to the row icons' base size. The ByteUR mark
// needs an even bigger multiplier: its own source SVG has much more
// internal transparent padding than an Ionicons glyph (by design, built as
// part of a taller stacked lockup, not a tight icon glyph), so at a 1:1
// size it reads visibly smaller than the title text it replaces.
const ROW_ICON_RATIO = 1.15;
const TITLE_MARK_RATIO = 1.4;

export type UsageWidgetProps = {
  mobileLabel: string;
  // Short form ("Mobile" vs. "Mobile Data" / "Seluler" vs. "Data Seluler")
  // — only UsageWidgetSmall.tsx uses it, Medium/Large have room for the
  // full label.
  mobileShortLabel: string;
  wifiLabel: string;
  mobileText: string;
  wifiText: string;
  gradientColors: readonly [string, string];
};

// This provider's `resizeMode` (app.json) is `"none"` — all three tiers are
// fixed-size, not user-resizable (per explicit ask, after on-device testing
// found stretching never produced a good result). No live-size scaling.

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
}: {
  icon: number;
  label: string;
  value: string;
}) {
  const iconSize = Math.round(10 * ROW_ICON_RATIO);
  return (
    <FlexWidget
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        width: 'match_parent',
        flexGap: 4,
      }}>
      <FlexWidget
        style={{
          flex: 1,
          width: 0,
          flexDirection: 'row',
          alignItems: 'center',
          flexGap: 4,
        }}>
        <ImageWidget image={icon} imageWidth={iconSize} imageHeight={iconSize} />
        <FlexWidget style={{ flex: 1, width: 0 }}>
          <TextWidget
            text={label}
            maxLines={1}
            truncate="END"
            style={{
              fontSize: 10,
              color: 'rgba(255, 255, 255, 0.9)',
              fontWeight: '600',
            }}
          />
        </FlexWidget>
      </FlexWidget>
      <TextWidget
        text={value}
        maxLines={1}
        truncate="END"
        style={{
          fontSize: 12,
          color: '#FFFFFF',
          fontWeight: '800',
        }}
      />
    </FlexWidget>
  );
}

// Headless widget tree — no React Context (ThemeContext/I18nContext) is
// available here, so every value this renders comes in as a prop already
// resolved by widgetData.ts's own AsyncStorage/native-module reads.
export function UsageWidget({
  mobileLabel,
  wifiLabel,
  mobileText,
  wifiText,
  gradientColors,
}: UsageWidgetProps) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel="ByteUR usage widget, tap to open the app"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'center',
        paddingHorizontal: 18,
        paddingVertical: 16,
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
          marginTop: -Math.round(27 * TITLE_MARK_RATIO * 0.2),
          marginBottom: 6,
        }}>
        <FlexWidget style={{ flex: 1, width: 0 }} />
        <ImageWidget
          image={ByteurMark}
          imageWidth={Math.round(27 * TITLE_MARK_RATIO)}
          imageHeight={Math.round(27 * TITLE_MARK_RATIO)}
        />
        <FlexWidget
          clickAction="REFRESH"
          accessibilityLabel="Refresh"
          style={{ flex: 1, width: 0, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TextWidget
            text="⟳"
            maxLines={1}
            style={{
              fontSize: 13,
              color: 'rgba(255, 255, 255, 0.75)',
              adjustsFontSizeToFit: true,
            }}
          />
        </FlexWidget>
      </FlexWidget>
      <UsageRow icon={CellularIcon} label={mobileLabel} value={mobileText} />
      <FlexWidget style={{ height: 6 }} />
      <UsageRow icon={WifiIcon} label={wifiLabel} value={wifiText} />
    </FlexWidget>
  );
}
