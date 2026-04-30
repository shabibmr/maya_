import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { HomeScreen } from './src/screens/HomeScreen';
import { SpeakScreen } from './src/screens/SpeakScreen';
import { StreamScreen } from './src/screens/StreamScreen';
import { CategoryDetailScreen } from './src/screens/CategoryDetailScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { theme, CategoryType } from './src/theme';
import { useMayaStore } from './src/store/useMayaStore';

const Tab = createBottomTabNavigator();

// Wrapper that forces SpeakScreen to fully remount after each recording
// This is the fix for expo-av's broken Android audio session reuse
function SpeakScreenWrapper() {
  const [mountKey, setMountKey] = useState(0);
  const remount = () => setMountKey(k => k + 1);
  return <SpeakScreen key={mountKey} onRecordingComplete={remount} />;
}

const MayaTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: theme.colors.gold,
    background: theme.colors.bg,
    card: theme.colors.bg,
    text: theme.colors.textLight,
    border: theme.colors.border,
    notification: theme.colors.gold,
  },
};

// Overlay navigation state
type OverlayScreen =
  | { type: 'none' }
  | { type: 'category'; category: CategoryType }
  | { type: 'settings' };

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  if (label === 'MAYA') {
    return (
      <View style={styles.mayaTab}>
        <View style={styles.mayaDot} />
        <Text style={styles.mayaLabel}>{label}</Text>
      </View>
    );
  }
  return (
    <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>
      {label}
    </Text>
  );
}

export default function App() {
  const loadItems = useMayaStore((s) => s.loadItems);
  const [overlay, setOverlay] = useState<OverlayScreen>({ type: 'none' });
  const [isLoading, setIsLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    try {
      const { LogBox: LB } = require('react-native');
      LB.ignoreLogs(['Cannot connect to Metro']);
    } catch (e) {}
    checkOnboarding();
    loadItems();
  }, []);

  const checkOnboarding = async () => {
    const onboarded = await AsyncStorage.getItem('maya-onboarded');
    if (!onboarded) {
      // First time — show splash quote then onboarding
      setShowSplash(true);
      setShowOnboarding(true);
    }
    setIsLoading(false);
  };

  const handleSplashFinish = () => {
    setShowSplash(false);
    // onboarding shows automatically since showOnboarding is already true
  };

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  // Wrap everything in a dark background to prevent white flash
  const DarkWrapper = ({ children }: { children: React.ReactNode }) => (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
        <StatusBar style="light" />
        {children}
      </View>
    </SafeAreaProvider>
  );

  // Show splash quote only on first launch
  if (showSplash) {
    return (
      <DarkWrapper>
        <SplashScreen onFinish={handleSplashFinish} />
      </DarkWrapper>
    );
  }

  // Show dark screen while checking onboarding status
  if (isLoading) {
    return (
      <DarkWrapper>
        <View style={{ flex: 1 }} />
      </DarkWrapper>
    );
  }

  // Show onboarding for first-time users
  if (showOnboarding) {
    return (
      <DarkWrapper>
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      </DarkWrapper>
    );
  }

  const openCategory = (category: CategoryType) => {
    setOverlay({ type: 'category', category });
  };

  const openSettings = () => {
    setOverlay({ type: 'settings' });
  };

  const goBack = () => {
    setOverlay({ type: 'none' });
  };

  // Render overlay screens on top of tabs
  if (overlay.type === 'category') {
    return (
      <DarkWrapper>
        <CategoryDetailScreen category={overlay.category} onBack={goBack} />
      </DarkWrapper>
    );
  }

  if (overlay.type === 'settings') {
    return (
      <DarkWrapper>
        <SettingsScreen onBack={goBack} />
      </DarkWrapper>
    );
  }

  return (
    <DarkWrapper>
      <NavigationContainer theme={MayaTheme}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: styles.tabBar,
            tabBarShowLabel: false,
          }}
        >
          <Tab.Screen
            name="Home"
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon label="HOME" focused={focused} />
              ),
            }}
          >
            {() => (
              <HomeScreen
                onCategoryPress={openCategory}
                onSettingsPress={openSettings}
              />
            )}
          </Tab.Screen>
          <Tab.Screen
            name="Speak"
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon label="MAYA" focused={focused} />
              ),
            }}
          >
            {() => <SpeakScreenWrapper />}
          </Tab.Screen>
          <Tab.Screen
            name="Stream"
            component={StreamScreen}
            options={{
              tabBarIcon: ({ focused }) => (
                <TabIcon label="STREAM" focused={focused} />
              ),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </DarkWrapper>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: theme.colors.bg,
    borderTopColor: theme.colors.border,
    borderTopWidth: 0.5,
    height: 72,
    paddingTop: 12,
    paddingBottom: 16,
    elevation: 0,
  },
  tabLabel: {
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: '500',
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  tabLabelActive: {
    color: theme.colors.textLight,
  },
  mayaTab: {
    alignItems: 'center',
    gap: 4,
  },
  mayaDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.gold,
    marginBottom: 2,
  },
  mayaLabel: {
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: '600',
    color: theme.colors.gold,
    textAlign: 'center',
  },
});
