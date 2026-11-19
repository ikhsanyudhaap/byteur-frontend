import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { renderUsageWidget } from './refreshWidgets';
import { getWidgetSnapshot } from './widgetData';

// Every action except WIDGET_DELETED needs a fresh render. WIDGET_CLICK is
// included on purpose — tap-to-refresh (this widget's only interaction) is
// just "render with the latest snapshot," the same work WIDGET_UPDATE does,
// not a separate code path. WIDGET_RESIZED is handled the same way too —
// adjustsFontSizeToFit needs a fresh render pass to actually re-measure
// against the new size, it doesn't happen automatically on a resize alone.
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const { widgetAction, widgetInfo, renderWidget } = props;

  if (widgetAction === 'WIDGET_DELETED') {
    return;
  }

  const snapshot = await getWidgetSnapshot();
  renderWidget(
    renderUsageWidget(widgetInfo.widgetName, {
      ...snapshot,
      width: widgetInfo.width,
      height: widgetInfo.height,
    }),
  );
}
