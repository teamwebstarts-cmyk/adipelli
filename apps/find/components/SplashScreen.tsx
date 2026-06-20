import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Platform,
  StatusBar as RNStatusBar,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';

const SPLASH_IMAGE = require('../assets/images/flash and onbording images/new iamge of splash Splash.png');

interface SplashScreenProps {
  visible: boolean;
  onAnimComplete?: () => void;
}

/**
 * Splash screen — full-screen brand splash image with a fade-in.
 * The image contains the Fyngo logo, the "Earn S…" tagline, the gold Find
 * coin, and the "Scan Receipts" header.
 *
 * Sizing note: the splash uses `resizeMode="stretch"` (NOT `contain`) so the
 * image exactly fills the screen edge-to-edge on every aspect ratio. This
 * matches the onboarding slides — which also use `stretch` against an
 * explicit `screenWidth × screenHeight` parent — so the visual rhythm of
 * cold-start → onboarding is continuous. The brand background is pinned to
 * `#FF5C00` (matching `app.json` splash backgroundColor) so even if the PNG
 * has a transparent edge, the screen never flashes white between the native
 * splash and the first JS frame.
 *
 * Animation: a 400 ms fade-in only. The previous `1.04 → 1` scale produced a
 * visible "zoom-in flash" on cold start, which read as broken on slow
 * devices; we drop it entirely. No fade-out — the parent (`App.tsx`) swaps
 * to the next screen by unmounting us, so we don't need to animate away.
 */
export default function SplashScreen({ visible, onAnimComplete }: SplashScreenProps) {
  const fade = useRef(new Animated.Value(1)).current;
  const [shouldRender, setShouldRender] = useState(true);

  // Belt-and-braces: set the Android status bar to translucent and
  // transparent from inside the splash component itself. The React
  // Native `<StatusBar translucent>` prop is deprecated on Android and
  // does NOT reliably make the status bar translucent in current Expo
  // SDKs — we have to call the native module directly. Doing it here
  // (in addition to App.tsx) guarantees the status bar is translucent
  // the moment our splash is mounted, so the splash image shows through
  // behind the status bar instead of an opaque orange strip.
  useEffect(() => {
    if (Platform.OS === 'android') {
      RNStatusBar.setTranslucent(true);
      RNStatusBar.setBackgroundColor('transparent');
    }
  }, []);

  useEffect(() => {
    if (visible) {
      setShouldRender(true);
      // Start fully opaque so the user never sees the onboarding peek
      // through behind a partially-faded splash during cold start. We
      // only animate on fade-out.
    } else {
      // Short fade-out so the handoff to onboarding is fast enough that
      // the onboarding content never has time to peek through while the
      // splash is still partially opaque. 100 ms is the sweet spot —
      // long enough to feel smooth, short enough that the splash stays
      // visually "on top" until it's done.
      Animated.timing(fade, {
        toValue: 0,
        duration: 100,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        setShouldRender(false);
        if (onAnimComplete) {
          onAnimComplete();
        }
      });
    }
  }, [visible]);

  if (!shouldRender) {
    return null;
  }

  // Pin to the actual SCREEN dimensions (not `window`) so the image
  // extends behind the status bar at the top AND the navigation bar / home
  // indicator at the bottom. `window` excludes those system bars on both
  // iOS and Android, which is what was leaving the orange strips at the
  // top and bottom of the splash. `screen` gives the full physical
  // display size. This matches the approach used by the native splash
  // in `app.json` and guarantees the artwork fills edge-to-edge on every
  // device.
  const { width: screenWidth, height: screenHeight } = Dimensions.get('screen');

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[
        styles.root,
        { opacity: fade },
      ]}
    >
      {/*
        Status bar is set to `light-content` style (white icons) with a
        TRANSPARENT background. The previous `backgroundColor="#FF5C00"`
        was making the status bar opaque orange, which is why the user
        kept seeing an orange strip at the top of the splash even after
        the image was correctly sized to `screen` dimensions. With
        `translucent` + `backgroundColor="transparent"`, the splash image
        shows through behind the status bar on Android, and the iOS status
        bar becomes a clear overlay.
      */}
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />
      {/*
        Stretch (not contain) so the artwork fills the screen edge-to-edge
        on every aspect ratio — same behavior as the onboarding slides. The
        brand background `#FF5C00` underneath guarantees no white flash if
        the PNG ever has a transparent edge.
      */}
      <Image
        source={SPLASH_IMAGE}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: screenHeight,
        }}
        resizeMode="stretch"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FF5C00',
    overflow: 'hidden',
  },
});