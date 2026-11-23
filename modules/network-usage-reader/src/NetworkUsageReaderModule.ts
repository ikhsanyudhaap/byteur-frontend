import { NativeModule, requireNativeModule } from 'expo';

import type { NetworkUsageTotals, PerAppUsage, SensitivePermission } from './NetworkUsageReader.types';

declare class NetworkUsageReaderModule extends NativeModule<{}> {
  hasUsageAccess(): boolean;
  getTodayTotals(): Promise<NetworkUsageTotals>;
  getTotalsForRange(startMillis: number, endMillis: number): Promise<NetworkUsageTotals>;
  getPerAppUsageForRange(startMillis: number, endMillis: number): Promise<PerAppUsage[]>;
  openAppInfo(packageName: string): void;
  getSensitivePermissions(packageName: string): Promise<SensitivePermission[]>;
}

type NetworkUsageReaderAPI = Pick<
  NetworkUsageReaderModule,
  | 'hasUsageAccess'
  | 'getTodayTotals'
  | 'getTotalsForRange'
  | 'getPerAppUsageForRange'
  | 'openAppInfo'
  | 'getSensitivePermissions'
>;

// A dev-client/Expo Go binary built before this module was added doesn't
// have it registered, and requireNativeModule() throws synchronously at
// import time — same fallback pattern as payment-notification-listener.
// "Not granted" / zeroed totals is the correct state to report when the
// native reader genuinely isn't available yet, not a crash.
let native: NetworkUsageReaderAPI;
try {
  native = requireNativeModule<NetworkUsageReaderModule>('NetworkUsageReader');
} catch {
  native = {
    hasUsageAccess() {
      return false;
    },
    async getTodayTotals() {
      return { mobileRxBytes: 0, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 };
    },
    async getTotalsForRange() {
      return { mobileRxBytes: 0, mobileTxBytes: 0, wifiRxBytes: 0, wifiTxBytes: 0 };
    },
    async getPerAppUsageForRange() {
      return [];
    },
    openAppInfo() {},
    async getSensitivePermissions() {
      return [];
    },
  };
}

export default native;
