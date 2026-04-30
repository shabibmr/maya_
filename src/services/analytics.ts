import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================================
// Maya Analytics
// ============================================================
// Logs all user events locally. View logs in Settings.
// V2: Send to PostHog/Mixpanel for real analytics.
// ============================================================

export interface LogEntry {
  ts: string;
  event: string;
  cat?: string;
  detail?: string;
}

const LOG_KEY = 'maya-logs';
const MAX_LOGS = 500;

export async function log(event: string, detail?: string, category?: string): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(LOG_KEY);
    const logs: LogEntry[] = stored ? JSON.parse(stored) : [];

    logs.unshift({
      ts: new Date().toISOString(),
      event,
      ...(category && { cat: category }),
      ...(detail && { detail }),
    });

    // Trim
    if (logs.length > MAX_LOGS) logs.length = MAX_LOGS;
    await AsyncStorage.setItem(LOG_KEY, JSON.stringify(logs));

    // Console for dev
    console.log(`[Maya] ${event}${category ? ` | ${category}` : ''}${detail ? ` | ${detail}` : ''}`);
  } catch (e) {
    console.error('[Maya] Log failed:', e);
  }
}

export async function getLogs(): Promise<LogEntry[]> {
  try {
    const stored = await AsyncStorage.getItem(LOG_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export async function clearLogs(): Promise<void> {
  await AsyncStorage.removeItem(LOG_KEY);
}

// ============================================================
// Convenience methods
// ============================================================
export const MayaLog = {
  appOpened: () => log('app_opened'),
  onboarded: (keys: string) => log('onboarded', keys),

  // Input
  recordStart: () => log('record_start'),
  recordStop: (durationSec: number) => log('record_stop', `${durationSec}s`),
  recordFailed: (error: string) => log('record_failed', error),
  textInput: (charCount: number) => log('text_input', `${charCount} chars`),
  transcribed: (wordCount: number) => log('transcribed', `${wordCount} words`),

  // Processing
  categorized: (category: string, rawText: string) =>
    log('categorized', rawText.substring(0, 80), category),
  multiIntent: (count: number) => log('multi_intent', `${count} items from one input`),

  // Actions
  actionStarted: (category: string) => log('action_started', undefined, category),
  actionCompleted: (category: string, detail?: string) =>
    log('action_completed', detail, category),
  actionFailed: (category: string, error: string) =>
    log('action_failed', error, category),

  // Calendar specific
  calendarCreated: (title: string, date?: string) =>
    log('calendar_created', `${title}${date ? ` on ${date}` : ''}`),
  calendarFallback: (title: string) =>
    log('calendar_fallback', `Deep link used for: ${title}`),

  // User actions
  itemDone: (category: string) => log('item_done', undefined, category),
  itemDismissed: (category: string) => log('item_dismissed', undefined, category),
  categoryOpened: (category: string) => log('category_opened', undefined, category),
  settingsOpened: () => log('settings_opened'),
};
