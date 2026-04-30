import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput,
  TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { theme } from '../theme';
import {
  scheduleDaily, cancelNotifications, getNotifSettings, formatTime,
} from '../services/pushNotifications';

interface Props {
  onBack: () => void;
}

const KEYS = {
  openai: 'maya-openai-key',
  anthropic: 'maya-anthropic-key',
};

// Common reminder times
const PRESET_TIMES = [
  { label: '8:00 AM', hour: 8, minute: 0 },
  { label: '9:00 AM', hour: 9, minute: 0 },
  { label: '12:00 PM', hour: 12, minute: 0 },
  { label: '6:00 PM', hour: 18, minute: 0 },
  { label: '9:00 PM', hour: 21, minute: 0 },
  { label: '10:00 PM', hour: 22, minute: 0 },
];

export function SettingsScreen({ onBack }: Props) {
  const [openaiKey, setOpenaiKey] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [notifHour, setNotifHour] = useState(9);
  const [notifMinute, setNotifMinute] = useState(0);
  const [showLogs, setShowLogs] = useState(false);
  const [logEntries, setLogEntries] = useState<any[]>([]);

  useEffect(() => {
    loadKeys();
    loadNotifSettings();
  }, []);

  const loadNotifSettings = async () => {
    const settings = await getNotifSettings();
    setNotifEnabled(settings.enabled);
    setNotifHour(settings.hour);
    setNotifMinute(settings.minute);
  };

  const loadKeys = async () => {
    const oai = await AsyncStorage.getItem(KEYS.openai);
    const ant = await AsyncStorage.getItem(KEYS.anthropic);
    if (oai) setOpenaiKey(oai);
    if (ant) setAnthropicKey(ant);
  };

  const saveKeys = async () => {
    await AsyncStorage.setItem(KEYS.openai, openaiKey.trim());
    await AsyncStorage.setItem(KEYS.anthropic, anthropicKey.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const clearKeys = () => {
    Alert.alert(
      'Clear API Keys',
      'Are you sure? Voice and smart categorization will stop working.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem(KEYS.openai);
            await AsyncStorage.removeItem(KEYS.anthropic);
            setOpenaiKey('');
            setAnthropicKey('');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 60 }}>
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>AI Configuration</Text>
          <Text style={styles.sectionDescription}>
            Add your API keys to unlock Maya's full intelligence. Without keys, Maya uses basic keyword matching and text input only.
          </Text>
        </View>

        <View style={styles.keyCard}>
          <View style={styles.keyHeader}>
            <Text style={styles.keyTitle}>OpenAI API Key</Text>
            <Text style={styles.keyPurpose}>Voice → Text (Whisper)</Text>
          </View>
          <Text style={styles.keyDescription}>
            Enables voice input. Maya will transcribe your speech automatically. Without this key, you'll type instead.
          </Text>
          <TextInput
            style={styles.keyInput}
            placeholder="sk-..."
            placeholderTextColor={theme.colors.textMuted + '60'}
            value={openaiKey}
            onChangeText={setOpenaiKey}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
          <Text style={styles.keyCost}>Cost: ~$0.006 per minute of audio</Text>
          <Text style={styles.keyLink}>Get key → platform.openai.com/api-keys</Text>
        </View>

        <View style={styles.keyCard}>
          <View style={styles.keyHeader}>
            <Text style={styles.keyTitle}>Anthropic API Key</Text>
            <Text style={styles.keyPurpose}>Smart Categorization (Claude)</Text>
          </View>
          <Text style={styles.keyDescription}>
            Enables intelligent intent extraction. Maya will understand multiple intentions from a single thought and categorize them accurately.
          </Text>
          <TextInput
            style={styles.keyInput}
            placeholder="sk-ant-..."
            placeholderTextColor={theme.colors.textMuted + '60'}
            value={anthropicKey}
            onChangeText={setAnthropicKey}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
          <Text style={styles.keyCost}>Cost: ~$0.003 per thought processed</Text>
          <Text style={styles.keyLink}>Get key → console.anthropic.com</Text>
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.saveButton, saved && styles.saveButtonSaved]}
            onPress={saveKeys}
          >
            <Text style={styles.saveButtonText}>
              {saved ? '✓ Saved' : 'Save Keys'}
            </Text>
          </TouchableOpacity>

          {(openaiKey || anthropicKey) ? (
            <TouchableOpacity style={styles.clearButton} onPress={clearKeys}>
              <Text style={styles.clearButtonText}>Clear All</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Daily Reminder</Text>
          <Text style={styles.sectionDescription}>
            Maya will nudge you once a day so speaking to her becomes a habit.
          </Text>
        </View>

        {/* Enable/disable toggle */}
        <TouchableOpacity
          style={styles.keyCard}
          onPress={async () => {
            if (notifEnabled) {
              await cancelNotifications();
              setNotifEnabled(false);
            } else {
              await scheduleDaily(notifHour, notifMinute);
              setNotifEnabled(true);
              Alert.alert(
                'Reminder set',
                `Maya will remind you daily at ${formatTime(notifHour, notifMinute)}.`,
                [{ text: 'Done' }]
              );
            }
          }}
        >
          <View style={styles.keyHeader}>
            <Text style={styles.keyTitle}>Daily Reminder</Text>
            <Text style={[styles.keyPurpose, { color: notifEnabled ? '#5ec4a0' : theme.colors.textMuted }]}>
              {notifEnabled ? `ON · ${formatTime(notifHour, notifMinute)}` : 'OFF'}
            </Text>
          </View>
          <Text style={styles.keyDescription}>
            {notifEnabled
              ? 'Tap to disable'
              : 'Tap to enable — Maya will check in with you once a day'}
          </Text>
        </TouchableOpacity>

        {/* Time picker */}
        {notifEnabled && (
          <View style={[styles.keyCard, { marginTop: 8 }]}>
            <Text style={styles.sectionLabel}>Reminder time</Text>
            <View style={styles.timeGrid}>
              {PRESET_TIMES.map((t) => {
                const isSelected = t.hour === notifHour && t.minute === notifMinute;
                return (
                  <TouchableOpacity
                    key={t.label}
                    style={[styles.timeChip, isSelected && styles.timeChipSelected]}
                    onPress={async () => {
                      setNotifHour(t.hour);
                      setNotifMinute(t.minute);
                      await scheduleDaily(t.hour, t.minute);
                    }}
                  >
                    <Text style={[styles.timeChipText, isSelected && styles.timeChipTextSelected]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Home screen tip */}
        <View style={[styles.privacyNote, { marginTop: 24 }]}>
          <Text style={styles.privacyTitle}>Add Maya to your home screen</Text>
          <Text style={styles.privacyText}>
            The fastest way to build the habit: move the Maya app to your dock (the bottom row of your home screen). One tap away at all times — no searching.{'\n\n'}
            Android: Long press Maya → Add to Home Screen{'\n'}
            iPhone: Long press Maya → Add to Dock
          </Text>
        </View>

        <View style={styles.privacyNote}>
          <Text style={styles.privacyTitle}>Privacy</Text>
          <Text style={styles.privacyText}>
            Your API keys are stored only on this device. Maya never sends your keys to any server other than OpenAI and Anthropic directly. Your thoughts are processed and stored locally.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Activity Log</Text>
          <Text style={styles.sectionDescription}>
            See what Maya has been doing. Useful for debugging.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.keyCard}
          onPress={async () => {
            const { getLogs } = require('../services/analytics');
            const logs = await getLogs();
            setLogEntries(logs.slice(0, 50));
            setShowLogs(!showLogs);
          }}
        >
          <Text style={styles.keyTitle}>{showLogs ? 'Hide Logs' : 'Show Activity Log'}</Text>
          <Text style={styles.keyDescription}>Last 50 events</Text>
        </TouchableOpacity>

        {showLogs && logEntries.map((entry: any, i: number) => (
          <View key={i} style={[styles.keyCard, { marginTop: 4, padding: 12 }]}>
            <Text style={{ fontSize: 10, color: theme.colors.textMuted, fontFamily: 'monospace' }}>
              {new Date(entry.ts).toLocaleTimeString()} | {entry.event}
              {entry.cat ? ` | ${entry.cat}` : ''}
              {entry.detail ? `\n${entry.detail}` : ''}
            </Text>
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// Helper to get stored keys from anywhere in the app
export async function getStoredKeys() {
  const openai = await AsyncStorage.getItem(KEYS.openai);
  const anthropic = await AsyncStorage.getItem(KEYS.anthropic);
  return {
    openaiKey: openai || '',
    anthropicKey: anthropic || '',
  };
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: { paddingVertical: 8, marginBottom: 4 },
  backText: { fontSize: 14, color: theme.colors.gold },
  title: { fontSize: 24, fontWeight: '300', color: theme.colors.textLight },
  scroll: { flex: 1 },
  section: { padding: 24, paddingBottom: 8 },
  sectionLabel: {
    fontSize: 10, letterSpacing: 2, textTransform: 'uppercase',
    color: theme.colors.gold, marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 13, color: theme.colors.textMuted, lineHeight: 20,
  },
  keyCard: {
    marginHorizontal: 20, marginTop: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.surface3,
    borderRadius: 14, padding: 18,
  },
  keyHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
  },
  keyTitle: { fontSize: 15, fontWeight: '500', color: theme.colors.textLight },
  keyPurpose: {
    fontSize: 10, letterSpacing: 1, textTransform: 'uppercase',
    color: theme.colors.gold, fontWeight: '500',
  },
  keyDescription: {
    fontSize: 12, color: theme.colors.textMuted, lineHeight: 18, marginBottom: 12,
  },
  timeGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    marginTop: 8,
  },
  timeChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  timeChipSelected: {
    borderColor: theme.colors.gold,
    backgroundColor: theme.colors.goldSoft,
  },
  timeChipText: {
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  timeChipTextSelected: {
    color: theme.colors.gold,
    fontWeight: '500' as const,
  },
  keyInput: {
    backgroundColor: theme.colors.bg,
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: 10, padding: 14,
    fontSize: 14, color: theme.colors.textLight,
    fontFamily: 'monospace',
  },
  keyCost: {
    fontSize: 11, color: theme.colors.textMuted, marginTop: 8,
  },
  keyLink: {
    fontSize: 11, color: theme.colors.gold, marginTop: 4,
  },
  buttonRow: {
    flexDirection: 'row', gap: 12,
    marginHorizontal: 20, marginTop: 24,
  },
  saveButton: {
    flex: 1, paddingVertical: 14,
    backgroundColor: theme.colors.gold,
    borderRadius: 12, alignItems: 'center',
  },
  saveButtonSaved: { backgroundColor: '#5ec4a0' },
  saveButtonText: { fontSize: 14, fontWeight: '600', color: '#1a181e' },
  clearButton: {
    paddingVertical: 14, paddingHorizontal: 24,
    borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border,
  },
  clearButtonText: { fontSize: 14, color: theme.colors.textMuted },
  privacyNote: {
    margin: 20, marginTop: 32, padding: 18,
    backgroundColor: theme.colors.surface,
    borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border,
  },
  privacyTitle: {
    fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase',
    color: theme.colors.textMuted, marginBottom: 8,
  },
  privacyText: {
    fontSize: 12, color: theme.colors.textMuted, lineHeight: 18,
  },
});
