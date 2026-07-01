import React from 'react';
import {
  Image,
  Platform,
  StyleSheet,
  type ImageStyle,
  type StyleProp,
} from 'react-native';

import { FYNGO_COIN_BADGE_IMAGE, FYNGO_GOLD_COIN_IMAGE } from '@/assets/fyngoCoinImage';

type FyngoCoinImageProps = {
  /** Square edge length (logical px). Ignored when `width` / `height` are set. */
  size?: number;
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
  /** Dim unclaimed challenge steps without a second asset. */
  dimmed?: boolean;
};

/** Badge-sized raster (@1x/@2x/@3x) downscale of Rewards gold coin for crisp pills. */
export function FyngoCoinImage({
  size = 24,
  width,
  height,
  style,
  accessibilityLabel = 'Coin',
  dimmed = false,
}: FyngoCoinImageProps) {
  const w = Math.round(width ?? size);
  const h = Math.round(height ?? size);

  return (
    <Image
      source={FYNGO_COIN_BADGE_IMAGE}
      style={[styles.image, { width: w, height: h, opacity: dimmed ? 0.4 : 1 }, style]}
      resizeMode="contain"
      {...(Platform.OS === 'android' ? { resizeMethod: 'resize' as const } : {})}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    // ponytail: crisp downscale on Android; iOS UIImage is fine with contain.
  },
});
