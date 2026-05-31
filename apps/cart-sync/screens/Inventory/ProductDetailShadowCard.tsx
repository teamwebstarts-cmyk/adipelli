import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import {
  productDetailCardShadow,
  productDetailU,
  PRODUCT_DETAIL_BLOCK_SHADOW_COLOR,
  PRODUCT_DETAIL_BLOCK_SHADOW_H_PT,
  PRODUCT_DETAIL_BLOCK_SHADOW_INSET_PT,
} from './productDetailsShared';

const cardInner = StyleSheet.create({
  surface: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#efefef',
    overflow: 'hidden',
  },
  blockSurface: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(8,59,48,0.16)',
    overflow: 'hidden',
  },
});

type ShadowCardProps = {
  sx: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  surfaceStyle?: StyleProp<ViewStyle>;
  /** Figma 3D block lip under config cards (#083B30). Default soft drop shadow. */
  shadow?: 'soft' | 'block';
};

/** Outer shadow shell + inner clipped surface — avoids shadow being cut off by overflow. */
export function ProductDetailShadowCard({
  sx,
  children,
  style,
  surfaceStyle,
  shadow = 'soft',
}: ShadowCardProps) {
  const radius = productDetailU(10, sx);
  const blockH = productDetailU(PRODUCT_DETAIL_BLOCK_SHADOW_H_PT, sx);
  const blockInset = productDetailU(PRODUCT_DETAIL_BLOCK_SHADOW_INSET_PT, sx);

  if (shadow === 'block') {
    return (
      <View style={[styles.blockWrap, style, { marginBottom: blockH }]}>
        <View
          pointerEvents="none"
          style={[
            styles.blockLip,
            {
              left: blockInset,
              right: blockInset,
              height: blockH,
              bottom: -blockH,
              borderBottomLeftRadius: radius,
              borderBottomRightRadius: radius,
            },
          ]}
        />
        <View style={[cardInner.blockSurface, { borderRadius: radius, zIndex: 1 }, surfaceStyle]}>{children}</View>
      </View>
    );
  }

  return (
    <View style={[productDetailCardShadow(), style]}>
      <View style={[cardInner.surface, { borderRadius: radius }, surfaceStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  blockWrap: {
    position: 'relative',
  },
  blockLip: {
    position: 'absolute',
    backgroundColor: PRODUCT_DETAIL_BLOCK_SHADOW_COLOR,
  },
});
