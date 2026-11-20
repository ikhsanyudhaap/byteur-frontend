'use no memo';
// Same reasoning as UsageWidget.tsx's header comment — this file is also
// walked statically by react-native-android-widget, never through React's
// real reconciler, so it needs the same React Compiler opt-out.

import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import type { UsageWidgetProps } from './UsageWidget';
import { CellularIcon, WifiIcon } from './widgetIcons';
import { widgetScale } from './widgetScale';

// Value and label briefly matched 1:1 (same as Medium/Large), but per a
// later explicit ask the label went back to its own smaller fixed size —
// unlike Medium/Large's "Mobile Data"/"Wi-Fi", this tier's label is really
// just a channel tag next to the hero value, not a full caption.
const VALUE_BASE = 9;
const ICON_RATIO = 0.9;
const LABEL_BASE = 8;

// This provider's `resizeMode` (app.json) is `"none"` — fixed-size, not
// user-resizable. The baseline this tier's fonts/icons were tuned against
// (see widgetScale.ts), not app.json's registered `minWidth`.
const DEFAULT_WIDTH = 110;
const DEFAULT_HEIGHT = 40;

// A 2x1 footprint originally had no room for a label at all — condensed to
// icon+value-only lines. Per explicit ask, added the short-form label
// ("Mobile"/"Seluler", not the full "Mobile Data"/"Data Seluler" Medium/
// Large use — see translations.ts's `home.mobileShort`) so this tier gets
// the same icon+label+value shape as the bigger ones, just with text short
// enough to actually fit. "Wi-Fi" was already short enough as-is in both
// languages, reused directly.
//
// Row structure mirrors UsageWidget.tsx's UsageRow: icon and value are both
// bare (natural-width), only the label in between is `flex: 1, width: 0`
// and absorbs whatever's left — see that file's UsageRow comment for why
// label uses a fixed size + `truncate="END"` rather than
// `adjustsFontSizeToFit`.
export function UsageWidgetSmall({
  mobileText,
  wifiText,
  mobileShortLabel,
  wifiLabel,
  gradientColors,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
}: UsageWidgetProps) {
  const scale = widgetScale(width, height, DEFAULT_WIDTH, DEFAULT_HEIGHT, 1.8, 'both', 1.15);
  const iconSize = Math.round(VALUE_BASE * ICON_RATIO * scale);
  const gap = Math.round(4 * scale);
  return (
    <FlexWidget
      clickAction="REFRESH"
      accessibilityLabel="ByteUR usage widget, tap to refresh"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'center',
        // Flat, not scaled by `scale` — matches the pre-session baseline.
        // Scaling this by the same factor as content both risked
        // collapsing the label column at high scale (confirmed on-device)
        // and produced a different padding-to-card-width ratio per tier,
        // since each tier's `scale` is computed independently.
        paddingHorizontal: 16,
        paddingVertical: 4,
        borderRadius: 20,
        backgroundGradient: {
          from: gradientColors[0] as `#${string}`,
          to: gradientColors[1] as `#${string}`,
          orientation: 'TL_BR',
        },
      }}>
      <FlexWidget
        style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', flexGap: gap }}>
        <ImageWidget image={CellularIcon} imageWidth={iconSize} imageHeight={iconSize} />
        <FlexWidget style={{ flex: 1, width: 0 }}>
          <TextWidget
            text={mobileShortLabel}
            maxLines={1}
            truncate="END"
            style={{
              fontSize: Math.round(LABEL_BASE * scale),
              color: 'rgba(255, 255, 255, 0.9)',
              fontWeight: '600',
            }}
          />
        </FlexWidget>
        <TextWidget
          text={mobileText}
          maxLines={1}
          truncate="END"
          style={{
            fontSize: Math.round(VALUE_BASE * scale),
            color: '#FFFFFF',
            fontWeight: '700',
          }}
        />
      </FlexWidget>
      <FlexWidget
        style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', flexGap: gap }}>
        <ImageWidget image={WifiIcon} imageWidth={iconSize} imageHeight={iconSize} />
        <FlexWidget style={{ flex: 1, width: 0 }}>
          <TextWidget
            text={wifiLabel}
            maxLines={1}
            truncate="END"
            style={{
              fontSize: Math.round(LABEL_BASE * scale),
              color: 'rgba(255, 255, 255, 0.9)',
              fontWeight: '600',
            }}
          />
        </FlexWidget>
        <TextWidget
          text={wifiText}
          maxLines={1}
          truncate="END"
          style={{
            fontSize: Math.round(VALUE_BASE * scale),
            color: '#FFFFFF',
            fontWeight: '700',
          }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}
