import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import ProductListEmptyIcon from '../../assets/images/product details/product list empty icons.svg';

const SC_MUTED = '#9f9e9e';
const SC_TITLE = '#070606';

function u(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

type Props = {
  sx: number;
  onBrowseCatalog: () => void;
};

/**
 * Figma 438:5352 — Shopping Cart empty (no line items).
 * Primary CTA matches Shopping Cart 101:6127 footer (`START SHOPPING`) — compact, content-hugging.
 */
export function ShoppingCartEmptyState({ sx, onBrowseCatalog }: Props) {
  const iconSize = u(80, sx);
  const contentW = u(385, sx);

  return (
    <View style={[styles.root, { width: contentW, maxWidth: '100%' }]}>
      <ProductListEmptyIcon width={iconSize} height={iconSize} />

      <Text
        style={[
          styles.title,
          {
            fontSize: u(24, sx),
            lineHeight: u(32, sx),
            marginTop: u(24, sx),
          },
        ]}
        {...androidNoFontPadding}
      >
        Your Cart Is Empty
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
            marginBottom: u(32, sx),
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        {...androidNoFontPadding}
      >
        Start adding purchases to see them here
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Browse catalog"
        onPress={onBrowseCatalog}
        style={({ pressed }) => [
          styles.primaryBtn,
          {
            paddingHorizontal: u(24, sx),
            paddingVertical: u(10, sx),
            borderRadius: u(10, sx),
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
        <Text
          style={[
            styles.primaryBtnLabel,
            {
              fontSize: u(16, sx),
              letterSpacing: u(1, sx),
              lineHeight: u(23, sx),
            },
          ]}
          {...androidNoFontPadding}
        >
          BROWSE CATALOG
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontFamily: 'Parkinsans_700Bold',
    color: SC_TITLE,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: SC_MUTED,
    textAlign: 'center',
  },
  primaryBtn: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  primaryBtnLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
    zIndex: 1,
  },
});
