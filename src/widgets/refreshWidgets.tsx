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
// on-device). Each size now has its own font/spacing scale, further scaled
// live against each render's actual width/height (see widgetScale.ts) so
// resizing within one provider's own min/max range grows text too, not
// just the gap between tiers.
export function renderUsageWidget(widgetName: string, snapshot: UsageWidgetProps) {
  if (widgetName === 'UsageWidgetSmall') return <UsageWidgetSmall {...snapshot} />;
  if (widgetName === 'UsageWidgetLarge') return <UsageWidgetLarge {...snapshot} />;
  return <UsageWidget {...snapshot} />;
}

// Shared by every widget-refresh trigger site (theme change, language
// change, Home losing focus) so they don't each duplicate the same
// loop-over-widget-names logic — fetches the snapshot once and reuses it
// for all three providers, since the same data applies to all of them at
// once. `requestWidgetUpdate`'s `renderWidget` callback receives a fresh
// `WidgetInfo` (with that instance's *current* width/height) per placed
// widget of that name — used here so a widget the user has resized keeps
// its live-scaled font size on every refresh, not just right after a
// WIDGET_RESIZED event.
export async function refreshAllWidgets() {
  const snapshot = await getWidgetSnapshot();
  for (const widgetName of WIDGET_NAMES) {
    requestWidgetUpdate({
      widgetName,
      renderWidget: async (info) =>
        renderUsageWidget(widgetName, { ...snapshot, width: info.width, height: info.height }),
    });
  }
}
