import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { FlagKind, PerAppRow } from '@/hooks/usePerAppUsage';
import { formatBytes } from '@/utils/formatBytes';

function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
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
export function buildUsageReportCsv(rows: PerAppRow[], t: (key: string) => string): string {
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
      formatBytes(row.mobileTotalBytes),
      formatBytes(row.wifiTotalBytes),
      formatBytes(row.mobileForegroundBytes),
      formatBytes(row.mobileBackgroundBytes),
      formatBytes(row.wifiForegroundBytes),
      formatBytes(row.wifiBackgroundBytes),
      flagLabel(row.flag, t),
    ]
      .map(csvEscape)
      .join(','),
  );
  return [header.join(','), ...lines].join('\n');
}

// A fresh timestamped filename every export, rather than checking/deleting
// a fixed-name file first — sidesteps needing to verify `File`'s own
// exists/delete API shape, and leaves a harmless trail of cache files the
// OS already clears on its own schedule (expo-file-system's `Paths.cache`
// is explicitly non-durable storage).
export async function shareUsageReportCsv(csv: string, dialogTitle: string): Promise<void> {
  const file = new File(Paths.cache, `byteur-usage-report-${Date.now()}.csv`);
  file.create();
  await file.write(csv);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle });
  }
}
