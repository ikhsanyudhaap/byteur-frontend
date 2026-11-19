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
const TITLE_MARK_RATIO = 1.4;

// Was sharing UsageWidget's component outright (see refreshWidgets.tsx's old
// comment), on the assumption adjustsFontSizeToFit would make it "adapt" to
// the bigger 4x2 footprint. It doesn't — Android autosize only shrinks
// oversized text to fit, it never grows text to use extra available space.
// Confirmed on-device: the Large widget rendered as Medium's exact layout
// stretched into a taller/wider box with dead space around identically-sized
// text. This is Medium's row/title structure with sizes and spacing scaled
// up to actually fill that larger canvas, and (like UsageWidget.tsx) further
// scaled live against widgetScale() so dragging it even bigger within its
// own resize range grows text too, not just this tier's own larger base.

// app.json's registered default for this provider (4x2 / 250x110dp).
const DEFAULT_WIDTH = 250;
const DEFAULT_HEIGHT = 110;

// This provider's height range (110-180dp) is the *same* as Medium's — it
// only gets more width, not more height — so once the title/row font sizes
// were bumped up (see UsageRow's comment on why), the title + two rows no
// longer fit the old 20dp padding/10dp gaps at this height: the second
// (Wi-Fi) row, measured last, got autosize-compressed vertically — both its
// label AND its value shrank together, a different bug than the per-column
// width issue UsageRow's own fix addresses (confirmed on-device: row2
// uniformly smaller than row1 in the same widget). Padding and the
// title/row gaps were tightened (20→14, 10→6) to free up the vertical room
// instead of shrinking the fonts back down.

// Only the icon+label side is `flex: 1, width: 0` — see UsageWidget.tsx's
// UsageRow comment for the full story (this library's `flex` only sets
// `LinearLayout.LayoutParams.weight`, never `width: 0`, so a weighted
// *value* box bound to a fixed share let a longer string autosize-shrink
// while a shorter one in the other row didn't, at the same base font size).
// `value` stays a bare `TextWidget` so it always renders at its own full
// natural width/size — label is secondary info and absorbs whatever's left.
// That absorbed-leftover width varies by row (driven by the *other* row's
// value length), which pushed the same inconsistent-autosize bug onto the
// label instead — worse on a hard resize, since this library's autosize
// floor is 1sp (`TextWidget.java`), so a squeezed row's label could collapse
// to a near-invisible sliver rather than degrade gracefully. Fixed by
// dropping `adjustsFontSizeToFit` from the label — it's a fixed,
// scale-driven size in every row now, with `truncate="END"` as the
// too-tight-row fallback instead of shrinking to nothing.
//
// Same bug was still live on `value` (a bare `TextWidget` with no width of
// its own isn't immune to this — "0 MB" rendered bigger than "2.1 GB" in
// the same widget, confirmed on-device). Dropped `adjustsFontSizeToFit`
// from `value` too, for the identical reason. Base sizes were also reduced
// across the board per explicit ask ("feels cramped"), which doubles as
// extra headroom so `truncate="END"` essentially never has to engage for
// realistic `formatBytes` output. `value`'s base size was then set equal to
// `label`'s (16 for both) per a later explicit ask — abandoning the "value
// as hero number" framing above in favor of both reading at the same size —
// then split again by a further explicit ask (label 18, value 20). Title
// mark base also bumped 24→30 per the same round.
//
// `value` was briefly bound (`flex: 1, width: 0`, then `flex: 1` against the
// label's `1.5`) to give `truncate="END"` something to actually truncate
// against for a long value at an extreme squeeze — reverted per the same
// direct ask as UsageWidget.tsx (see that file's comment): capping value's
// column, even generously, ate into the label's own room enough to
// truncate "Mobile Data" at the widget's *ordinary* default size, which
// matters more than the rare extreme-squeeze case. Back to a bare, unbound
// `value`.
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
  const iconSize = Math.round(16 * ROW_ICON_RATIO * scale);
  return (
    <FlexWidget
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        width: 'match_parent',
        // Same gap-missing bug UsageWidget.tsx's UsageRow had — see that
        // file's comment for why it only showed up once labels went to a
        // fixed size + truncate.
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
              fontSize: Math.round(16 * scale),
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
          fontSize: Math.round(18 * scale),
          color: '#FFFFFF',
          fontWeight: '800',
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
      clickAction="REFRESH"
      accessibilityLabel="ByteUR usage widget, tap to refresh"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'center',
        paddingHorizontal: 18,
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
        <FlexWidget style={{ flex: 1, width: 0, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TextWidget
            text="⟳"
            maxLines={1}
            style={{
              fontSize: Math.round(16 * scale),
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
