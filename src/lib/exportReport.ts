import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { Colors } from '@/constants/theme';
import type { FlagKind, PerAppRow } from '@/hooks/usePerAppUsage';
import type { Locale } from '@/i18n/translations';
import { formatBytes } from '@/utils/formatBytes';

// Mirrors CalcEI's own `exportFileName`/`safeFileSegment` (src/utils/export.ts)
// — a readable, deterministic name like "ByteUR_Report_26_November_2026"
// instead of a plain timestamp, so a file sitting in Downloads/Files/an
// email attachment is recognizable on its own. Strips anything unsafe
// across both iOS/Android filesystems and share sheets without touching
// case, same guard CalcEI's version has (a locale's month name is the only
// realistic source of stray punctuation here).
function safeFileSegment(s: string): string {
  return s.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '');
}

export function buildExportFileName(fileWord: string, periodSegment: string): string {
  return safeFileSegment(`ByteUR_${fileWord}_${periodSegment}`);
}

// App names come from other developers. A leading apostrophe makes a
// spreadsheet show a name like "=1+1" as text instead of running it.
function csvEscape(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function flagLabel(flag: FlagKind, t: (key: string) => string): string {
  switch (flag) {
    case 'none':
      return t('perApp.exportFlagNone');
    case 'mobile':
      return t('perApp.flaggedBadgeMobile');
    case 'wifi':
      return t('perApp.flaggedBadgeWifi');
    case 'both':
      return t('perApp.flaggedBadge');
  }
}

// Human-readable (formatBytes), not raw bytes — a column-for-column match
// with what the screen itself already shows, so an export can't read as
// disagreeing with the app over the same numbers.
export function buildUsageReportCsv(rows: PerAppRow[], t: (key: string) => string, locale: Locale): string {
  const header = [
    t('perApp.exportColApp'),
    t('perApp.exportColPackage'),
    t('perApp.exportColMobile'),
    t('perApp.exportColWifi'),
    t('perApp.exportColMobileForeground'),
    t('perApp.exportColMobileBackground'),
    t('perApp.exportColWifiForeground'),
    t('perApp.exportColWifiBackground'),
    t('perApp.exportColFlagged'),
  ];
  const lines = rows.map((row) =>
    [
      row.appLabel,
      row.packageName,
      formatBytes(row.mobileTotalBytes, locale),
      formatBytes(row.wifiTotalBytes, locale),
      formatBytes(row.mobileForegroundBytes, locale),
      formatBytes(row.mobileBackgroundBytes, locale),
      formatBytes(row.wifiForegroundBytes, locale),
      formatBytes(row.wifiBackgroundBytes, locale),
      flagLabel(row.flag, t),
    ]
      .map(csvEscape)
      .join(','),
  );
  return [header.join(','), ...lines].join('\n');
}

// `fileName` (no extension — see `buildExportFileName`) names both the
// cache file and what the share sheet/recipient actually sees; re-exporting
// the exact same period now intentionally produces the exact same name
// (the share sheet's own Replace/Keep Both prompt handles a repeat export),
// trading the old timestamp-based uniqueness for a name that's actually
// recognizable, same tradeoff CalcEI's own export already makes. Both writers
// below therefore pass `overwrite`: the previous export is usually still in
// the cache, and expo-file-system throws on an existing file by default.
export async function shareUsageReportCsv(csv: string, dialogTitle: string, fileName: string): Promise<void> {
  const file = new File(Paths.cache, `${fileName}.csv`);
  file.create({ overwrite: true });
  await file.write(csv);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle });
  }
}

function htmlEscape(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

// Print-safe tokens pulled from the light palette specifically, not the
// dark-mode-adaptive theme hook — a PDF always renders on a white page
// regardless of the device's current theme, same reasoning as CalcEI's own
// exportPdf. No gradient accent color: unlike CalcEI's single fixed brand
// hue, ByteUR's accent is one of 10 user-chosen gradient variants (see
// GradientVariants, theme.ts), so baking in any one of them here would
// make the PDF disagree with whichever variant the user actually has
// selected. Neutral monochrome avoids that mismatch entirely.
const TEXT_PRIMARY = Colors.light.text;
const TEXT_SECONDARY = Colors.light.textSecondary;
const BORDER = Colors.light.border;
const SURFACE_TINT = Colors.light.background;

// Same 9 columns as the CSV export, same values (formatBytes, not raw
// bytes) — a column-for-column match so the two export formats can never
// read as disagreeing with each other over the same data.
export function buildUsageReportHtml(rows: PerAppRow[], t: (key: string) => string, locale: Locale): string {
  const rowsHtml = rows
    .map(
      (row) => `<tr>
      <td>${htmlEscape(row.appLabel)}</td>
      <td class="muted">${htmlEscape(row.packageName)}</td>
      <td class="num">${formatBytes(row.mobileTotalBytes, locale)}</td>
      <td class="num">${formatBytes(row.wifiTotalBytes, locale)}</td>
      <td class="num muted">${formatBytes(row.mobileForegroundBytes, locale)}</td>
      <td class="num muted">${formatBytes(row.mobileBackgroundBytes, locale)}</td>
      <td class="num muted">${formatBytes(row.wifiForegroundBytes, locale)}</td>
      <td class="num muted">${formatBytes(row.wifiBackgroundBytes, locale)}</td>
      <td>${htmlEscape(flagLabel(row.flag, t))}</td>
    </tr>`,
    )
    .join('');
  const totalMobile = rows.reduce((sum, row) => sum + row.mobileTotalBytes, 0);
  const totalWifi = rows.reduce((sum, row) => sum + row.wifiTotalBytes, 0);
  const generatedOn = new Date().toLocaleString(locale);

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${htmlEscape(t('perApp.exportReport'))}</title><style>
    @page{margin:24px;}
    *{font-family:-apple-system,Helvetica,Arial,sans-serif;} body{margin:0;color:${TEXT_PRIMARY};}
    h1{margin:0;font-size:20px;} .sub{color:${TEXT_SECONDARY};margin:2px 0 16px;font-size:11px;}
    .cards{display:flex;gap:10px;margin-bottom:16px;} .card{flex:1;border:1px solid ${BORDER};border-radius:12px;padding:10px 12px;}
    .card .l{font-size:10px;color:${TEXT_SECONDARY};text-transform:uppercase;letter-spacing:.5px;} .card .v{font-size:16px;font-weight:700;margin-top:3px;}
    table{width:100%;border-collapse:collapse;font-size:10px;} th{text-align:left;background:${SURFACE_TINT};padding:6px 7px;border-bottom:2px solid ${BORDER};}
    td{padding:6px 7px;border-bottom:1px solid ${BORDER};} td.num{text-align:right;font-weight:600;white-space:nowrap;} td.muted{color:${TEXT_SECONDARY};}
    .foot{margin-top:12px;color:${TEXT_SECONDARY};font-size:10px;}
    </style></head><body>
    <h1>${htmlEscape(t('perApp.exportReport'))}</h1><div class="sub">ByteUR</div>
    <div class="cards">
      <div class="card"><div class="l">${htmlEscape(t('home.mobileData'))}</div><div class="v">${formatBytes(totalMobile, locale)}</div></div>
      <div class="card"><div class="l">${htmlEscape(t('home.wifi'))}</div><div class="v">${formatBytes(totalWifi, locale)}</div></div>
    </div>
    <table><thead><tr>
      <th>${htmlEscape(t('perApp.exportColApp'))}</th>
      <th>${htmlEscape(t('perApp.exportColPackage'))}</th>
      <th style="text-align:right">${htmlEscape(t('perApp.exportColMobile'))}</th>
      <th style="text-align:right">${htmlEscape(t('perApp.exportColWifi'))}</th>
      <th style="text-align:right">${htmlEscape(t('perApp.exportColMobileForeground'))}</th>
      <th style="text-align:right">${htmlEscape(t('perApp.exportColMobileBackground'))}</th>
      <th style="text-align:right">${htmlEscape(t('perApp.exportColWifiForeground'))}</th>
      <th style="text-align:right">${htmlEscape(t('perApp.exportColWifiBackground'))}</th>
      <th>${htmlEscape(t('perApp.exportColFlagged'))}</th>
    </tr></thead><tbody>${rowsHtml}</tbody></table>
    <div class="foot">${htmlEscape(t('perApp.exportGeneratedOn'))} ${htmlEscape(generatedOn)}</div>
    </body></html>`;
}

// Deliberately does NOT use the base64 round-trip CalcEI's own PDF export
// needs (see its printOrShareHtml comment) — that workaround exists for a
// historical Expo Go file-reading reliability concern, which doesn't apply
// here: expo-print ships native code, so this feature only ever runs in a
// native dev-client/release build to begin with, never under Expo Go.
// `printToFileAsync`'s own result `uri` is real and directly readable, so
// this just moves that file to a filename/location we control (confirmed
// via SDK 58 docs: `File.move()` accepts a `File` destination and updates
// `uri` to point at the new location) instead of copying bytes through JS.
export async function shareUsageReportPdf(html: string, dialogTitle: string, fileName: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html });
  const destination = new File(Paths.cache, `${fileName}.pdf`);
  await new File(uri).move(destination, { overwrite: true });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(destination.uri, { mimeType: 'application/pdf', dialogTitle });
  }
}
