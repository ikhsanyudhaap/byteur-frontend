'use no memo';
// Same reasoning as UsageWidget.tsx's header comment — this file is also
// walked statically by react-native-android-widget, never through React's
// real reconciler, so it needs the same React Compiler opt-out.

import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import type { UsageWidgetProps } from './UsageWidget';
import { CellularIcon, WifiIcon } from './widgetIcons';
import { widgetScale } from './widgetScale';

// app.json's registered default for this provider (2x1 / 110x40dp).
const DEFAULT_WIDTH = 110;
const DEFAULT_HEIGHT = 40;

// Value and label briefly matched 1:1 (same as Medium/Large), but per a
// later explicit ask the label went back to its own smaller fixed size —
// unlike Medium/Large's "Mobile Data"/"Wi-Fi", this tier's label is really
// just a channel tag next to the hero value, not a full caption.
const VALUE_BASE = 9;
const ICON_RATIO = 0.9;
const LABEL_BASE = 8;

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
// and absorbs whatever's left — see that file's UsageRow comment for the
// full history of why label needs a fixed (non-autosized) size +
// `truncate="END"` rather than `adjustsFontSizeToFit` (an autosized
// column's leftover width varies by row, driven by the other text in that
// row, which independently-autosized made "Mobile"/"Wi-Fi" render at
// different sizes between rows, confirmed on-device). `value` was briefly
// given the same `width: 0` bound too (to protect a long value at an
// extreme squeeze), but that regressed the common case — even a
// label-favoring split ate into the label's room enough to truncate it at
// the widget's ordinary default size, reverted per direct ask. Base size
// also reduced per explicit ask ("feels cramped"), same as the other two
// tiers.
export function UsageWidgetSmall({
  mobileText,
  wifiText,
  mobileShortLabel,
  wifiLabel,
  gradientColors,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
}: UsageWidgetProps) {
  // `boost: 1.15` — this provider's real resize ceiling (180dp/110dp ≈
  // 1.64x) fell well short of `maxScale` (1.8), so stretching all the way
  // to max width grew content less than it could have. The boost makes
  // growth reach closer to that 1.8 cap by the time it's fully stretched,
  // per explicit ask ("just a bit bigger").
  const scale = widgetScale(width, height, DEFAULT_WIDTH, DEFAULT_HEIGHT, 1.8, 'width', 1.15);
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
