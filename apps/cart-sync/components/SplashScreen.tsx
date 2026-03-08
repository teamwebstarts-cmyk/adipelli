import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, StatusBar, Animated } from 'react-native';
import Svg, { Path, Rect, Circle, G } from 'react-native-svg';

const AnimatedG = Animated.createAnimatedComponent(G);

function StoreIcon({ size = 100 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Awning - striped canopy */}
      <Path
        d="M10 35 Q10 20 50 20 Q90 20 90 35 L85 45 Q75 50 65 45 Q55 50 50 45 Q45 50 35 45 Q25 50 15 45 Z"
        fill="#1F4D4A"
      />
      {/* Awning stripes */}
      <Path
        d="M20 25 Q20 22 50 22 Q80 22 80 25 L78 35 Q70 38 62 35 Q54 38 50 35 Q46 38 38 35 Q30 38 22 35 Z"
        fill="#C75050"
      />
      <Path
        d="M30 27 L32 33"
        stroke="#F5F5F5"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Path
        d="M50 27 L50 33"
        stroke="#F5F5F5"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Path
        d="M70 27 L68 33"
        stroke="#F5F5F5"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Store body */}
      <Rect x="20" y="45" width="60" height="40" rx="3" fill="#1F4D4A" />

      {/* Store window/door frame */}
      <Rect x="28" y="52" width="44" height="28" rx="2" fill="#E8F4F3" />

      {/* Products inside - colorful bars */}
      <Rect x="34" y="58" width="8" height="18" rx="4" fill="#1F4D4A" />
      <Rect x="46" y="62" width="8" height="14" rx="4" fill="#E5A33B" />
      <Rect x="58" y="56" width="8" height="20" rx="4" fill="#C75050" />
    </Svg>
  );
}

export default function SplashScreen() {
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoRotate = useRef(new Animated.Value(-0.1)).current;
  const textTranslateY = useRef(new Animated.Value(30)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const subtitleScale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 40,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(logoRotate, {
          toValue: 0,
          tension: 50,
          friction: 5,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.spring(textTranslateY, {
          toValue: 0,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(subtitleOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(subtitleScale, {
          toValue: 1,
          tension: 80,
          friction: 6,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  const rotateInterpolate = logoRotate.interpolate({
    inputRange: [-0.1, 0],
    outputRange: ['-10deg', '0deg'],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F9FA" />

      <Animated.View
        style={[
          styles.logoWrapper,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }, { rotate: rotateInterpolate }],
          },
        ]}
      >
        <StoreIcon size={120} />
      </Animated.View>

      <Animated.View
        style={[
          styles.textWrapper,
          { opacity: textOpacity, transform: [{ translateY: textTranslateY }] },
        ]}
      >
        <Text style={styles.title}>Link Stores</Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.subtitleWrapper,
          {
            opacity: subtitleOpacity,
            transform: [{ scale: subtitleScale }],
          },
        ]}
      >
        <Text style={styles.subtitle}>Grow Together.</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoWrapper: {
    marginBottom: 24,
  },
  textWrapper: {
    alignItems: 'center',
  },
  subtitleWrapper: {
    alignItems: 'center',
    marginTop: 8,
  },
  title: {
    fontSize: 42,
    fontWeight: '800',
    color: '#1F4D4A',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#1F4D4A',
    letterSpacing: 0.5,
  },
});
