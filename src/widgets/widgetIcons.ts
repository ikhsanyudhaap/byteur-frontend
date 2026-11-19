// TextWidget/FlexWidget have no icon-font rendering support in this headless
// RemoteViews tree, so the Home/History cellular-outline/wifi-outline
// Ionicons and the ByteUR mark are pre-rendered to white PNGs (sources at
// ~/byteur/docs/branding/widget-icon-*.svg / widget-mark.svg) and displayed
// via ImageWidget instead — one `require` each here so every widget
// component references the same bundled asset rather than re-requiring the
// path itself.
export const CellularIcon = require('../../assets/images/widget-icon-cellular.png');
export const WifiIcon = require('../../assets/images/widget-icon-wifi.png');
export const ByteurMark = require('../../assets/images/widget-mark.png');
