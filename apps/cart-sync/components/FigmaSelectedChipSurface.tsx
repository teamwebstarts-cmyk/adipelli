import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { FigmaPrimaryButtonFill } from './FigmaPrimaryButtonFill';

type Props = {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/**
 * Figma 101:8514 — selected filter chip fill (#083B30 → #FFC508).
 * Uses the same linear gradient as primary CTAs (not the chip SVG asset).
 */
export function FigmaSelectedChipSurface({ style, children }: Props) {
  return (
    <View style={[style, styles.root]}>
      <FigmaPrimaryButtonFill />
      <View style={styles.foreground}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    overflow: 'hidden',
    position: 'relative',
  },
  foreground: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
});
