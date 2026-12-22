import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/services/supabase';
import { scheduleLocalReminder } from '@/services/notifications';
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

  const refreshUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      Notifications.setBadgeCountAsync(0).catch(() => {});
      return;
    }
    try {
      const lastSeen = await AsyncStorage.getItem(LAST_SEEN_KEY);
      let query = supabase
        .from('announcements')
        .select('id', { count: 'exact', head: true });
      if (lastSeen) {
        query = query.gt('created_at', lastSeen);
      }
      const { count } = await query;
      const next = count ?? 0;
      setUnreadCount(next);
      Notifications.setBadgeCountAsync(next).catch(() => {});
    } catch {
      // ignore
    }
  }, [user]);

  const markAnnouncementsRead = useCallback(async () => {
    await AsyncStorage.setItem(LAST_SEEN_KEY, new Date().toISOString()).catch(() => {});
    setUnreadCount(0);
    Notifications.setBadgeCountAsync(0).catch(() => {});
  }, []);

  useEffect(() => {
    refreshUnreadCount();
    if (!user) return;

    const channel = supabase
      .channel(`announcements-live-${user._id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'announcements' },
        (payload) => {
          const row: any = payload.new;
          if (!row) return;
          // Ignore announcements posted by ourselves
          if (row.created_by === user._id) return;
          // Branch filter check for students
          if (
            user.role === 'Student' &&
            row.branch &&
            row.branch !== 'All' &&
            user.branch !== 'All' &&
            row.branch !== user.branch
          ) {
            return;
          }

          setUnreadCount((prev) => {
            const next = prev + 1;
            Notifications.setBadgeCountAsync(next).catch(() => {});
            return next;
          });

          scheduleLocalReminder(
            row.title || 'New Academy Notice',
            row.body || 'Tap to view the latest announcement.',
            1
          ).catch(() => {});
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel).catch(() => {});
    };
  }, [user, refreshUnreadCount]);

  return (
    <NotificationContext.Provider
      value={{ unreadCount, markAnnouncementsRead, refreshUnreadCount }}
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

    const channel = supabase.channel(`live-sync-${tablesKey}-${Math.random().toString(36).slice(2, 8)}`);
    for (const table of tables) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        trigger
      );
    }
    channel.subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id, tablesKey]);
}
