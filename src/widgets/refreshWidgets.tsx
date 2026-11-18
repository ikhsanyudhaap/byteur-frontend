import { requestWidgetUpdate } from 'react-native-android-widget';

import { UsageWidget, type UsageWidgetProps } from './UsageWidget';
import { UsageWidgetSmall } from './UsageWidgetSmall';
import { getWidgetSnapshot } from './widgetData';

// Each entry here must match a `name` registered in app.json's
// react-native-android-widget plugin config — these are three separate
// widget providers (so they each show as their own pickable preview in the
// Android widget picker), not three sizes of one provider.
export const WIDGET_NAMES = ['UsageWidgetSmall', 'UsageWidget', 'UsageWidgetLarge'] as const;

// UsageWidget (medium) and UsageWidgetLarge intentionally share the exact
// same component — they only differ in their registered default/max
// dimensions in app.json, relying on UsageWidget's own adjustsFontSizeToFit
// layout to adapt rather than needing a third near-duplicate component.
export function renderUsageWidget(widgetName: string, snapshot: UsageWidgetProps) {
  if (widgetName === 'UsageWidgetSmall') return <UsageWidgetSmall {...snapshot} />;
  return <UsageWidget {...snapshot} />;
}

// Shared by every widget-refresh trigger site (theme change, language
// change, Home losing focus) so they don't each duplicate the same
// loop-over-widget-names logic — fetches the snapshot once and reuses it
// for all three providers, since the same data applies to all of them at
// once.
export async function refreshAllWidgets() {
  const snapshot = await getWidgetSnapshot();
  for (const widgetName of WIDGET_NAMES) {
    requestWidgetUpdate({
      widgetName,
      renderWidget: async () => renderUsageWidget(widgetName, snapshot),
    });
  }
}
