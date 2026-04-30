import { useState, useCallback, useRef } from 'react';
import { Audio } from 'expo-av';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';

interface UseVoiceRecorderReturn {
  isRecording: boolean;
  duration: number;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
  resetRecorder: () => Promise<void>;
}

export function useVoiceRecorder(): UseVoiceRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const recording = useRef<Audio.Recording | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timer.current) { clearInterval(timer.current); timer.current = null; }
  };

  const resetRecorder = useCallback(async () => {
    stopTimer();
    if (recording.current) {
      try { await recording.current.stopAndUnloadAsync(); } catch {}
      recording.current = null;
    }
    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: false });
    } catch {}
    setIsRecording(false);
    setDuration(0);
  }, []);

  const startRecording = useCallback(async () => {
    // Full cleanup before every single start
    stopTimer();
    if (recording.current) {
      try { await recording.current.stopAndUnloadAsync(); } catch {}
      recording.current = null;
    }
    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: false });
    } catch {}
    await new Promise(r => setTimeout(r, 500));

    const { granted } = await Audio.requestPermissionsAsync();
    if (!granted) {
      Alert.alert('Microphone Access', 'Please enable microphone access in Settings.');
      return;
    }

    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      await new Promise(r => setTimeout(r, 300));

      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recording.current = rec;
      setIsRecording(true);
      setDuration(0);
      try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
      timer.current = setInterval(() => setDuration(d => d + 1), 1000);
    } catch (e) {
      console.error('[Maya] start failed:', e);
      recording.current = null;
      try { await Audio.setAudioModeAsync({ allowsRecordingIOS: false }); } catch {}
      Alert.alert('Microphone Error', 'Tap "Mic not responding? Tap to reset" below and try again.');
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    stopTimer();
    setIsRecording(false);
    const rec = recording.current;
    recording.current = null;
    if (!rec) { setDuration(0); return null; }
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      setDuration(0);
      await new Promise(r => setTimeout(r, 500));
      try { await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: false }); } catch {}
      try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
      return uri ?? null;
    } catch (e) {
      console.error('[Maya] stop failed:', e);
      setDuration(0);
      try { await Audio.setAudioModeAsync({ allowsRecordingIOS: false }); } catch {}
      return null;
    }
  }, []);

  return { isRecording, duration, startRecording, stopRecording, resetRecorder };
}
