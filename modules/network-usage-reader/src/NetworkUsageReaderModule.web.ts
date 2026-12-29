import { NativeModule, registerWebModule } from 'expo';

import type { NetworkUsageTotals, PerAppUsage, SensitivePermission } from './NetworkUsageReader.types';

// Web has no equivalent of Android's Usage Access / NetworkStatsManager —
// this app doesn't ship a web target, but a no-op fallback keeps the
// module safe to import unconditionally rather than requiring Platform.OS
// checks at every call site.
class NetworkUsageReaderModule extends NativeModule<{}> {
  hasUsageAccess(): boolean {
    return false;
  }
  async getTodayTotals(): Promise<NetworkUsageTotals> {
    return { mobileRxBytes: 0, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 };
  }
  async getTotalsForRange(): Promise<NetworkUsageTotals> {
    return { mobileRxBytes: 0, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 };
  }
  async getPerAppUsageForRange(): Promise<PerAppUsage[]> {
    return [];
  }
  openAppInfo(): void {}
  async getSensitivePermissions(): Promise<SensitivePermission[]> {
    return [];
  }
  async getAppIcon(): Promise<string | null> {
    return null;
  }
}

export default registerWebModule(NetworkUsageReaderModule, 'NetworkUsageReaderModule');
