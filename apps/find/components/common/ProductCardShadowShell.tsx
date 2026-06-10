import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { PRODUCT_CARD_SHADOW } from '@/components/product/productCardAssets';

const SHADOW_INSET = 10;

type ProductCardShadowShellProps = {
  u: (n: number) => number;
  borderRadius: number;
  shadowBackgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/** Matches ProductCard / coffee streak banner shadow layer technique. */
export function ProductCardShadowShell({
  u,
  borderRadius,
  shadowBackgroundColor = '#fefefe',
  style,
  contentStyle,
  children,
}: ProductCardShadowShellProps) {
  const radius = u(borderRadius);

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.shadowLayer,
          PRODUCT_CARD_SHADOW,
          {
            borderRadius: radius,
            top: u(SHADOW_INSET),
            left: u(SHADOW_INSET),
            right: u(SHADOW_INSET),
            bottom: u(SHADOW_INSET),
            backgroundColor: shadowBackgroundColor,
          },
        ]}
      />
      <View style={[styles.content, { borderRadius: radius }, contentStyle]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'visible',
  },
  shadowLayer: {
    position: 'absolute',
    zIndex: 0,
  },
  content: {
    zIndex: 1,
    overflow: 'hidden',
  },
});
