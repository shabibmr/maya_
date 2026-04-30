import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { theme } from '../theme';

interface Props {
  onComplete: () => void;
}

export function OnboardingScreen({ onComplete }: Props) {
  const [step, setStep] = useState(0);
  const [anthropicKey, setAnthropicKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');

  const saveAndContinue = async () => {
    if (anthropicKey.trim()) {
      await AsyncStorage.setItem('maya-anthropic-key', anthropicKey.trim());
    }
    if (openaiKey.trim()) {
      await AsyncStorage.setItem('maya-openai-key', openaiKey.trim());
    }
    await AsyncStorage.setItem('maya-onboarded', 'true');
    onComplete();
  };

  const skipSetup = async () => {
    await AsyncStorage.setItem('maya-onboarded', 'true');
    onComplete();
  };

  if (step === 0) {
    return (
      <SafeAreaView style={s.container}>
        <View style={s.centered}>
          <Image
            source={require('../../assets/icon.png')}
            style={s.logoImage}
            resizeMode="contain"
          />

          <Text style={s.wordmark}>maya</Text>
          <Text style={s.byline}>by Authority AI</Text>

          <View style={s.divider} />

          <Text style={s.headline}>
            You made it in.
          </Text>

          <Text style={s.subtext}>
            The founders who move fastest never carry anything themselves.
            Maya is yours now.
          </Text>

          <TouchableOpacity style={s.ctaRow} onPress={() => setStep(1)}>
            <View style={s.ctaLine} />
            <Text style={s.ctaText}>Connect Maya</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.setupContent}
          showsVerticalScrollIndicator={false}
        >
          <Image
            source={require('../../assets/icon.png')}
            style={s.setupLogo}
            resizeMode="contain"
          />

          <Text style={s.setupTitle}>Connect Maya's intelligence</Text>
          <Text style={s.setupDesc}>
            Maya runs on your own API keys. They stay on your device. Nothing passes through us.
          </Text>

          <View style={s.keyCard}>
            <View style={s.keyHeader}>
              <Text style={s.keyTitle}>Anthropic API Key</Text>
              <Text style={s.keyBadge}>RECOMMENDED</Text>
            </View>
            <Text style={s.keyDesc}>
              Powers intent extraction. Maya understands everything you say and acts on it.
            </Text>
            <TextInput
              style={s.keyInput}
              placeholder="sk-ant-..."
              placeholderTextColor={theme.colors.textMuted + '50'}
              value={anthropicKey}
              onChangeText={setAnthropicKey}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
            <Text style={s.keyLink}>console.anthropic.com</Text>
          </View>

          <View style={s.keyCard}>
            <View style={s.keyHeader}>
              <Text style={s.keyTitle}>OpenAI API Key</Text>
              <Text style={[s.keyBadge, { color: theme.colors.textMuted }]}>OPTIONAL</Text>
            </View>
            <Text style={s.keyDesc}>
              Enables voice. Without it you type. Either works.
            </Text>
            <TextInput
              style={s.keyInput}
              placeholder="sk-..."
              placeholderTextColor={theme.colors.textMuted + '50'}
              value={openaiKey}
              onChangeText={setOpenaiKey}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
            <Text style={s.keyLink}>platform.openai.com/api-keys</Text>
          </View>

          <TouchableOpacity
            style={[s.primaryBtn, !anthropicKey.trim() && s.primaryBtnDim]}
            onPress={saveAndContinue}
          >
            <Text style={s.primaryBtnText}>
              {anthropicKey.trim() ? 'Start using Maya' : 'Continue without keys'}
            </Text>
          </TouchableOpacity>

          {!anthropicKey.trim() && (
            <TouchableOpacity style={s.skipBtn} onPress={skipSetup}>
              <Text style={s.skipText}>Add keys later in Settings</Text>
            </TouchableOpacity>
          )}

          <View style={{ height: 48 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },

  // Step 0 - Welcome
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  logoImage: {
    width: 96,
    height: 96,
    borderRadius: 18,
    marginBottom: 20,
  },
  wordmark: {
    fontStyle: 'italic',
    fontSize: 28,
    fontWeight: '300',
    color: theme.colors.textLight,
    letterSpacing: 8,
    marginBottom: 4,
  },
  byline: {
    fontSize: 10,
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
    marginBottom: 40,
  },
  divider: {
    width: 40,
    height: 1,
    backgroundColor: theme.colors.gold,
    opacity: 0.4,
    marginBottom: 40,
  },
  headline: {
    fontSize: 30,
    fontWeight: '300',
    color: theme.colors.textLight,
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  subtext: {
    fontSize: 14,
    fontWeight: '300',
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 56,
    maxWidth: 280,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  ctaLine: {
    width: 40,
    height: 1,
    backgroundColor: theme.colors.gold,
  },
  ctaText: {
    fontSize: 11,
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: theme.colors.gold,
    fontWeight: '400',
  },

  // Step 1 - Keys
  setupContent: {
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  setupLogo: {
    width: 48,
    height: 48,
    borderRadius: 10,
    marginBottom: 20,
  },
  setupTitle: {
    fontSize: 24,
    fontWeight: '300',
    color: theme.colors.textLight,
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  setupDesc: {
    fontSize: 13,
    color: theme.colors.textMuted,
    lineHeight: 20,
    marginBottom: 32,
    fontWeight: '300',
  },
  keyCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surface3,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  keyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  keyTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: theme.colors.textLight,
  },
  keyBadge: {
    fontSize: 9,
    letterSpacing: 1.5,
    color: theme.colors.gold,
    fontWeight: '500',
  },
  keyDesc: {
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 18,
    marginBottom: 14,
    fontWeight: '300',
  },
  keyInput: {
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    padding: 14,
    fontSize: 14,
    color: theme.colors.textLight,
    marginBottom: 8,
  },
  keyLink: {
    fontSize: 11,
    color: theme.colors.gold,
    letterSpacing: 0.5,
  },
  primaryBtn: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: theme.colors.gold,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnDim: {
    backgroundColor: theme.colors.surface2,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.bg,
    letterSpacing: 0.5,
  },
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  skipText: {
    fontSize: 12,
    color: theme.colors.textMuted,
    textDecorationLine: 'underline',
  },
});
