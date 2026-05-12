import React from 'react';
import { Image } from 'react-native';

/**
 * Raster exported from Figma node 101:464 (shopping bag + map pin — black strokes, yellow pin).
 * @2x / @3x generated from this base — Metro resolves by screen density for sharp scaling.
 *
 * Prefer this over hand-authored SVG because the MCP asset pixel-matches the file.
 */
const MARK_SOURCE = require('../../assets/images/splash-link-stores-mark-figma.png');

/** Raster bounds match Figma-rendered PNG (used for splash spacing). */
const FIGMA_MARK_W = 69;
const FIGMA_MARK_H = 96;

/** @deprecated misleading name — component is raster, not SvgXml — kept so splash imports stay stable. */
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
