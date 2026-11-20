'use no memo';
// Same reasoning as UsageWidget.tsx's header comment — this file is also
// walked statically by react-native-android-widget, never through React's
// real reconciler, so it needs the same React Compiler opt-out.

import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import type { UsageWidgetProps } from './UsageWidget';
import { CellularIcon, WifiIcon } from './widgetIcons';
import { widgetScale } from './widgetScale';

// Labels dropped per explicit ask — this tier only has room for icon +
// value, the label text was crowding the value. Icon stays as the channel
// indicator in the label's place.
const VALUE_BASE = 9;
const ICON_RATIO = 0.9;

// This provider's `resizeMode` (app.json) is `"none"` — fixed-size, not
// user-resizable. The baseline this tier's fonts/icons were tuned against
// (see widgetScale.ts), not app.json's registered `minWidth`.
const DEFAULT_WIDTH = 110;
const DEFAULT_HEIGHT = 40;

// A 2x1 footprint has room for icon + value only — label tried, but it
// crowded the value, so it's gone. Icon pinned left, value pinned right
// (`justifyContent: 'space-between'`) so the value gets the row's full
// breathing room instead of sitting right against the icon.
export function UsageWidgetSmall({
  mobileText,
  wifiText,
  gradientColors,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
}: UsageWidgetProps) {
  const scale = widgetScale(width, height, DEFAULT_WIDTH, DEFAULT_HEIGHT, 1.8, 'both', 1.15);
  const iconSize = Math.round(VALUE_BASE * ICON_RATIO * scale);
  const rowGap = Math.round(6 * scale);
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
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundGradient: {
          from: gradientColors[0] as `#${string}`,
          to: gradientColors[1] as `#${string}`,
          orientation: 'TL_BR',
        },
      }}>
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <ImageWidget image={CellularIcon} imageWidth={iconSize} imageHeight={iconSize} />
        <TextWidget
          text={mobileText}
          maxLines={1}
          truncate="END"
          style={{
            fontSize: Math.round(VALUE_BASE * scale),
            color: '#FFFFFF',
            fontWeight: '700',
            fontFamily: 'Inter_700Bold',
          }}
        />
      </FlexWidget>
      {/* Gap between the Mobile and Wi-Fi rows, per explicit ask. */}
      <FlexWidget style={{ height: rowGap }} />
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <ImageWidget image={WifiIcon} imageWidth={iconSize} imageHeight={iconSize} />
        <TextWidget
          text={wifiText}
          maxLines={1}
          truncate="END"
          style={{
            fontSize: Math.round(VALUE_BASE * scale),
            color: '#FFFFFF',
            fontWeight: '700',
            fontFamily: 'Inter_700Bold',
          }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}
