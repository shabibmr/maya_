import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  KeyboardAvoidingView, Platform, Animated, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { useMayaStore } from '../store/useMayaStore';
import { processInput } from '../services/aiProcessor';
import { processWithClaude } from '../services/claudeProcessor';
import { transcribeAudio } from '../services/speechToText';
import { autoExecuteActions } from '../services/autoActions';
import { MayaLog } from '../services/analytics';

const MAX_DURATION = 45;

export function SpeakScreen({ onRecordingComplete }: { onRecordingComplete?: () => void }) {
  const { isRecording, duration, startRecording, stopRecording, resetRecorder } = useVoiceRecorder();
  const { addItem, setProcessing, isProcessing } = useMayaStore();
  const [showTextInput, setShowTextInput] = useState(false);
  const [textValue, setTextValue] = useState('');
  const [processingMessage, setProcessingMessage] = useState('');
  const [justFinished, setJustFinished] = useState(false);
  const [micFailCount, setMicFailCount] = useState(0);
  const breathAnim = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.85)).current;

  // Auto-stop at 45 seconds
  useEffect(() => {
    if (isRecording && duration >= MAX_DURATION) {
      handleRecordPress();
    }
  }, [duration, isRecording]);

  // Animations when recording starts/stops
  useEffect(() => {
    if (isRecording) {
      // Ring appears
      Animated.parallel([
        Animated.timing(ringOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(ringScale, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]).start();

      // Mic breathes
      const breathe = Animated.loop(
        Animated.sequence([
          Animated.timing(breathAnim, { toValue: 1.05, duration: 1400, useNativeDriver: true }),
          Animated.timing(breathAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
        ])
      );
      breathe.start();
      return () => breathe.stop();
    } else {
      Animated.parallel([
        Animated.timing(ringOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(ringScale, { toValue: 0.85, duration: 300, useNativeDriver: true }),
      ]).start();
      breathAnim.setValue(1);
    }
  }, [isRecording]);

  const addItemsAndAutoAct = (items: any[]) => {
    items.forEach((item) => addItem(item));
    autoExecuteActions(items);
  };

  const handleRecordPress = async () => {
    if (isRecording) {
      MayaLog.recordStop(duration);
      const uri = await stopRecording();
      if (uri) {
        setMicFailCount(0); // reset fail count on success
        setProcessing(true);
        setProcessingMessage('Listening...');
        const transcription = await transcribeAudio(uri);
        if (transcription) {
          MayaLog.transcribed(transcription.split(' ').length);
          setProcessingMessage('Maya is organizing your thoughts...');
          const items = await processWithClaude(transcription);
          if (items.length > 1) MayaLog.multiIntent(items.length);
          items.forEach(item => MayaLog.categorized(item.category, item.rawText));
          addItemsAndAutoAct(items);
          setJustFinished(true);
          setTimeout(() => {
            setJustFinished(false);
            // Remount SpeakScreen so audio session is fresh for next recording
            onRecordingComplete?.();
          }, 2500);
        } else {
          setShowTextInput(true);
        setMicFailCount(c => c + 1);
        }
        setProcessing(false);
        setProcessingMessage('');
      }
    } else {
      MayaLog.recordStart();
      setJustFinished(false);
      await startRecording();
    }
  };

  const handleTextSubmit = async () => {
    if (!textValue.trim()) return;
    MayaLog.textInput(textValue.length);
    setProcessing(true);
    setProcessingMessage('Maya is organizing your thoughts...');
    try {
      const items = await processWithClaude(textValue);
      if (items.length > 1) MayaLog.multiIntent(items.length);
      items.forEach(item => MayaLog.categorized(item.category, item.rawText));
      addItemsAndAutoAct(items);
      setJustFinished(true);
      setTimeout(() => setJustFinished(false), 3000);
    } catch {
      const item = processInput(textValue);
      addItem(item);
    }
    setTextValue('');
    setShowTextInput(false);
    setProcessing(false);
    setProcessingMessage('');
  };

  const secondsLeft = MAX_DURATION - duration;
  const urgency = secondsLeft <= 10;

  // ── Processing ───────────────────────────────────────────
  if (isProcessing) {
    return (
      <SafeAreaView style={s.container} edges={['top']}>
        <View style={s.center}>
          <ActivityIndicator size="small" color={theme.colors.gold} style={{ marginBottom: 24 }} />
          <Text style={s.processingText}>{processingMessage}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Text input ───────────────────────────────────────────
  if (showTextInput) {
    return (
      <SafeAreaView style={s.container} edges={['top']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={s.textWrap}>
            <TouchableOpacity onPress={() => { setShowTextInput(false); setTextValue(''); }} style={s.backRow}>
              <Text style={s.backText}>← Back</Text>
            </TouchableOpacity>
            <Text style={s.textLabel}>Tell Maya</Text>
            <TextInput
              style={s.textInput}
              placeholder="Whatever's on your mind..."
              placeholderTextColor={theme.colors.textMuted + '50'}
              value={textValue}
              onChangeText={setTextValue}
              multiline
              autoFocus
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[s.sendBtn, !textValue.trim() && s.sendBtnDim]}
              onPress={handleTextSubmit}
              disabled={!textValue.trim()}
            >
              <Text style={s.sendBtnText}>Send to Maya</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ── Main ─────────────────────────────────────────────────
  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.center}>

        {/* Status */}
        <Text style={[s.statusText, justFinished && s.statusDone]}>
          {justFinished ? 'Maya has it.' : isRecording ? 'Listening' : 'Speak freely'}
        </Text>

        {/* Timer countdown — visible while recording */}
        {isRecording && (
          <Text style={[s.timerText, urgency && s.timerUrgent]}>
            {secondsLeft}s
          </Text>
        )}

        {/* Mic button with animated ring */}
        <View style={s.btnWrap}>
          {/* Outer ring — appears when recording */}
          <Animated.View
            style={[
              s.ring,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
                borderColor: urgency ? '#e07070' : theme.colors.gold,
              },
            ]}
          />

          {/* Mic button */}
          <Animated.View style={{ transform: [{ scale: breathAnim }] }}>
            <TouchableOpacity
              style={[s.micBtn, isRecording && s.micBtnActive]}
              onPress={handleRecordPress}
              activeOpacity={0.8}
            >
              {isRecording ? (
                <View style={[s.stopSquare, urgency && s.stopSquareUrgent]} />
              ) : (
                <Text style={s.micEmoji}>🎙</Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Progress bar below button */}
        {isRecording && (
          <View style={s.progressTrack}>
            <Animated.View
              style={[
                s.progressFill,
                {
                  width: `${(duration / MAX_DURATION) * 100}%` as any,
                  backgroundColor: urgency ? '#e07070' : theme.colors.gold,
                },
              ]}
            />
          </View>
        )}

        {/* Bottom actions */}
        {!isRecording && !justFinished && (
          <View style={s.bottomActions}>
            <TouchableOpacity onPress={() => setShowTextInput(true)} style={s.typeBtn}>
              <Text style={s.typeBtnText}>type instead</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={async () => {
                setMicFailCount(0);
                await resetRecorder();
              }}
              style={s.resetBtn}
              activeOpacity={0.5}
            >
              <Text style={s.resetBtnText}>
                Mic not responding? Tap to reset
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {justFinished && (
          <Text style={s.finishedSub}>
            Check Home to see what Maya organized
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },

  // Status text
  statusText: {
    fontSize: 22,
    fontWeight: '300',
    color: theme.colors.textMuted,
    fontStyle: 'italic',
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  statusDone: {
    color: theme.colors.gold,
  },

  // Timer
  timerText: {
    fontSize: 12,
    color: theme.colors.textMuted,
    letterSpacing: 2,
    marginBottom: 40,
    fontVariant: ['tabular-nums'] as any,
  },
  timerUrgent: {
    color: '#e07070',
  },

  // Button wrapper
  btnWrap: {
    width: 144,
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },

  // Animated ring
  ring: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderRadius: 68,
    borderWidth: 1,
  },

  // Mic button
  micBtn: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: theme.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  micBtnActive: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.gold + '30',
    shadowOpacity: 0.05,
  },
  micEmoji: {
    fontSize: 32,
  },
  stopSquare: {
    width: 20,
    height: 20,
    borderRadius: 3,
    backgroundColor: theme.colors.gold,
  },
  stopSquareUrgent: {
    backgroundColor: '#e07070',
  },

  // Progress bar
  progressTrack: {
    width: 120,
    height: 1,
    backgroundColor: theme.colors.surface3,
    marginTop: 28,
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 1,
  },

  // Type instead
  typeBtn: {
    marginTop: 48,
  },
  bottomActions: {
    alignItems: 'center',
    marginTop: 48,
    gap: 16,
  },
  resetBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  resetBtnText: {
    fontSize: 12,
    color: theme.colors.gold,
    opacity: 0.7,
    textDecorationLine: 'underline',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  typeBtnText: {
    fontSize: 12,
    color: theme.colors.textMuted,
    opacity: 0.4,
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
  finishedSub: {
    marginTop: 24,
    fontSize: 13,
    color: theme.colors.textMuted,
    fontStyle: 'italic',
    letterSpacing: 0.3,
  },

  // Processing
  processingText: {
    fontSize: 14,
    color: theme.colors.textMuted,
    fontStyle: 'italic',
    letterSpacing: 0.3,
  },

  // Text input
  textWrap: {
    flex: 1,
    padding: 24,
    paddingTop: 16,
  },
  backRow: {
    paddingVertical: 8,
    marginBottom: 16,
  },
  backText: {
    fontSize: 14,
    color: theme.colors.gold,
  },
  textLabel: {
    fontSize: 22,
    fontWeight: '300',
    color: theme.colors.textLight,
    fontStyle: 'italic',
    marginBottom: 20,
    letterSpacing: 0.3,
  },
  textInput: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 20,
    fontSize: 15,
    color: theme.colors.textLight,
    fontWeight: '300',
    lineHeight: 24,
    marginBottom: 16,
  },
  sendBtn: {
    paddingVertical: 16,
    backgroundColor: theme.colors.gold,
    borderRadius: 10,
    alignItems: 'center',
  },
  sendBtnDim: {
    backgroundColor: theme.colors.surface2,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sendBtnText: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.bg,
    letterSpacing: 0.5,
  },
});
