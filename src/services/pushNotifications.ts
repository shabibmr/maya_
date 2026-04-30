import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// ============================================================
// Maya Notification Service
// ============================================================

const NOTIF_PERMISSION_KEY = 'maya-notif-permission';
const NOTIF_TIME_KEY = 'maya-notif-time';
const NOTIF_ENABLED_KEY = 'maya-notif-enabled';

// Set notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Messages that rotate — feel human, not robotic
const NOTIF_MESSAGES = [
  { title: 'What\'s on your mind?', body: 'Speak to Maya — she\'ll handle it.' },
  { title: 'Carrying anything?', body: 'Tell Maya. She\'s listening.' },
  { title: 'Something to offload?', body: 'Open Maya and speak freely.' },
  { title: 'Clear your head.', body: 'Maya is ready when you are.' },
  { title: 'What do you need done?', body: 'Tap to speak to Maya.' },
  { title: 'One tap to clarity.', body: 'Tell Maya what\'s on your plate.' },
];

function getRandomMessage() {
  return NOTIF_MESSAGES[Math.floor(Math.random() * NOTIF_MESSAGES.length)];
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') {
      await AsyncStorage.setItem(NOTIF_PERMISSION_KEY, 'granted');
      return true;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    await AsyncStorage.setItem(NOTIF_PERMISSION_KEY, status);
    return status === 'granted';
  } catch (e) {
    console.error('[Maya Notif] Permission error:', e);
    return false;
  }
}

export async function scheduleDaily(hour: number, minute: number): Promise<void> {
  try {
    // Cancel all existing scheduled notifications from Maya
    await Notifications.cancelAllScheduledNotificationsAsync();

    const granted = await requestNotificationPermission();
    if (!granted) return;

    const msg = getRandomMessage();

    await Notifications.scheduleNotificationAsync({
      content: {
        title: msg.title,
        body: msg.body,
        sound: false,
        data: { screen: 'speak' },
      },
      trigger: {
        hour,
        minute,
        repeats: true,
      },
    });

    await AsyncStorage.setItem(NOTIF_ENABLED_KEY, 'true');
    await AsyncStorage.setItem(NOTIF_TIME_KEY, JSON.stringify({ hour, minute }));
    console.log(`[Maya] Daily notification scheduled at ${hour}:${String(minute).padStart(2,'0')}`);
  } catch (e) {
    console.error('[Maya Notif] Schedule error:', e);
  }
}

export async function cancelNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.setItem(NOTIF_ENABLED_KEY, 'false');
}

export async function getNotifSettings(): Promise<{
  enabled: boolean;
  hour: number;
  minute: number;
}> {
  const enabled = await AsyncStorage.getItem(NOTIF_ENABLED_KEY);
  const timeStr = await AsyncStorage.getItem(NOTIF_TIME_KEY);
  const time = timeStr ? JSON.parse(timeStr) : { hour: 9, minute: 0 };
  return {
    enabled: enabled === 'true',
    hour: time.hour,
    minute: time.minute,
  };
}

export function formatTime(hour: number, minute: number): string {
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h = hour % 12 || 12;
  const m = String(minute).padStart(2, '0');
  return `${h}:${m} ${ampm}`;
}
