'use no memo';
// Same reasoning as UsageWidget.tsx's header comment — this file is also
// walked statically by react-native-android-widget, never through React's
// real reconciler, so it needs the same React Compiler opt-out.

import { FlexWidget, TextWidget } from 'react-native-android-widget';

import type { UsageWidgetProps } from './UsageWidget';

// A 2x1 footprint has no room for the title row or two full label+value
// rows UsageWidget uses — condensed to two compact value-only lines
// (channel conveyed by emoji, not a translated label, since there's no
// width for "Mobile Data"/"Wi-Fi" text at this size, especially in
// Indonesian). Same spirit as how a small weather widget drops to just the
// temperature instead of the full forecast.
export function UsageWidgetSmall({ mobileText, wifiText, gradientColors }: UsageWidgetProps) {
  return (
    <FlexWidget
      clickAction="REFRESH"
      accessibilityLabel="ByteUR usage widget, tap to refresh"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'center',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 20,
        backgroundGradient: {
          from: gradientColors[0] as `#${string}`,
          to: gradientColors[1] as `#${string}`,
          orientation: 'TL_BR',
        },
      }}>
      <TextWidget
        text={`📱 ${mobileText}`}
        maxLines={1}
        style={{ fontSize: 13, color: '#FFFFFF', fontWeight: '700', adjustsFontSizeToFit: true }}
      />
      <TextWidget
        text={`📶 ${wifiText}`}
        maxLines={1}
        style={{ fontSize: 13, color: '#FFFFFF', fontWeight: '700', adjustsFontSizeToFit: true }}
      />
    </FlexWidget>
  );
}
