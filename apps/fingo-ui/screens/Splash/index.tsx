import { useEffect, useMemo, useRef } from 'react';
import { Animated, Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { AuthStackParamList } from '@/navigation/types';
import { FIGMA_FONT } from '@/theme/fonts';
import { AUTH_ASSETS } from '@/screens/Auth/authAssets';

type NavProp = NativeStackNavigationProp<AuthStackParamList, 'Splash'>;

/** How long the splash stays before moving to Sign In. */
const HOLD_MS = 1700;

/**
 * Splash / onboarding (screen [34]).
 *
 * Brand moment: hero artwork, logo and wordmark, then a cross-fade into the
 * auth stack. It replaces the previous placeholder so the app opens like a
 * finished product rather than a stub.
 */
export default function SplashScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth, screenHeight } = useFigmaScale();

  const fade = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 520, useNativeDriver: true }),
      Animated.timing(lift, { toValue: 0, duration: 620, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      navigation.replace('SignIn');
    }, HOLD_MS);

    return () => clearTimeout(timer);
  }, [fade, lift, navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: '#FFF5EB' },
        backdrop: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: screenHeight,
        },
        content: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: u(32),
        },
        mascot: {
          width: u(180),
          height: u(180),
          marginBottom: u(28),
        },
        wordmark: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(40),
          lineHeight: u(46),
          color: '#ffffff',
          letterSpacing: u(1),
        },
        tagline: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(15),
          lineHeight: u(21),
          color: 'rgba(255,255,255,0.92)',
          textAlign: 'center',
          marginTop: u(10),
          maxWidth: u(280),
        },
      }),
    [screenHeight, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <Image source={AUTH_ASSETS.headerBg} style={styles.backdrop} resizeMode="cover" />

      <Animated.View
        style={[
          styles.content,
          { opacity: fade, transform: [{ translateY: lift }] },
        ]}
      >
        <Image source={AUTH_ASSETS.mascotFox} style={styles.mascot} resizeMode="contain" />
        <Text style={styles.wordmark}>FYNGO</Text>
        <Text style={styles.tagline}>
          Discover stores, unlock deals and earn rewards around you.
        </Text>
      </Animated.View>
    </View>
  );
}
