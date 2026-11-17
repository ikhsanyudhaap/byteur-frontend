import { NativeModule, requireNativeModule } from 'expo';

import type { NetworkUsageTotals } from './NetworkUsageReader.types';

declare class NetworkUsageReaderModule extends NativeModule<{}> {
  hasUsageAccess(): boolean;
  getTodayTotals(): Promise<NetworkUsageTotals>;
}

type NetworkUsageReaderAPI = Pick<
  NetworkUsageReaderModule,
  'hasUsageAccess' | 'getTodayTotals'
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
  };
}

export default native;
