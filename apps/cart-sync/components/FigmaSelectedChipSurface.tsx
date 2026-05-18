import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import ChipSelectedBg from '../assets/images/shared/figma-chip-selected-bg.svg';

type Props = {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/** Figma 101:8514 — selected filter chip fill (#083B30 → #FFC508), stretched to chip size. */
export function FigmaSelectedChipSurface({ style, children }: Props) {
  return (
    <View style={[style, styles.root]}>
      <View style={styles.bg} pointerEvents="none">
        <ChipSelectedBg width="100%" height="100%" preserveAspectRatio="none" />
      </View>
      <View style={styles.foreground}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    overflow: 'hidden',
    position: 'relative',
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
  },
  foreground: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
