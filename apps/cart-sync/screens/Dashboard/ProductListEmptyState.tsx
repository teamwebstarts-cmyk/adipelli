import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import InventoryEmptyIcon from '../../assets/images/inventory empty/inventory empty scree icon.svg';
import ProductListEmptyIcon from '../../assets/images/product details/product list empty icons.svg';

const PL_TITLE = '#070606';

function u(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

export type ProductListEmptyVariant =
  | 'empty'
  | 'filtered'
  | 'categoryEmpty'
  | 'categoryFiltered'
  | 'quickAddEmpty'
  | 'quickAddFiltered';

const COPY: Record<ProductListEmptyVariant, { title: string; subtitle: string }> = {
  filtered: {
    title: 'No Products Found',
    subtitle: 'Try a different name, SKU, or UPC.',
  },
  empty: {
    title: 'No Products Found',
    subtitle: 'Check back later for fresh additions to our catalog',
  },
  categoryEmpty: {
    title: 'No Products Found',
    subtitle: 'No products available in this category.',
  },
  categoryFiltered: {
    title: 'No Products Found',
    subtitle: 'Try a different search in this category.',
  },
  quickAddEmpty: {
    title: 'No Categories Found',
    subtitle: 'No product categories are available in the catalog yet.',
  },
  quickAddFiltered: {
    title: 'No Categories Found',
    subtitle: 'Try a different search for categories or products.',
  },
};

type Props = {
  sx: number;
  variant: ProductListEmptyVariant;
  minHeight?: number;
};

/**
 * Figma 438:5696 — Product List empty / no-results.
 * Typography and layout match InventoryListEmptyState (Figma 438:3532 / 438:3864).
 */
export function ProductListEmptyState({ sx, variant, minHeight }: Props) {
  const iconSize = u(80, sx);
  const copy = COPY[variant];
  const useInventoryIcon =
    variant === 'categoryEmpty' ||
    variant === 'categoryFiltered' ||
    variant === 'quickAddEmpty' ||
    variant === 'quickAddFiltered';
  const Icon = useInventoryIcon ? InventoryEmptyIcon : ProductListEmptyIcon;
  const isEmbedded = minHeight == null;

  return (
    <View
      style={[
        styles.root,
        isEmbedded ? styles.rootEmbedded : null,
        {
          minHeight,
          paddingVertical: isEmbedded ? 0 : u(80, sx),
          paddingHorizontal: u(24, sx),
        },
      ]}
    >
      <Icon width={iconSize} height={iconSize} />

      <Text
        style={[
          styles.title,
          {
            fontSize: u(22, sx),
            lineHeight: u(33, sx),
            marginTop: u(24, sx),
            maxWidth: u(248, sx),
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
            fontSize: u(15, sx),
            lineHeight: u(20, sx),
            marginTop: u(8, sx),
            maxWidth: u(286, sx),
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
  root: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  rootEmbedded: {
    flexGrow: 0,
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: PL_TITLE,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    color: '#5a5a5a',
    textAlign: 'center',
  },
});
