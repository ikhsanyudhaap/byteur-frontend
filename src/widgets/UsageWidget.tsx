import { FlexWidget, TextWidget } from 'react-native-android-widget';

export type UsageWidgetProps = {
  mobileLabel: string;
  wifiLabel: string;
  mobileText: string;
  wifiText: string;
  gradientColors: readonly [string, string];
};

function UsageRow({ label, value }: { label: string; value: string }) {
  return (
    <FlexWidget
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: 'match_parent',
      }}>
      <TextWidget
        text={label}
        style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600' }}
      />
      <TextWidget text={value} style={{ fontSize: 16, color: '#FFFFFF', fontWeight: '800' }} />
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
          justifyContent: 'space-between',
          alignItems: 'center',
          width: 'match_parent',
          marginBottom: 10,
        }}>
        <TextWidget
          text="ByteUR"
          style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.75)', fontWeight: '700' }}
        />
        <TextWidget
          text="⟳"
          style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.75)' }}
        />
      </FlexWidget>
      <UsageRow label={mobileLabel} value={mobileText} />
      <FlexWidget style={{ height: 10 }} />
      <UsageRow label={wifiLabel} value={wifiText} />
    </FlexWidget>
  );
}
