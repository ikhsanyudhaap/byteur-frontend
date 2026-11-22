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

// Keys match NetworkUsageReaderModule.kt's SENSITIVE_PERMISSIONS map —
// only permissions the user actually granted, not merely declared.
export type SensitivePermission = 'location' | 'camera' | 'microphone' | 'contacts' | 'sms' | 'call_log';
