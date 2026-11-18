import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { UsageWidget } from './UsageWidget';
import { getWidgetSnapshot } from './widgetData';

// Every action except WIDGET_DELETED needs a fresh render. WIDGET_CLICK is
// included on purpose — tap-to-refresh (this widget's only interaction) is
// just "render with the latest snapshot," the same work WIDGET_UPDATE does,
// not a separate code path.
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const { widgetAction, renderWidget } = props;

  if (widgetAction === 'WIDGET_DELETED') {
    return;
  }

  const snapshot = await getWidgetSnapshot();
  renderWidget(UsageWidget(snapshot));
}
