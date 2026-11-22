import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { LOCALE_KEY } from '@/constants/storageKeys';
import { type Locale, translations } from '@/i18n/translations';

const LIMITS_CHANNEL_ID = 'data-limits';
// Separate from the limits channel on purpose — a digest is routine
// information, not an urgent warning, and Android's own convention is to
// split notification *categories* into their own channels so the user can
// mute/configure one without the other (confirmed via each channel's own
// `importance`: limits use HIGH, the digest uses DEFAULT).
const DIGEST_CHANNEL_ID = 'usage-digest';

// Android only requires one default handler registration per process —
// called from both the foreground check (Home) and the background task,
// safe to call more than once (expo-notifications itself is idempotent
// here, no local guard needed).
export function registerNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

// Android 13+ only shows its permission prompt once a channel exists —
// call this before requestPermissionsAsync, not after.
async function getLocale(): Promise<Locale> {
  const stored = await AsyncStorage.getItem(LOCALE_KEY);
  return stored === 'id' ? 'id' : 'en';
}

export async function ensureNotificationChannels(): Promise<void> {
  const locale = await getLocale();
  await Notifications.setNotificationChannelAsync(LIMITS_CHANNEL_ID, {
    name: translations[locale].limits.channelName,
    // AndroidImportance is a real runtime export (confirmed in expo-notifications'
    // compiled JS, a genuine enum, not type-only) — eslint-plugin-import doesn't trace this
    // package's `export * from` chain correctly, a known false positive, not a real error.
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.HIGH,
  });
  await Notifications.setNotificationChannelAsync(DIGEST_CHANNEL_ID, {
    name: translations[locale].digest.title,
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

// Asked for only when the user actually sets a limit or turns on the digest
// (see Settings), not at app launch — same "ask with context" reasoning
// every other ByteUR/sibling permission prompt follows.
export async function requestNotificationPermission(): Promise<boolean> {
  await ensureNotificationChannels();
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function hasNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

// Silently does nothing if permission was never granted/was denied — a
// limit still shows its own progress in-app regardless (per m8's own edge-
// case note), this is just the extra nudge on top.
async function sendLocalNotification(channelId: string, title: string, body: string): Promise<void> {
  if (!(await hasNotificationPermission())) return;
  await ensureNotificationChannels();
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    // `trigger: null` ("deliver immediately") falls through to Android's
    // auto-created "Miscellaneous" channel, not the channel
    // `ensureNotificationChannels` just created/confirmed — the
    // *channel-aware* immediate trigger (`{ channelId }`, confirmed in
    // expo-notifications' own `Notifications.types.d.ts`, documented there
    // as "a trigger that will cause the notification to be delivered
    // immediately") is the one that actually targets it.
    trigger: { channelId },
  });
}

export async function sendMobileLimitNotification(): Promise<void> {
  const locale = await getLocale();
  const t = translations[locale].limits;
  await sendLocalNotification(LIMITS_CHANNEL_ID, t.mobileExceededTitle, t.mobileExceededBody);
}

export async function sendWifiLimitNotification(): Promise<void> {
  const locale = await getLocale();
  const t = translations[locale].limits;
  await sendLocalNotification(LIMITS_CHANNEL_ID, t.wifiExceededTitle, t.wifiExceededBody);
}

export async function sendAppLimitNotification(appLabel: string): Promise<void> {
  const locale = await getLocale();
  const t = translations[locale].limits;
  await sendLocalNotification(LIMITS_CHANNEL_ID, `${appLabel} — ${t.appExceededTitleSuffix}`, t.appExceededBody);
}

export async function sendDigestNotification(title: string, body: string): Promise<void> {
  await sendLocalNotification(DIGEST_CHANNEL_ID, title, body);
}
