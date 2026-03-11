import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, StatusBar, Animated, Dimensions, Image } from 'react-native';
import * as Font from 'expo-font';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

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
  const [fontsLoaded, setFontsLoaded] = React.useState(false);

  useEffect(() => {
    Font.loadAsync({
      'Nunito-ExtraBold': require('../assets/fonts/Nunito-ExtraBold.ttf'),
      'Nunito-SemiBold': require('../assets/fonts/Nunito-SemiBold.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  useEffect(() => {
    if (!fontsLoaded) return;

    // Subtle ring breathe loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(ringScale, { toValue: 1.1, duration: 2000, useNativeDriver: true }),
        Animated.timing(ringScale, { toValue: 0.95, duration: 2000, useNativeDriver: true }),
      ])
    ).start();

    // Entrance sequence
    Animated.sequence([
      Animated.timing(ringOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 42, friction: 5, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(titleTranslateY, { toValue: 0, tension: 55, friction: 9, useNativeDriver: true }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(subtitleTranslateY, { toValue: 0, tension: 55, friction: 9, useNativeDriver: true }),
        Animated.timing(subtitleOpacity, { toValue: 1, duration: 320, useNativeDriver: true }),
      ]),
      Animated.timing(dotsOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
    ]).start();
  }, [fontsLoaded]);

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
            <Image
              source={require('../assets/link-stores-store-icon.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
        </Animated.View>
      </View>

      {/* Text content */}
      <View style={styles.textBlock}>
        <Animated.Text
          style={[
            styles.title,
            { opacity: titleOpacity, transform: [{ translateY: titleTranslateY }] },
            fontsLoaded ? { fontFamily: 'Nunito-ExtraBold' } : {},
          ]}
        >
          Link Stores
        </Animated.Text>
        <Animated.Text
          style={[
            styles.subtitle,
            { opacity: subtitleOpacity, transform: [{ translateY: subtitleTranslateY }] },
            fontsLoaded ? { fontFamily: 'Nunito-SemiBold' } : {},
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
    overflow: 'hidden',
  },
  logoImage: {
    width: 170,
    height: 170,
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
    fontWeight: '600',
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
