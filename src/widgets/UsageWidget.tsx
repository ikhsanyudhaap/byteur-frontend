'use no memo';
// react-native-android-widget walks this file's JSX tree statically to
// build the native widget layout — it never runs through React's own
// reconciler, so it can't tolerate the React Compiler's injected
// memoization hook. The directive above opts the file out of that
// compilation (must stay the literal first line).

import { FlexWidget, TextWidget } from 'react-native-android-widget';

export type UsageWidgetProps = {
  mobileLabel: string;
  wifiLabel: string;
  mobileText: string;
  wifiText: string;
  gradientColors: readonly [string, string];
};

// Each side gets an equal flex share (rather than label/value sized purely
// by their own content) so both have a real bound to shrink against —
// `adjustsFontSizeToFit` only has something to fit *into* once its
// container has a measured width, not an unbounded wrap_content one. This
// is what makes the row hold up both at the small 2x2 default and at
// whatever larger size the user drags the widget to, instead of guessing
// one fixed layout for a single size.
//
// `icon` prefixes the label as plain text (same recipe UsageWidgetSmall
// already uses) rather than a real icon glyph — TextWidget/FlexWidget have
// no icon-font rendering support, there's no Ionicons equivalent available
// in this headless RemoteViews tree. Keeps the widget visually consistent
// with both the in-app UsageRow (which does have a real cellular/wifi icon)
// and the Small widget variant, which already had this emoji.
function UsageRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <FlexWidget
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        width: 'match_parent',
      }}>
      <FlexWidget style={{ flex: 1 }}>
        <TextWidget
          text={`${icon} ${label}`}
          maxLines={1}
          style={{
            fontSize: 15,
            color: 'rgba(255, 255, 255, 0.9)',
            fontWeight: '600',
            adjustsFontSizeToFit: true,
          }}
        />
      </FlexWidget>
      <FlexWidget style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end' }}>
        <TextWidget
          text={value}
          maxLines={1}
          style={{
            fontSize: 20,
            color: '#FFFFFF',
            fontWeight: '800',
            adjustsFontSizeToFit: true,
          }}
        />
      </FlexWidget>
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
      clickAction="REFRESH"
      accessibilityLabel="ByteUR usage widget, tap to refresh"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: 16,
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
          marginBottom: 6,
        }}>
        <FlexWidget style={{ flex: 1 }} />
        <TextWidget
          text="ByteUR"
          maxLines={1}
          style={{
            fontSize: 19,
            color: 'rgba(255, 255, 255, 0.9)',
            fontWeight: '700',
            adjustsFontSizeToFit: true,
          }}
        />
        <FlexWidget style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TextWidget
            text="⟳"
            maxLines={1}
            style={{
              fontSize: 15,
              color: 'rgba(255, 255, 255, 0.75)',
              adjustsFontSizeToFit: true,
            }}
          />
        </FlexWidget>
      </FlexWidget>
      <UsageRow icon="📱" label={mobileLabel} value={mobileText} />
      <FlexWidget style={{ height: 6 }} />
      <UsageRow icon="📶" label={wifiLabel} value={wifiText} />
    </FlexWidget>
  );
}
