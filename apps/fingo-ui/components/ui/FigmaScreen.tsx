import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '../../hooks/useFigmaScale';

type Props = {
  children: ReactNode;
  backgroundColor?: string;
  /** Figma frame width if this screen differs from the default 428 */
  frameWidth?: number;
  /** Disable top safe area padding to allow content (e.g. headers) to bleed under the status bar */
  disableTopSafeArea?: boolean;
};

/**
 * Base wrapper for pixel-accurate Figma screens.
 * Provides scaled `u()` via context pattern through hook in child components.
 */
export default function FigmaScreen({
  children,
  backgroundColor = '#ffffff',
  frameWidth,
  disableTopSafeArea = false,
}: Props) {
  const insets = useSafeAreaInsets();
  useFigmaScale(frameWidth);

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor,
          paddingTop: disableTopSafeArea ? 0 : insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      {children}
    </View>
  );
}

export function FigmaFontGate({
  fontsReady,
  children,
}: {
  fontsReady: boolean;
  children: ReactNode;
}) {
  if (!fontsReady) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#000000" />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
});
