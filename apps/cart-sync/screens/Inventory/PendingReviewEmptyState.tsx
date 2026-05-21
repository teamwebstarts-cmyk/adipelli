import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import ProductListEmptyIcon from '../../assets/images/product details/product list empty icons.svg';
import { ProductDetailShadowCard } from './ProductDetailShadowCard';

const PR_TITLE = '#070606';
const PR_MUTED = '#9f9e9e';

function u(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

type Props = {
  sx: number;
  contentW: number;
};

/** Figma 438:5299 — Pending Review sheet empty state (no pending products). */
export function PendingReviewEmptyState({ sx, contentW }: Props) {
  const iconSize = u(80, sx);

  return (
    <View style={[styles.root, { paddingVertical: u(16, sx) }]}>
      <ProductDetailShadowCard
        shadow="soft"
        sx={sx}
        style={{ width: contentW }}
        surfaceStyle={{
          alignItems: 'center',
          paddingVertical: u(32, sx),
          paddingHorizontal: u(20, sx),
        }}
      >
        <ProductListEmptyIcon width={iconSize} height={iconSize} />

        <Text
          style={[
            styles.title,
            {
              fontSize: u(16, sx),
              lineHeight: u(24, sx),
              marginTop: u(16, sx),
            },
          ]}
          {...androidNoFontPadding}
        >
          No Data Found
        </Text>

        <Text
          style={[
            styles.subtitle,
            {
              fontSize: u(14, sx),
              lineHeight: u(20, sx),
              marginTop: u(6, sx),
            },
          ]}
          {...androidNoFontPadding}
        >
          Manager-Free Store Operations
        </Text>
      </ProductDetailShadowCard>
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
    fontFamily: 'Parkinsans_600SemiBold',
    color: PR_TITLE,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: PR_MUTED,
    textAlign: 'center',
  },
});
