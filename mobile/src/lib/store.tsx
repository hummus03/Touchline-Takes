import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { fetchArticles, fetchClubs, type ArticleSummary, type Club } from './api';
import { alertStatus, requestAlerts, setClubAlerts, syncClubAlerts, type AlertStatus } from './push';

// Followed clubs and "last seen" live only on this phone: no accounts, nothing sent to us.
const FOLLOWS_KEY = 'follows:v1';
const SEEN_KEY = 'my-clubs-seen-at:v1';

type Store = {
  articles: ArticleSummary[];
  clubs: Club[];
  loading: boolean;
  offline: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  follows: string[]; // club names, as they appear in article.teams
  isFollowing: (club: string) => boolean;
  toggleFollow: (club: string) => void;
  myArticles: ArticleSummary[];
  newForMe: number;
  seenAt: string;
  markSeen: () => void;
  alerts: AlertStatus; // push alerts for followed clubs: on, off, unknown (not asked yet), unsupported
  enableAlerts: () => Promise<void>;
  alertClubs: string[]; // followed clubs whose alerts Firebase has confirmed on this phone
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [follows, setFollows] = useState<string[]>([]);
  const [seenAt, setSeenAt] = useState('');
  const [alerts, setAlerts] = useState<AlertStatus>('unsupported');
  const [alertClubs, setAlertClubs] = useState<string[]>([]);
  const followsRef = useRef<string[]>([]);
  followsRef.current = follows;

  // Sign this phone up for every followed club; safe to repeat.
  const resync = useCallback(async () => {
    const confirmed = await syncClubAlerts(followsRef.current);
    setAlertClubs((prev) => [...new Set([...prev, ...confirmed])].filter((c) => followsRef.current.includes(c)));
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [a, c] = await Promise.all([fetchArticles(), fetchClubs()]);
      setArticles(a.articles);
      setClubs(c.clubs);
      setOffline(a.offline || c.offline);
      setError(null);
    } catch {
      setError("Couldn't reach Touchline Takes. Check your connection and pull to refresh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const [saved, seen] = await Promise.all([
        AsyncStorage.getItem(FOLLOWS_KEY),
        AsyncStorage.getItem(SEEN_KEY),
      ]);
      const followed = saved ? (JSON.parse(saved) as string[]) : [];
      followsRef.current = followed;
      setFollows(followed);
      resync(); // re-apply any subscription that failed earlier
      setAlerts(await alertStatus());
      setSeenAt(seen ?? new Date().toISOString());
      if (!seen) AsyncStorage.setItem(SEEN_KEY, new Date().toISOString()).catch(() => undefined);
    })();
    refresh();
  }, [refresh, resync]);

  // Coming back to the app is a good moment to retry anything that didn't go through.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        resync();
        alertStatus().then(setAlerts);
      }
    });
    return () => sub.remove();
  }, [resync]);

  const enableAlerts = useCallback(async () => {
    setAlerts(await requestAlerts());
    resync();
  }, [resync]);

  const toggleFollow = useCallback((club: string) => {
    const following = !follows.includes(club);
    const next = following ? [...follows, club].sort() : follows.filter((c) => c !== club);
    followsRef.current = next;
    setFollows(next);
    AsyncStorage.setItem(FOLLOWS_KEY, JSON.stringify(next)).catch(() => undefined);
    setAlertClubs((prev) => prev.filter((c) => c !== club));
    setClubAlerts(club, following).then((ok) => {
      if (ok && following && followsRef.current.includes(club)) {
        setAlertClubs((prev) => (prev.includes(club) ? prev : [...prev, club]));
      }
    });
    // The first follow is the natural moment to ask for notification permission.
    if (following && alerts === 'unknown') enableAlerts();
  }, [follows, alerts, enableAlerts]);

  const markSeen = useCallback(() => {
    const now = new Date().toISOString();
    setSeenAt(now);
    AsyncStorage.setItem(SEEN_KEY, now).catch(() => undefined);
  }, []);

  const value = useMemo<Store>(() => {
    const followed = new Set(follows);
    const myArticles = articles.filter((a) => a.teams.some((t) => followed.has(t)));
    return {
      articles, clubs, loading, offline, error, refresh, follows,
      isFollowing: (club) => followed.has(club),
      toggleFollow, myArticles,
      newForMe: seenAt ? myArticles.filter((a) => a.published_at > seenAt).length : 0,
      seenAt, markSeen, alerts, enableAlerts, alertClubs,
    };
  }, [articles, clubs, loading, offline, error, refresh, follows, toggleFollow, seenAt, markSeen,
    alerts, enableAlerts, alertClubs]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
