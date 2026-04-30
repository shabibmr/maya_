import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Alert } from 'react-native';

// ============================================================
// Maya Notifications
// ============================================================
// Handles morning briefing (7am) and evening review (9pm)
// push notifications.
//
// Note: Expo Go supports local notifications via expo-notifications.
// For V1 we use a simpler approach: in-app reminders that check
// on app open whether a briefing is due.
//
// V2: Add expo-notifications for real push notifications.
// ============================================================

const LAST_MORNING_KEY = 'maya-last-morning-briefing';
const LAST_EVENING_KEY = 'maya-last-evening-briefing';
const NOTIFICATIONS_ENABLED_KEY = 'maya-notifications-enabled';

export async function isNotificationsEnabled(): Promise<boolean> {
  const val = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
  return val === 'true';
}

export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(NOTIFICATIONS_ENABLED_KEY, enabled ? 'true' : 'false');
}

export async function checkAndShowBriefing(
  pendingCount: number,
  topItems: { category: string; summary: string }[]
): Promise<'morning' | 'evening' | null> {
  const enabled = await isNotificationsEnabled();
  if (!enabled) return null;

  const now = new Date();
  const hour = now.getHours();
  const todayStr = now.toDateString();

  // Morning briefing: 6am - 11am
  if (hour >= 6 && hour < 11) {
    const lastMorning = await AsyncStorage.getItem(LAST_MORNING_KEY);
    if (lastMorning !== todayStr) {
      await AsyncStorage.setItem(LAST_MORNING_KEY, todayStr);

      if (pendingCount > 0) {
        const itemList = topItems
          .slice(0, 3)
          .map((i) => `• ${i.summary}`)
          .join('\n');

        Alert.alert(
          '☀️ Good morning',
          `Maya is holding ${pendingCount} thing${pendingCount > 1 ? 's' : ''} for you today.\n\n${itemList}`,
          [{ text: 'Let\'s go', style: 'default' }]
        );
        return 'morning';
      }
    }
  }

  // Evening review: 8pm - 11pm
  if (hour >= 20 && hour < 23) {
    const lastEvening = await AsyncStorage.getItem(LAST_EVENING_KEY);
    if (lastEvening !== todayStr) {
      await AsyncStorage.setItem(LAST_EVENING_KEY, todayStr);

      if (pendingCount > 0) {
        Alert.alert(
          '🌙 Evening review',
          `You still have ${pendingCount} thing${pendingCount > 1 ? 's' : ''} Maya is holding.\n\nWant to review them before bed?`,
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Review', style: 'default' },
          ]
        );
        return 'evening';
      }
    }
  }

  return null;
}

// ============================================================
// Generate briefing text (used for both notifications and UI)
// ============================================================
export function generateMorningBriefing(
  pendingCount: number,
  categories: Record<string, number>
): string {
  if (pendingCount === 0) {
    return 'Your slate is clean. Maya is ready whenever you are.';
  }

  const parts: string[] = [];
  if (categories.calendar > 0) parts.push(`${categories.calendar} calendar item${categories.calendar > 1 ? 's' : ''}`);
  if (categories.email > 0) parts.push(`${categories.email} email${categories.email > 1 ? 's' : ''} to draft`);
  if (categories.research > 0) parts.push(`${categories.research} research brief${categories.research > 1 ? 's' : ''}`);
  if (categories.shopping > 0) parts.push(`${categories.shopping} shopping item${categories.shopping > 1 ? 's' : ''}`);
  if (categories.reminder > 0) parts.push(`${categories.reminder} reminder${categories.reminder > 1 ? 's' : ''}`);

  return `You have ${parts.join(', ')}. Maya is ready to help.`;
}
