import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, StatusBar, Animated, Dimensions } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

function StoreIcon({ size = 120 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Awning */}
      <Path
        d="M10 35 Q10 20 50 20 Q90 20 90 35 L85 45 Q75 50 65 45 Q55 50 50 45 Q45 50 35 45 Q25 50 15 45 Z"
        fill="#1F4D4A"
      />
      {/* Awning stripes */}
      <Path
        d="M20 25 Q20 22 50 22 Q80 22 80 25 L78 35 Q70 38 62 35 Q54 38 50 35 Q46 38 38 35 Q30 38 22 35 Z"
        fill="#C75050"
      />
      <Path d="M30 27 L32 33" stroke="#F5F5F5" strokeWidth="3" strokeLinecap="round" />
      <Path d="M50 27 L50 33" stroke="#F5F5F5" strokeWidth="3" strokeLinecap="round" />
      <Path d="M70 27 L68 33" stroke="#F5F5F5" strokeWidth="3" strokeLinecap="round" />
      {/* Store body */}
      <Rect x="20" y="45" width="60" height="40" rx="3" fill="#1F4D4A" />
      {/* Window frame */}
      <Rect x="28" y="52" width="44" height="28" rx="2" fill="#E8F4F3" />
      {/* Products */}
      <Rect x="34" y="58" width="8" height="18" rx="4" fill="#1F4D4A" />
      <Rect x="46" y="62" width="8" height="14" rx="4" fill="#E5A33B" />
      <Rect x="58" y="56" width="8" height="20" rx="4" fill="#C75050" />
    </Svg>
  );
}

function LoadingDots() {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 380, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 380, useNativeDriver: true }),
          Animated.delay(760),
        ])
      );
    Animated.parallel([animate(dot1, 0), animate(dot2, 253), animate(dot3, 506)]).start();
  }, []);

  const dotStyle = (anim: Animated.Value) => ({
    opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }),
    transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }],
  });

  return (
    <View style={styles.dotsRow}>
      <Animated.View style={[styles.dot, dotStyle(dot1)]} />
      <Animated.View style={[styles.dot, dotStyle(dot2)]} />
      <Animated.View style={[styles.dot, dotStyle(dot3)]} />
    </View>
  );
}

export default function SplashScreen() {
  const ringScale = useRef(new Animated.Value(0.6)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.2)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(30)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const subtitleTranslateY = useRef(new Animated.Value(16)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const dotsOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Subtle ring breathe loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(ringScale, { toValue: 1.1, duration: 2000, useNativeDriver: true }),
        Animated.timing(ringScale, { toValue: 0.95, duration: 2000, useNativeDriver: true }),
      ])
    ).start();

    // Entrance sequence
    Animated.sequence([
      // Ring fades in
      Animated.timing(ringOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      // Logo bounces in
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 42, friction: 5, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
      // Title slides up
      Animated.parallel([
        Animated.spring(titleTranslateY, { toValue: 0, tension: 55, friction: 9, useNativeDriver: true }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
      ]),
      // Subtitle slides up
      Animated.parallel([
        Animated.spring(subtitleTranslateY, { toValue: 0, tension: 55, friction: 9, useNativeDriver: true }),
        Animated.timing(subtitleOpacity, { toValue: 1, duration: 320, useNativeDriver: true }),
      ]),
      // Dots appear
      Animated.timing(dotsOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Decorative background circle */}
      <Animated.View
        style={[
          styles.bgCircle,
          { opacity: ringOpacity, transform: [{ scale: ringScale }] },
        ]}
      />

      {/* Logo area */}
      <View style={styles.logoArea}>
        <Animated.View
          style={[
            styles.logoWrapper,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <View style={styles.iconBg}>
            <StoreIcon size={110} />
          </View>
        </Animated.View>
      </View>

      {/* Text content */}
      <View style={styles.textBlock}>
        <Animated.Text
          style={[
            styles.title,
            { opacity: titleOpacity, transform: [{ translateY: titleTranslateY }] },
          ]}
        >
          Link Stores
        </Animated.Text>
        <Animated.Text
          style={[
            styles.subtitle,
            { opacity: subtitleOpacity, transform: [{ translateY: subtitleTranslateY }] },
          ]}
        >
          Grow Together.
        </Animated.Text>
      </View>

      {/* Loading dots */}
      <Animated.View style={[styles.bottomArea, { opacity: dotsOpacity }]}>
        <LoadingDots />
      </Animated.View>
    </View>
  );
}

const BG_CIRCLE_SIZE = SCREEN_WIDTH * 1.1;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bgCircle: {
    position: 'absolute',
    width: BG_CIRCLE_SIZE,
    height: BG_CIRCLE_SIZE,
    borderRadius: BG_CIRCLE_SIZE / 2,
    backgroundColor: '#EEF7F6',
    top: SCREEN_HEIGHT * 0.5 - BG_CIRCLE_SIZE * 0.62,
  },
  logoArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  logoWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBg: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#F0FAF9',
    borderWidth: 1.5,
    borderColor: '#C8E8E5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1F4D4A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
  },
  textBlock: {
    alignItems: 'center',
  },
  title: {
    fontSize: 42,
    fontWeight: '800',
    color: '#1F4D4A',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '500',
    color: '#4A7C79',
    letterSpacing: 0.4,
    marginTop: 6,
  },
  bottomArea: {
    position: 'absolute',
    bottom: 56,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1F4D4A',
  },
});
