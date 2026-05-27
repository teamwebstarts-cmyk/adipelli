import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import ProductListEmptyIcon from '../../assets/images/product details/product list empty icons.svg';

const PL_MUTED = '#9f9e9e';
const PL_TITLE = '#070606';

function u(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

export type ProductListEmptyVariant = 'empty' | 'filtered';

const COPY: Record<ProductListEmptyVariant, { title: string; subtitle: string }> = {
  filtered: {
    title: 'No Products Match\nYour Search',
    subtitle: 'Try a Different name, SKU, or UPC.',
  },
  empty: {
    title: 'No Products Found',
    subtitle: 'Check back later for fresh additions to our catalog',
  },
};

type Props = {
  sx: number;
  variant: ProductListEmptyVariant;
};

/**
 * Figma 438:5696 — Product List empty / no-results (icon + title + subtitle).
 */
export function ProductListEmptyState({ sx, variant }: Props) {
  const iconSize = u(80, sx);
  const contentW = u(320, sx);
  const copy = COPY[variant];

  return (
    <View style={[styles.column, { width: contentW, maxWidth: '100%' }]}>
      <ProductListEmptyIcon width={iconSize} height={iconSize} />

      <Text
        style={[
          styles.title,
          {
            width: contentW,
            maxWidth: '100%',
            fontSize: u(24, sx),
            lineHeight: u(32, sx),
            marginTop: u(24, sx),
          },
        ]}
        {...androidNoFontPadding}
      >
        {copy.title}
      </Text>

      <Text
        style={[
          styles.subtitle,
          {
            width: contentW,
            maxWidth: '100%',
            fontSize: u(16, sx),
            lineHeight: u(24, sx),
            marginTop: u(8, sx),
          },
        ]}
        {...androidNoFontPadding}
      >
        {copy.subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    alignItems: 'center',
    alignSelf: 'center',
  },
  title: {
    fontFamily: 'Parkinsans_700Bold',
    color: PL_TITLE,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: PL_MUTED,
    textAlign: 'center',
  },
});
