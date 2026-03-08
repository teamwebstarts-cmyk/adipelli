import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// ─── Expanding pulse ring ────────────────────────────────────────────────────
function PulseRing({ delay, size }: { delay: number; size: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 2.2,
            duration: 2200,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 2200,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        // instant reset
        Animated.parallel([
          Animated.timing(scale, { toValue: 1, duration: 0, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.55, duration: 0, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: '#4ade80',
        opacity,
        transform: [{ scale }],
      }}
    />
  );
}

// ─── Bottom loading dots ─────────────────────────────────────────────────────
function LoadingDots() {
  const dots = [
    useRef(new Animated.Value(0.3)).current,
    useRef(new Animated.Value(0.3)).current,
    useRef(new Animated.Value(0.3)).current,
  ];

  useEffect(() => {
    const pulse = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.3, duration: 400, useNativeDriver: true }),
          Animated.delay(800),
        ])
      );

    Animated.parallel(dots.map((d, i) => pulse(d, i * 200))).start();
  }, []);

  return (
    <View style={styles.dotsRow}>
      {dots.map((opacity, i) => (
        <Animated.View key={i} style={[styles.dot, { opacity }]} />
      ))}
    </View>
  );
}

// ─── Main splash screen ──────────────────────────────────────────────────────
export default function SplashScreen() {
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const findScale   = useRef(new Animated.Value(0.55)).current;
  const findOpacity = useRef(new Animated.Value(0)).current;
  const tagOpacity  = useRef(new Animated.Value(0)).current;
  const tagY        = useRef(new Animated.Value(14)).current;
  const dotsOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      // glow orb fades in
      Animated.timing(glowOpacity, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      // "Find" springs in
      Animated.parallel([
        Animated.spring(findScale, {
          toValue: 1,
          tension: 55,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(findOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
      ]),
      // "Instantly." slides up
      Animated.parallel([
        Animated.timing(tagOpacity, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(tagY, {
          toValue: 0,
          duration: 380,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
      // loading dots appear
      Animated.timing(dotsOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <LinearGradient
      colors={['#061a10', '#0a3328', '#0d5547']}
      locations={[0, 0.45, 1]}
      start={{ x: 0.4, y: 0 }}
      end={{ x: 0.6, y: 1 }}
      style={styles.container}
    >
      {/* Corner accents */}
      <View style={[styles.cornerAccent, styles.topLeft]} />
      <View style={[styles.cornerAccent, styles.bottomRight]} />

      {/* Soft glow orb behind logo */}
      <Animated.View style={[styles.glowOrb, { opacity: glowOpacity }]}>
        <View style={styles.glowInner} />
      </Animated.View>

      {/* Expanding pulse rings */}
      <View style={styles.ringsWrap} pointerEvents="none">
        <PulseRing delay={0}    size={140} />
        <PulseRing delay={730}  size={140} />
        <PulseRing delay={1460} size={140} />
      </View>

      {/* Logo */}
      <View style={styles.logoWrap}>
        <Animated.Text
          style={[
            styles.find,
            { opacity: findOpacity, transform: [{ scale: findScale }] },
          ]}
        >
          Find
        </Animated.Text>
        <Animated.Text
          style={[
            styles.tagline,
            { opacity: tagOpacity, transform: [{ translateY: tagY }] },
          ]}
        >
          Instantly.
        </Animated.Text>
      </View>

      {/* Loading dots */}
      <Animated.View style={[styles.dotsWrap, { opacity: dotsOpacity }]}>
        <LoadingDots />
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── corner accents ──
  cornerAccent: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(74, 222, 128, 0.04)',
  },
  topLeft:     { top: -60, left: -60 },
  bottomRight: { bottom: -60, right: -60 },

  // ── glow orb ──
  glowOrb: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(74, 222, 128, 0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowInner: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(74, 222, 128, 0.07)',
  },

  // ── rings ──
  ringsWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 140,
    height: 140,
  },

  // ── logo ──
  logoWrap: {
    alignItems: 'center',
    zIndex: 1,
  },
  find: {
    fontSize: 88,
    fontWeight: '800',
    color: '#4ade80',
    letterSpacing: -2,
    includeFontPadding: false,
  },
  tagline: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: 2.5,
    marginTop: 2,
    textTransform: 'uppercase',
  },

  // ── loading dots ──
  dotsWrap: {
    position: 'absolute',
    bottom: 72,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4ade80',
  },
});
