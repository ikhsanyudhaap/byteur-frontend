import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { renderUsageWidget } from './refreshWidgets';
import { getWidgetSnapshot } from './widgetData';

// Every action except WIDGET_DELETED needs a fresh render. WIDGET_CLICK is
// included on purpose — a tap on the refresh icon (Medium/Large) or
// anywhere on Small (its only interaction; Medium/Large's own card body
// uses the special `OPEN_APP` clickAction instead, which opens the app
// natively and never reaches this handler at all) is just "render with the
// latest snapshot," the same work WIDGET_UPDATE does, not a separate code
// path. (All three providers are fixed-size (`resizeMode: "none"`,
// app.json), so there's no WIDGET_RESIZED to handle — `width`/`height` are
// still threaded through so each tier's fonts/icons can fit to whatever box
// the launcher actually placed it at, see widgetScale.ts.)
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
