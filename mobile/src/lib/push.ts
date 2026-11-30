import { isRunningInExpoGo } from 'expo';

// Push alerts through Firebase Cloud Messaging topics: one topic per followed club,
// "club-<slug>", so no device tokens are collected anywhere. The sender lives in
// scripts/post_social.py (--network push) and uses the same topic names.
//
// Expo Go has no Firebase native module, so everything here quietly does nothing there.

type MessagingModule = typeof import('@react-native-firebase/messaging');

let cached: MessagingModule | null | undefined;

function messagingModule(): MessagingModule | null {
  if (cached !== undefined) return cached;
  if (isRunningInExpoGo()) return (cached = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-firebase/messaging') as MessagingModule;
    mod.getMessaging(); // throws if the native module isn't in this build
    cached = mod;
  } catch {
    cached = null;
  }
  return cached;
}

/** True in a real build with Firebase; false in Expo Go. */
export function pushSupported(): boolean {
  return messagingModule() !== null;
}

/** Same as the site's slugify (touchline_takes/web/urls.py): "Man City" -> "man-city". */
export function clubSlug(name: string): string {
  return name.normalize('NFKD').replace(/[^\x00-\x7F]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function clubTopic(name: string): string {
  return `club-${clubSlug(name)}`;
}

export type AlertStatus = 'on' | 'off' | 'unknown' | 'unsupported';

/** Whether this phone will show alerts. */
export async function alertStatus(): Promise<AlertStatus> {
  const m = messagingModule();
  if (!m) return 'unsupported';
  try {
    const status = await m.hasPermission(m.getMessaging());
    if (status === m.AuthorizationStatus.AUTHORIZED || status === m.AuthorizationStatus.PROVISIONAL) return 'on';
    return status === m.AuthorizationStatus.NOT_DETERMINED ? 'unknown' : 'off';
  } catch {
    return 'unsupported';
  }
}

/** Ask iOS for permission (shows the system prompt the first time). */
export async function requestAlerts(): Promise<AlertStatus> {
  const m = messagingModule();
  if (!m) return 'unsupported';
  try {
    await m.requestPermission(m.getMessaging());
  } catch {
    // Fall through to report the current state.
  }
  return alertStatus();
}

/** Subscribe or unsubscribe this phone to a club's alerts. Failures are retried on next launch. */
export async function setClubAlerts(club: string, on: boolean): Promise<void> {
  const m = messagingModule();
  if (!m || !clubSlug(club)) return;
  try {
    const messaging = m.getMessaging();
    if (on) await m.subscribeToTopic(messaging, clubTopic(club));
    else await m.unsubscribeFromTopic(messaging, clubTopic(club));
  } catch {
    // Offline or not registered yet: syncClubAlerts() re-applies follows at launch.
  }
}

/** Make the subscriptions match the followed clubs (idempotent). */
export async function syncClubAlerts(clubs: string[]): Promise<void> {
  await Promise.all(clubs.map((club) => setClubAlerts(club, true)));
}

/** Call ``open(slug)`` when the app is opened from an alert. Returns an unsubscribe function. */
export function onAlertOpened(open: (slug: string) => void): () => void {
  const m = messagingModule();
  if (!m) return () => undefined;
  const slugOf = (message: { data?: Record<string, unknown> } | null) => {
    const slug = message?.data?.slug;
    if (typeof slug === 'string' && slug) open(slug);
  };
  try {
    const messaging = m.getMessaging();
    m.getInitialNotification(messaging).then(slugOf).catch(() => undefined);
    return m.onNotificationOpenedApp(messaging, slugOf);
  } catch {
    return () => undefined;
  }
}
