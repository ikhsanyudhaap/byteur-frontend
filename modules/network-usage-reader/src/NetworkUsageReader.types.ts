export type NetworkUsageTotals = {
  mobileRxBytes: number;
  mobileTxBytes: number;
  wifiRxBytes: number;
  wifiTxBytes: number;
};

export type PerAppUsage = {
  packageName: string;
  appLabel: string;
  mobileForegroundBytes: number;
  mobileBackgroundBytes: number;
  wifiForegroundBytes: number;
  wifiBackgroundBytes: number;
};
