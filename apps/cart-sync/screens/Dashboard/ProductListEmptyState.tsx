import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import ProductListEmptyIcon from '../../assets/images/product details/product list empty icons.svg';

const PL_GREEN = '#083b30';
const PL_MUTED = '#9f9e9e';
const PL_TITLE = '#070606';

function u(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

export type ProductListEmptyVariant = 'empty' | 'filtered';

type Props = {
  sx: number;
  variant: ProductListEmptyVariant;
  minHeight?: number;
  onClearFilters?: () => void;
};

/**
 * Figma 438:5696 — Product List empty / no-results state.
 */
export function ProductListEmptyState({ sx, variant, minHeight, onClearFilters }: Props) {
  const iconSize = u(80, sx);
  const maxW = u(320, sx);
  const isFiltered = variant === 'filtered';

  const title = 'No Products Found';
  const subtitle = isFiltered
    ? 'Try adjusting your filters or search query'
    : 'Check back later for fresh additions to our catalog';

  return (
    <View
      style={[
        styles.root,
        {
          minHeight,
          paddingVertical: u(80, sx),
          paddingHorizontal: u(24, sx),
        },
      ]}
    >
      <ProductListEmptyIcon width={iconSize} height={iconSize} />

      <Text
        style={[
          styles.title,
          {
            fontSize: u(24, sx),
            lineHeight: u(32, sx),
            marginTop: u(24, sx),
            maxWidth: maxW,
          },
        ]}
        {...androidNoFontPadding}
      >
        {title}
      </Text>

      <Text
        style={[
          styles.subtitle,
          {
            fontSize: u(16, sx),
            lineHeight: u(24, sx),
            marginTop: u(8, sx),
            marginBottom: isFiltered ? u(32, sx) : 0,
            maxWidth: maxW,
          },
        ]}
        {...androidNoFontPadding}
      >
        {subtitle}
      </Text>

      {isFiltered ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear filters"
          onPress={onClearFilters}
          style={({ pressed }) => [
            styles.outlineBtn,
            {
              width: '100%',
              maxWidth: maxW,
              minHeight: u(55, sx),
              borderRadius: u(10, sx),
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Text style={[styles.outlineBtnLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]} {...androidNoFontPadding}>
            CLEAR FILTERS
          </Text>
        </Pressable>
      ) : null}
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
  title: {
    fontFamily: 'Parkinsans_700Bold',
    color: PL_TITLE,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: PL_MUTED,
    textAlign: 'center',
  },
  outlineBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(8,59,48,0.17)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  outlineBtnLabel: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: PL_GREEN,
    textTransform: 'uppercase',
  },
});
