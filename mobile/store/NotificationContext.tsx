import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/services/supabase';
import {
  ensureNotificationChannel,
  registerForPushNotificationsAsync,
  scheduleLocalReminder,
} from '@/services/notifications';
import { useAuth } from '@/store/AuthContext';

const LAST_SEEN_KEY = 'tma_last_seen_announcement_at';

interface NotificationContextValue {
  unreadCount: number;
  markAnnouncementsRead: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue>({
  unreadCount: 0,
  markAnnouncementsRead: async () => {},
  refreshUnreadCount: async () => {},
});

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const unreadRef = useRef(0);
  const lastNotifiedIdRef = useRef<string | null>(null);

  const applyUnreadCount = useCallback((next: number) => {
    unreadRef.current = next;
    setUnreadCount(next);
    Notifications.setBadgeCountAsync(next).catch(() => {});
  }, []);

  const refreshUnreadCount = useCallback(
    async (notifyIfIncreased = false) => {
      if (!user) {
        applyUnreadCount(0);
        return;
      }
      try {
        const lastSeen = await AsyncStorage.getItem(LAST_SEEN_KEY);
        let query = supabase
          .from('announcements')
          .select('id, title, body, created_by, created_at', { count: 'exact' })
          .order('created_at', { ascending: false })
          .limit(1);

        if (lastSeen) {
          query = query.gt('created_at', lastSeen);
        }

        const { data, count } = await query;
        const next = count ?? 0;
        const prev = unreadRef.current;
        applyUnreadCount(next);

        if (notifyIfIncreased && next > prev && data && data[0]) {
          const latest: any = data[0];
          if (
            latest.created_by !== user._id &&
            lastNotifiedIdRef.current !== latest.id
          ) {
            lastNotifiedIdRef.current = latest.id;
            scheduleLocalReminder(
              latest.title || 'New Academy Notice',
              latest.body || 'Tap to view the latest announcement.',
              next
            ).catch(() => {});
          }
        }
      } catch {
        // ignore
      }
    },
    [user, applyUnreadCount]
  );

  const markAnnouncementsRead = useCallback(async () => {
    await AsyncStorage.setItem(LAST_SEEN_KEY, new Date().toISOString()).catch(() => {});
    applyUnreadCount(0);
    Notifications.dismissAllNotificationsAsync().catch(() => {});
  }, [applyUnreadCount]);

  useEffect(() => {
    ensureNotificationChannel().catch(() => {});
    refreshUnreadCount(false);
    if (!user) return;
    registerForPushNotificationsAsync().catch(() => {});

    const channel = supabase
      .channel(`announcements-live-${user._id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'announcements' },
        (payload) => {
          const row: any = payload.new;
          if (!row) return;
          if (row.created_by === user._id) return;
          if (
            user.role === 'Student' &&
            row.branch &&
            row.branch !== 'All' &&
            user.branch !== 'All' &&
            row.branch !== user.branch
          ) {
            return;
          }

          if (lastNotifiedIdRef.current === row.id) return;
          lastNotifiedIdRef.current = row.id;

          const nextCount = unreadRef.current + 1;
          applyUnreadCount(nextCount);

          scheduleLocalReminder(
            row.title || 'New Academy Notice',
            row.body || 'Tap to view the latest announcement.',
            nextCount
          ).catch(() => {});
        }
      )
      .subscribe();

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshUnreadCount(true);
      }
    });

    const interval = setInterval(() => {
      refreshUnreadCount(true);
    }, 12000);

    return () => {
      clearInterval(interval);
      appStateSub.remove();
      supabase.removeChannel(channel).catch(() => {});
    };
  }, [user, refreshUnreadCount, applyUnreadCount]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        markAnnouncementsRead,
        refreshUnreadCount: () => refreshUnreadCount(false),
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);

/**
 * Automatically refreshes data on screen focus AND whenever Supabase Realtime
 * emits changes on any of the specified tables.
 */
export function useLiveSync(tables: string[], onRefresh: () => void) {
  const { user } = useAuth();
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  const tablesKey = tables.join(',');

  useFocusEffect(
    useCallback(() => {
      refreshRef.current();
    }, [])
  );

  useEffect(() => {
    if (!user || tables.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const trigger = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        refreshRef.current();
      }, 350);
    };

    const channel = supabase.channel(
      `live-sync-${tablesKey}-${Math.random().toString(36).slice(2, 8)}`
    );
    for (const table of tables) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, trigger);
    }
    channel.subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id, tablesKey]);
}
