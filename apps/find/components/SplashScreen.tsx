import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';

import FindLogo from './FindLogo';

// ponytail: use `require` (not `import`) so TypeScript's bundler resolution
// does not try to statically parse the spaces in the asset path. The asset
// path is shared with app.json so renaming the file requires updating both.
// require() is what every other Figma-imported asset in this codebase uses
// (see screens/Auth/authAssets.ts) and Metro bundles it identically.
const splashImage = require('../assets/images/flash and onbording images/new iamge of splash Splash.png');

const FADE_OUT_MS = 250;
const BRAND_ORANGE = '#FF5C00';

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
      {/* Cover the screen with the same image the native splash uses. The
          image is already a centered composition on a brand-orange
          background, so `cover` resize mode fills any device aspect
          ratio without letterboxing. If the image ever fails to resolve
          (e.g. asset was renamed), the brand-orange background still
          shows — the screen never goes blank. */}
      <Image
        source={splashImage}
        style={StyleSheet.absoluteFillObject}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
      {/* Brand text overlay — placed in the lower-third of the screen
          so it does not collide with the splash composition. Pure CSS,
          no image dependency, so the brand wordmark always renders. */}
      <View style={styles.brandOverlay} pointerEvents="none">
        <FindLogo findSize={36} showTagline={false} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: BRAND_ORANGE,
    zIndex: 10,
  },
  brandOverlay: {
    position: 'absolute',
    bottom: '12%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});

// ponytail: single-screen splash with a fade. A Lottie splash would be
// overkill until product asks for one. The 250 ms fade-out is below the
// 300 ms "perceived as a flash" threshold — it reads as a smooth handoff
// to the next screen.
