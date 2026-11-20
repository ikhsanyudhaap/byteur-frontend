// `resizeMode` is `"none"` on every provider (app.json), so this never runs
// against a live drag — but Android still hands each instance its *actual*
// placed dp size (`WidgetInfo.width/height`), which routinely exceeds the
// registered `minWidth`/`minHeight` once a launcher rounds up to its own
// home-screen grid cell. Without this, fonts/icons stay pinned to the sizes
// tuned for the registered minimum and read small inside a bigger box
// (confirmed on-device). This computes a one-time fit against the size each
// tier's constants were actually tuned for.
//
// `boost` multiplies the raw ratio before the `maxScale` cap — for a tier
// whose realistic box only grows modestly past its design baseline, this
// keeps content from reading too close to the untouched base size.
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
