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
// ~14px text uses) — applied to the row icons' base size before scaling.
// The ByteUR mark needs an even bigger multiplier: its own source SVG has
// much more internal transparent padding than an Ionicons glyph (by design,
// built as part of a taller stacked lockup, not a tight icon glyph), so at
// a 1:1 size it reads visibly smaller than the title text it replaces.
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
  // Live dp size from WidgetInfo — optional since widgetData.ts's snapshot
  // (the data-only half of these props) is built before any instance's
  // size is known; each renderer (widgetTaskHandler.tsx/refreshWidgets.tsx)
  // fills these in per-instance right before render.
  width?: number;
  height?: number;
};

// app.json's registered default for this provider (3x2 / 160x110dp) — the
// baseline widgetScale() grows font sizes up from. Width raised from 110dp
// per explicit ask: at the old 110dp minimum, "Mobile Data" genuinely
// couldn't fit without truncating (confirmed on-device, the math doesn't
// close no matter how fonts/padding are tuned — see UsageRow's comment),
// and since `resizeMode` is horizontal-only, dragging the widget narrower
// always lands back in that same cramped zone. Raising the floor removes
// the cramped state from the reachable range entirely, the same way
// UsageWidgetSmall's own 110dp floor already can't be dragged narrower
// (it's already at its registered minimum).
const DEFAULT_WIDTH = 160;
const DEFAULT_HEIGHT = 110;

// Real bug hit adding the icon, and it turned out to be deeper than nesting
// — checked this library's Android source
// (builder/widget/BaseWidget.java#setMarginAndFlex): `flex: N` only sets
// `LinearLayout.LayoutParams.weight`, it never sets `width: 0` the way real
// CSS flexbox (and RN's own flex) implicitly does. Without `width: 0`,
// Android's LinearLayout only distributes *leftover* space by weight after
// every child first measures at its own natural `wrap_content` size — a
// weighted child with real content doesn't get force-shrunk to an equal
// share, it keeps its full natural width and only grows further if there's
// space left over.
//
// Both sides used to split 50/50 (`flex: 1, width: 0` on both). That fixed
// the overlap, but caused a different real bug: the *value* — the one piece
// of text that should always read as the hero number, same as Home's own
// `UsageRow` (`value/label` font-size ratio there is ~2.3x, not the ~1.3x
// this widget had) — got bound to a fixed half-width box too, so a longer
// string ("1.2 GB") autosize-shrank while a shorter one in the other row
// ("0 MB") didn't, at the identical font size (confirmed on-device: the two
// rows' totals visibly different sizes in the same widget). Fixed by making
// only the icon+label side `flex: 1, width: 0` (it's secondary info, fine to
// shrink) and leaving `value` as a bare, unwrapped `TextWidget` — with only
// one weighted sibling in the row, Android measures `value` at its own full
// natural width first and gives 100% of what's left to the label side, so
// the total never shrinks due to layout.
//
// That in turn pushed the exact same bug class onto the label: its
// available width is now "whatever's left after the *other* row's value
// takes its own natural width" — "0 MB" (row 1) leaves a wider leftover than
// "1.6 GB" (row 2), so "Mobile Data" and "Wi-Fi" got independently
// autosize-shrunk by different amounts (confirmed on-device: "Mobile Data"
// visibly smaller than "Wi-Fi" in the same widget). On a hard resize this
// got worse, not just inconsistent — checked `TextWidget.java`'s autosize
// call (`setAutoSizeTextTypeUniformWithConfiguration(1, fontSize, 1, unit)`):
// the *minimum* floor is 1sp, so a squeezed-enough label column collapsed
// to a barely-visible sliver instead of degrading gracefully (confirmed
// on-device: a stretched instance showed "Mobile Data" as a tiny floating
// fragment and "Wi-Fi" essentially invisible). Fixed by dropping
// `adjustsFontSizeToFit` from the label entirely — every row now renders it
// at the exact same fixed, scale-driven size no matter what the sibling row
// looks like, with `truncate="END"` as the fallback for a genuinely
// too-tight row instead of silently shrinking to nothing.
//
// Same bug, still live on `value`: a bare `TextWidget` with no width of its
// own still gets re-measured against whatever the final resolved row layout
// turns out to be, and with `adjustsFontSizeToFit` still on, two different
// strings ("0 MB" vs. "2.1 GB") rendered at different sizes in the same
// widget (confirmed on-device — "being unbounded" didn't make it immune,
// only made the overlap/truncation bug go away). Dropped
// `adjustsFontSizeToFit` from `value` too, for the identical reason as the
// label — base sizes were also reduced across every tier per explicit ask
// ("feels cramped"), which doubles as extra headroom so `truncate="END"`
// essentially never has to actually engage for realistic `formatBytes`
// output. `value`'s base size was then set equal to `label`'s (13 for both)
// per a later explicit ask — this abandons the "value as hero number"
// framing above in favor of both reading at the same size.
//
// `value` was briefly given a `flex: 1, width: 0` bound (to protect a long
// value at an extreme squeeze, since a bare sibling has nothing for
// `truncate="END"` to truncate against) — tried both an even 50/50 and a
// 1.5:1-favoring-label split, and *both* regressed the common case: capping
// value's column to a fixed share, even a generous one, ate into the
// label's room enough that "Mobile Data" started truncating even at the
// widget's ordinary, non-squeezed default size (confirmed on-device,
// explicitly reported and reverted per direct ask — the normal case
// matters more than the rare extreme-squeeze one). Back to `value` as a
// bare, unbound `TextWidget`: it always gets its own full natural width,
// and the icon+label side (the sole weighted sibling again) absorbs
// whatever's left — exactly the structure that was already confirmed
// correct at normal sizes for most of this session. The tradeoff this
// reintroduces: a *very* long value at a *very* narrow resize has no
// explicit bound to truncate against and could overflow — accepted as the
// lesser problem.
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
  const iconSize = Math.round(10 * ROW_ICON_RATIO * scale);
  return (
    <FlexWidget
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        width: 'match_parent',
        // Without this, a truncated label (`truncate="END"`) fills right up
        // to its column's own boundary with no breathing room before the
        // value starts — confirmed on-device, a squeezed row showed
        // "Mobile …0 MB" touching. Wasn't visible before this was a fixed
        // size + truncate, since the old autosize-shrunk label rarely used
        // its full column width. `UsageWidgetSmall.tsx`'s row already had
        // this on its own outer row; this one and UsageWidgetLarge.tsx's
        // didn't.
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
              fontSize: Math.round(10 * scale),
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
          fontSize: Math.round(12 * scale),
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
//
// `width`/`height` are the widget's *current* dp size (from WidgetInfo,
// passed by widgetTaskHandler.tsx/refreshWidgets.tsx) — default to the
// registered default size so a caller that doesn't yet have live dimensions
// (there currently isn't one, but keeps this safe) renders at scale 1.
export function UsageWidget({
  mobileLabel,
  wifiLabel,
  mobileText,
  wifiText,
  gradientColors,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
}: UsageWidgetProps) {
  // maxScale 2.2 was originally sized against the old 110dp baseline's
  // ceiling (250/110 ≈ 2.27); DEFAULT_WIDTH was later raised to 160dp (see
  // that constant's own comment), dropping the *real* reachable ceiling to
  // 250/160 ≈ 1.56 — maxScale is now just an unreachable safety cap, not
  // the thing actually limiting growth. `boost: 1.15` (same treatment as
  // UsageWidgetSmall.tsx, same reason: real ceiling well under maxScale,
  // leaving growth headroom unused) pushes that reachable max up to ≈1.8,
  // still comfortably under the 2.2 cap.
  const scale = widgetScale(width, height, DEFAULT_WIDTH, DEFAULT_HEIGHT, 2.2, 'width', 1.15);
  return (
    <FlexWidget
      clickAction="REFRESH"
      accessibilityLabel="ByteUR usage widget, tap to refresh"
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
          marginTop: -Math.round(27 * TITLE_MARK_RATIO * scale * 0.2),
          marginBottom: Math.round(6 * scale),
        }}>
        <FlexWidget style={{ flex: 1, width: 0 }} />
        <ImageWidget
          image={ByteurMark}
          imageWidth={Math.round(27 * TITLE_MARK_RATIO * scale)}
          imageHeight={Math.round(27 * TITLE_MARK_RATIO * scale)}
        />
        <FlexWidget style={{ flex: 1, width: 0, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TextWidget
            text="⟳"
            maxLines={1}
            style={{
              fontSize: Math.round(13 * scale),
              color: 'rgba(255, 255, 255, 0.75)',
              adjustsFontSizeToFit: true,
            }}
          />
        </FlexWidget>
      </FlexWidget>
      <UsageRow icon={CellularIcon} label={mobileLabel} value={mobileText} scale={scale} />
      <FlexWidget style={{ height: Math.round(6 * scale) }} />
      <UsageRow icon={WifiIcon} label={wifiLabel} value={wifiText} scale={scale} />
    </FlexWidget>
  );
}
