import { requestWidgetUpdate } from 'react-native-android-widget';

import { UsageWidget, type UsageWidgetProps } from './UsageWidget';
import { UsageWidgetLarge } from './UsageWidgetLarge';
import { UsageWidgetSmall } from './UsageWidgetSmall';
import { getWidgetSnapshot } from './widgetData';

// Each entry here must match a `name` registered in app.json's
// react-native-android-widget plugin config — these are three separate
// widget providers (so they each show as their own pickable preview in the
// Android widget picker), not three sizes of one provider.
export const WIDGET_NAMES = ['UsageWidgetSmall', 'UsageWidget', 'UsageWidgetLarge'] as const;

// UsageWidget (medium) and UsageWidgetLarge used to share the exact same
// component on the assumption adjustsFontSizeToFit would make it adapt to
// the bigger footprint — it only shrinks oversized text, never grows it, so
// Large rendered as Medium's layout stretched into dead space (confirmed
// on-device). Each size now has its own fixed font/spacing scale instead.
export function renderUsageWidget(widgetName: string, snapshot: UsageWidgetProps) {
  if (widgetName === 'UsageWidgetSmall') return <UsageWidgetSmall {...snapshot} />;
  if (widgetName === 'UsageWidgetLarge') return <UsageWidgetLarge {...snapshot} />;
  return <UsageWidget {...snapshot} />;
}

// Shared by every widget-refresh trigger site (theme change, language
// change, Home or History losing focus or the app being left, the background
// check) so they don't each duplicate the same
// loop-over-widget-names logic — fetches the snapshot once and reuses it
// for all three providers, since the same data applies to all of them at
// once.
export async function refreshAllWidgets() {
  const snapshot = await getWidgetSnapshot();
  await Promise.all(
    WIDGET_NAMES.map((widgetName) =>
      requestWidgetUpdate({
        widgetName,
        renderWidget: async (widgetInfo) =>
          renderUsageWidget(widgetName, {
            ...snapshot,
            width: widgetInfo.width,
            height: widgetInfo.height,
          }),
      }),
    ),
  );
}
