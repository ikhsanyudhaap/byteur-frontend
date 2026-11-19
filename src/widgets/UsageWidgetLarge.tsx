'use no memo';
// Same reasoning as UsageWidget.tsx's header comment — walked statically by
// react-native-android-widget, needs the React Compiler opt-out.

import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import type { UsageWidgetProps } from './UsageWidget';
import { ByteurMark, CellularIcon, WifiIcon } from './widgetIcons';

// Same reasoning as UsageWidget.tsx: Ionicons glyphs read bigger than their
// nominal size next to body text, and the ByteUR mark needs an even bigger
// multiplier to compensate for its own source SVG's extra internal padding.
const ROW_ICON_RATIO = 1.15;
const TITLE_MARK_RATIO = 1.4;

// This provider's `resizeMode` (app.json) is `"none"` — fixed-size, not
// user-resizable (per explicit ask, after on-device testing found
// stretching never produced a good result). No live-size scaling.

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
}: {
  icon: number;
  label: string;
  value: string;
}) {
  const iconSize = Math.round(16 * ROW_ICON_RATIO);
  return (
    <FlexWidget
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        width: 'match_parent',
        flexGap: 5,
      }}>
      <FlexWidget
        style={{
          flex: 1,
          width: 0,
          flexDirection: 'row',
          alignItems: 'center',
          flexGap: 5,
        }}>
        <ImageWidget image={icon} imageWidth={iconSize} imageHeight={iconSize} />
        <FlexWidget style={{ flex: 1, width: 0 }}>
          <TextWidget
            text={label}
            maxLines={1}
            truncate="END"
            style={{
              fontSize: 16,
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
          fontSize: 18,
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
          marginTop: -Math.round(37 * TITLE_MARK_RATIO * 0.2),
          marginBottom: 6,
        }}>
        <FlexWidget style={{ flex: 1, width: 0 }} />
        <ImageWidget
          image={ByteurMark}
          imageWidth={Math.round(37 * TITLE_MARK_RATIO)}
          imageHeight={Math.round(37 * TITLE_MARK_RATIO)}
        />
        <FlexWidget
          clickAction="REFRESH"
          accessibilityLabel="Refresh"
          style={{ flex: 1, width: 0, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TextWidget
            text="⟳"
            maxLines={1}
            style={{
              fontSize: 16,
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
