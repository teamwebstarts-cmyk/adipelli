import React from 'react';
import { Image } from 'react-native';

const MARK_SOURCE = require('../../assets/images/splash-link-stores-mark-figma.png');

const FIGMA_MARK_W = 69;
const FIGMA_MARK_H = 96;

export function LinkStoresMarkSvg({ width }: { width: number }) {
  const h = (width * FIGMA_MARK_H) / FIGMA_MARK_W;
  return (
    <Image
      accessibilityIgnoresInvertColors
      accessibilityLabel="Link Stores"
      accessibilityRole="image"
      source={MARK_SOURCE}
      style={{ width, height: h }}
      resizeMode="stretch"
    />
  );
}

export { FIGMA_MARK_H, FIGMA_MARK_W };
