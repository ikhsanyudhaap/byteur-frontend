import type { PerAppRow } from '@/hooks/usePerAppUsage';
import { buildUsageReportCsv, shareUsageReportCsv, shareUsageReportPdf } from '@/lib/exportReport';

// Same rule as the real expo-file-system on Android: creating or moving onto
// an existing file throws unless `overwrite` is passed.
const mockFiles = new Set<string>();

jest.mock('@/global.css', () => ({}));
jest.mock('expo-file-system', () => {
  const claim = (uri: string, options?: { overwrite?: boolean }) => {
    if (mockFiles.has(uri) && !options?.overwrite) throw new Error('Destination already exists');
    mockFiles.add(uri);
  };
  class File {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    create(options?: { overwrite?: boolean }) {
      claim(this.uri, options);
    }
    async write() {}
    async move(to: File, options?: { overwrite?: boolean }) {
      claim(to.uri, options);
    }
  }
  return { File, Paths: { cache: 'cache' } };
});
jest.mock('expo-print', () => ({ printToFileAsync: async () => ({ uri: 'print.pdf' }) }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => true, shareAsync: jest.fn() }));

function csvFor(appLabel: string): string {
  const row = { appLabel, packageName: 'com.example', flag: 'none' } as PerAppRow;
  return buildUsageReportCsv([{ ...row, mobileTotalBytes: 0, wifiTotalBytes: 0, mobileForegroundBytes: 0, mobileBackgroundBytes: 0, wifiForegroundBytes: 0, wifiBackgroundBytes: 0 }], (key) => key, 'en').split('\n')[1];
}

beforeEach(() => mockFiles.clear());

test('the same period can be exported twice', async () => {
  for (let i = 0; i < 2; i++) {
    await shareUsageReportCsv('a,b', 'Share', 'ByteUR_Report_December_2026');
    await shareUsageReportPdf('<html/>', 'Share', 'ByteUR_Report_December_2026');
  }
});

test('an app name cannot run as a spreadsheet formula', () => {
  expect(csvFor('=1+1')).toMatch(/^'=1\+1,/);
  expect(csvFor('@SUM(A1,A2)')).toMatch(/^"'@SUM\(A1,A2\)",/);
});

test('ordinary app names are exported unchanged', () => {
  expect(csvFor('Chrome')).toMatch(/^Chrome,/);
  expect(csvFor('Maps, Go "Beta"')).toMatch(/^"Maps, Go ""Beta""",/);
});
