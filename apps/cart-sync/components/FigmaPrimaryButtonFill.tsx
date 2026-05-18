import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { FIGMA_PRIMARY_BTN_GRADIENT } from '../constants/figmaPrimaryButtonGradient';

type Props = {
  style?: StyleProp<ViewStyle>;
};

/** Stretched primary CTA gradient — use inside `overflow: 'hidden'` pressables (height ~55, radius ~10). */
export function FigmaPrimaryButtonFill({ style }: Props) {
  return (
    <LinearGradient
      colors={[...FIGMA_PRIMARY_BTN_GRADIENT.colors]}
      locations={[...FIGMA_PRIMARY_BTN_GRADIENT.locations]}
      start={FIGMA_PRIMARY_BTN_GRADIENT.start}
      end={FIGMA_PRIMARY_BTN_GRADIENT.end}
      style={[StyleSheet.absoluteFillObject, style]}
      pointerEvents="none"
    />
  );
}
