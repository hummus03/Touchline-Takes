import { isRunningInExpoGo } from 'expo';

// Push alerts through Firebase Cloud Messaging topics: one topic per followed club,
// "club-<slug>", so no device tokens are collected anywhere. The sender lives in
// scripts/post_social.py (--network push) and uses the same topic names.
//
// Expo Go has no Firebase native module, so everything here quietly does nothing there.

type MessagingModule = typeof import('@react-native-firebase/messaging');

// For store screenshots made from the web build only (EXPO_PUBLIC_DEMO_ALERTS=on at build
// time): show alerts as on, the way they look on a phone. Never set for app builds.
const DEMO_ALERTS = process.env.EXPO_PUBLIC_DEMO_ALERTS === 'on';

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
  if (DEMO_ALERTS) return 'on';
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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let registering: Promise<boolean> | null = null;

/**
 * Wait until Apple has issued this phone's push ID and Firebase has its token. Topic
 * sign-ups fail before that, and on a fresh install it arrives a few seconds after launch.
 * Retries for about a minute; shared by concurrent callers.
 */
function ensureRegistered(m: MessagingModule): Promise<boolean> {
  if (registering) return registering;
  registering = (async () => {
    const messaging = m.getMessaging();
    for (let attempt = 0; attempt < 6; attempt += 1) {
      try {
        if (!m.isDeviceRegisteredForRemoteMessages(messaging)) {
          await m.registerDeviceForRemoteMessages(messaging);
        }
        if (await m.getAPNSToken(messaging)) {
          await m.getToken(messaging);
          return true;
        }
      } catch {
        // Not ready yet: wait and try again.
      }
      await sleep(1000 * 2 ** attempt); // 1, 2, 4, 8, 16, 32 seconds
    }
    return false;
  })();
  registering.then((ok) => { if (!ok) registering = null; }); // let a later call try again
  return registering;
}

/**
 * Subscribe or unsubscribe this phone to a club's alerts. Returns true once Firebase has
 * confirmed it; false if it couldn't (it's retried at the next launch or when the app
 * comes back to the front).
 */
export async function setClubAlerts(club: string, on: boolean): Promise<boolean> {
  if (DEMO_ALERTS) return true;
  const m = messagingModule();
  if (!m || !clubSlug(club)) return false;
  if (!(await ensureRegistered(m))) return false;
  const messaging = m.getMessaging();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      if (on) await m.subscribeToTopic(messaging, clubTopic(club));
      else await m.unsubscribeFromTopic(messaging, clubTopic(club));
      return true;
    } catch {
      await sleep(2000 * (attempt + 1));
    }
  }
  return false;
}

/** Make the subscriptions match the followed clubs (idempotent). Returns the clubs confirmed. */
export async function syncClubAlerts(clubs: string[]): Promise<string[]> {
  const results = await Promise.all(clubs.map(async (club) => [club, await setClubAlerts(club, true)] as const));
  return results.filter(([, ok]) => ok).map(([club]) => club);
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
