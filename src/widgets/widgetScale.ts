// react-native-android-widget's adjustsFontSizeToFit only shrinks oversized
// text to fit — it never grows text to use extra space when a user drags a
// widget larger than its registered default (confirmed on-device: Medium/
// Large both rendered their default-size layout stretched into dead space).
// WidgetInfo carries the widget's *current* dp width/height on every render,
// including WIDGET_RESIZED, so this computes a real scale factor from that
// instead. Growth is capped well below the full resize ratio so a widget
// dragged to its absolute max doesn't blow text out of proportion —
// adjustsFontSizeToFit stays on every TextWidget as a shrink-back safety net
// for cases this can't anticipate (e.g. long Indonesian labels at a tiny
// width-only stretch).
//
// `axis: 'width'` is for a provider whose `resizeMode` (app.json) is
// `"horizontal"` only (Small/Medium, as of this writing) — once height can
// never change, `Math.min(widthRatio, heightRatio)` would permanently
// evaluate to 1 (height's own ratio is pinned at exactly 1 forever), so
// content would never grow no matter how wide it's stretched. Using width
// alone is safe specifically *because* height is locked by config — there's
// no vertical-overflow risk left to guard against for these providers.
//
// `boost` multiplies the raw width/height ratio before the `maxScale` cap
// is applied — for a provider whose actual resize range (maxResizeWidth /
// defaultWidth) falls short of `maxScale`, growth otherwise stops at that
// physical ceiling with room left under the cap unused (e.g. Small's own
// 180dp/110dp ≈ 1.64x real ceiling, well under its maxScale of 1.8).
// Default 1 — no effect unless a provider explicitly wants to grow faster
// than the raw ratio across its actual draggable range.
export function widgetScale(
  width: number,
  height: number,
  defaultWidth: number,
  defaultHeight: number,
  maxScale: number,
  axis: 'both' | 'width' = 'both',
  boost = 1,
) {
  const ratio =
    axis === 'width' ? width / defaultWidth : Math.min(width / defaultWidth, height / defaultHeight);
  return Math.max(1, Math.min(ratio * boost, maxScale));
}
