import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet } from 'react-native';

const splashImage = require('../assets/images/flash_and_onbording_images/splash.png');

const SPLASH_BG = '#FFF5EB';
export const SPLASH_FADE_OUT_MS = 250;

export default function SplashScreen({
  visible,
  onAnimComplete,
}: {
  visible: boolean;
  onAnimComplete: () => void;
}) {
  const opacity = useRef(new Animated.Value(1)).current;
  const onCompleteRef = useRef(onAnimComplete);
  onCompleteRef.current = onAnimComplete;

  useEffect(() => {
    if (visible) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 0,
      duration: SPLASH_FADE_OUT_MS,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onCompleteRef.current();
    });
  }, [visible, opacity]);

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
