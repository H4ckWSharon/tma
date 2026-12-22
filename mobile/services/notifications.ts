import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { authApi } from './api';

export const NOTICE_CHANNEL_ID = 'tma-notices-v2';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function ensureNotificationChannel(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(NOTICE_CHANNEL_ID, {
        name: 'Tech Meridian Notices',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        enableVibrate: true,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#08BDBD',
        showBadge: true,
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch {
    return false;
  }
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  try {
    const granted = await ensureNotificationChannel();
    if (!granted) return null;

    let token: string | null = null;
    try {
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      if (typeof deviceToken?.data === 'string' && deviceToken.data.length > 0) {
        token = deviceToken.data;
      }
    } catch {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (projectId) {
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      }
    }

    if (token) {
      await authApi.registerPushToken(token).catch(() => {});
    }
    return token;
  } catch {
    return null;
  }
}

export async function scheduleLocalReminder(
  title: string,
  body: string,
  badgeCount?: number
) {
  try {
    const granted = await ensureNotificationChannel();
    if (!granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        badge: badgeCount,
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: Platform.OS === 'android' ? { channelId: NOTICE_CHANNEL_ID } : null,
    });
  } catch {
    // ignore
  }
}
