import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet } from 'react-native';

const splashImage = require('../assets/images/flash and onbording images/new iamge of splash Splash.png');

const FADE_OUT_MS = 250;
const SPLASH_BG = '#FFF5EB';

export default function SplashScreen({
  visible,
  onAnimComplete,
}: {
  visible: boolean;
  onAnimComplete: () => void;
}) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 0,
      duration: FADE_OUT_MS,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onAnimComplete();
    });
  }, [visible, onAnimComplete, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.root, { opacity }]}
      accessibilityLabel="App splash"
    >
      <Image
        source={splashImage}
        style={styles.splashImage}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SPLASH_BG,
    zIndex: 10,
  },
  splashImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
});
