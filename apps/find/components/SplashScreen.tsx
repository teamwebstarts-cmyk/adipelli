import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StatusBar, StyleSheet, View } from 'react-native';

const SPLASH_IMAGE = require('../assets/images/flash and onbording images/Splash.png');

/**
 * Splash screen — full-screen brand splash image with a gentle fade-in.
 * The image already contains the logo, tagline and hand/phone artwork,
 * so this component only handles the timing & safe-area framing.
 *
 * Uses `resizeMode="stretch"` so the PNG fills the screen edge-to-edge on
 * every aspect ratio. The image is a uniform orange gradient around the
 * artwork, so any minor stretch is visually invisible while guaranteeing
 * no top/bottom gap on wider or shorter devices.
 */
export default function SplashScreen() {
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1.04)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 900,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#FF5C00" />
      <Animated.View
        style={[
          styles.imageWrap,
          { opacity: fade, transform: [{ scale }] },
        ]}
      >
        {/*
          Using `stretch` so the image exactly fills the screen with no
          gap above or below, regardless of the device's aspect ratio.
          Combined with the root view's solid `#FF5C00` background, there
          is no chance of any letterboxing.
        */}
        <Image
          source={SPLASH_IMAGE}
          style={StyleSheet.absoluteFillObject}
          resizeMode="stretch"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FF5C00',
    overflow: 'hidden',
  },
  imageWrap: {
    ...StyleSheet.absoluteFillObject,
  },
});