import React from 'react';
import { Image, StyleSheet, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_PRIMARY_BTN_GRADIENT } from '../constants/figmaPrimaryButtonGradient';

const CTA_BG = require('../assets/images/cta-bg.png');

type Props = {
  style?: StyleProp<ViewStyle | ImageStyle>;
  /** Product detail save CTA — Figma 338:1510 bitmap (olive left accent, mostly forest green). */
  fromLeft?: boolean;
};

/** Stretched primary CTA gradient — use inside `overflow: 'hidden'` pressables (height ~55, radius ~10). */
export function FigmaPrimaryButtonFill({ style, fromLeft = false }: Props) {
  if (fromLeft) {
    return (
      <Image
        source={CTA_BG}
        style={[StyleSheet.absoluteFillObject, style] as StyleProp<ImageStyle>}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
    );
  }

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
