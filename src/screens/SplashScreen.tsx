import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { theme } from '../theme';

const { width } = Dimensions.get('window');

interface Props {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: Props) {
  const line1Opacity = useRef(new Animated.Value(0)).current;
  const line2Opacity = useRef(new Animated.Value(0)).current;
  const line3Opacity = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      // Silence
      Animated.delay(600),

      // Line 1 fades in slowly
      Animated.timing(line1Opacity, {
        toValue: 1,
        duration: 1400,
        useNativeDriver: true,
      }),

      // Pause
      Animated.delay(400),

      // Line 2
      Animated.timing(line2Opacity, {
        toValue: 1,
        duration: 1400,
        useNativeDriver: true,
      }),

      // Pause
      Animated.delay(400),

      // Line 3 in gold
      Animated.timing(line3Opacity, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),

      // Hold — let it sit
      Animated.delay(1800),

      // Fade out the entire screen
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 900,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onFinish();
    });
  }, []);

  return (
    <Animated.View style={[s.container, { opacity: screenOpacity }]}>
      <View style={s.quoteWrap}>
        <Animated.Text style={[s.line, { opacity: line1Opacity }]}>
          The people changing the world
        </Animated.Text>
        <Animated.Text style={[s.line, { opacity: line2Opacity }]}>
          are the ones who stopped
        </Animated.Text>
        <Animated.Text style={[s.lineGold, { opacity: line3Opacity }]}>
          carrying it alone.
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  quoteWrap: {
    alignItems: 'center',
  },
  line: {
    fontSize: 22,
    fontWeight: '300',
    color: theme.colors.textLight,
    textAlign: 'center',
    letterSpacing: 0.3,
    lineHeight: 34,
    opacity: 0,
  },
  lineGold: {
    fontSize: 22,
    fontWeight: '300',
    color: theme.colors.gold,
    textAlign: 'center',
    letterSpacing: 0.3,
    lineHeight: 34,
    fontStyle: 'italic',
    opacity: 0,
  },
});
