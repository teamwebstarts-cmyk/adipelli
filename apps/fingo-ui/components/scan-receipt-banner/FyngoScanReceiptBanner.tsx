import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  SCAN_RECEIPT_BANNER_ICONS,
  SCAN_RECEIPT_BANNER_IMAGES,
  SCAN_RECEIPT_BANNER_LAYOUT,
  SCAN_RECEIPT_BANNER_SHADOW,
} from './scanReceiptBannerAssets';

type Props = {
  u: (n: number) => number;
  onPress: () => void;
  /** Defaults to 21.5 — Figma contentPadX on Rewards screens. */
  contentPadX?: number;
  width?: number;
};

export function FyngoScanReceiptBanner({
  u,
  onPress,
  contentPadX = 21.5,
  width = SCAN_RECEIPT_BANNER_LAYOUT.width,
}: Props) {
  const L = SCAN_RECEIPT_BANNER_LAYOUT;
  const ScanIcon = SCAN_RECEIPT_BANNER_ICONS.scanReceipt;

  return (
    <View style={{ paddingHorizontal: u(contentPadX) }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Scan receipt"
        style={{ width: u(width), position: 'relative', overflow: 'visible' }}
      >
        <View
          style={[
            styles.shadowLayer,
            SCAN_RECEIPT_BANNER_SHADOW,
            {
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: u(L.radius),
              backgroundColor: L.color,
            },
          ]}
        />
        <View
          style={[
            styles.banner,
            {
              height: u(L.height),
              borderRadius: u(L.radius),
              backgroundColor: L.color,
              paddingLeft: u(L.contentPadLeft),
              paddingRight: u(L.foxTailWidth),
              zIndex: 1,
            },
          ]}
        >
          <View style={styles.contentRow}>
            <ScanIcon width={u(L.scanIconWidth)} height={u(L.scanIconHeight)} />

            <Text
              numberOfLines={1}
              style={[
                styles.title,
                {
                  marginLeft: u(L.iconTitleGap),
                  fontSize: u(L.titleSize),
                  lineHeight: u(L.titleLineHeight),
                  flexShrink: 1,
                },
              ]}
            >
              Scan Receipt
            </Text>

            <View style={{ width: u(L.titleDividerGap) }} />

            <View
              style={[
                styles.divider,
                {
                  width: u(L.dividerWidth),
                  height: u(L.dividerHeight),
                },
              ]}
            />

            <View
              style={[
                styles.coinsPill,
                {
                  marginLeft: u(L.dividerPillGap),
                  width: u(L.coinsPillWidth),
                  height: u(L.coinsPillHeight),
                  borderRadius: u(L.coinsPillRadius),
                  gap: u(L.coinsPillGap),
                  paddingHorizontal: u(8),
                },
              ]}
            >
              <Image
                source={SCAN_RECEIPT_BANNER_IMAGES.coinSmall}
                style={{
                  width: u(L.coinIconWidth),
                  height: u(L.coinIconHeight),
                }}
                resizeMode="contain"
              />
              <Text
                style={[
                  styles.coinsLabel,
                  {
                    fontSize: u(L.coinsLabelSize),
                    lineHeight: u(L.coinsLabelLineHeight),
                  },
                ]}
              >
                +Coins
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.foxTailClip,
              {
                right: 0,
                top: 0,
                bottom: 0,
                width: u(L.foxTailWidth),
                borderTopRightRadius: u(L.foxTailRadius),
                borderBottomRightRadius: u(L.foxTailRadius),
                backgroundColor: L.color,
              },
            ]}
          >
            <Image
              source={SCAN_RECEIPT_BANNER_IMAGES.foxTailMasked}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: u(-L.foxTailBottomBleed),
                width: '100%',
                height: u(L.foxTailHeight + L.foxTailBottomBleed),
              }}
              resizeMode="cover"
              accessibilityLabel="Fox mascot tail"
            />
          </View>
        </View>
      </Pressable>
    </View>
  );
}

/** @deprecated Use `FyngoScanReceiptBanner` — kept for existing Rewards imports. */
export const RewardsScanReceiptBanner = FyngoScanReceiptBanner;

const styles = StyleSheet.create({
  shadowLayer: {
    position: 'absolute',
    zIndex: 0,
  },
  banner: {
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  divider: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    flexShrink: 0,
  },
  coinsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    flexShrink: 0,
  },
  coinsLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#a13a09',
    textTransform: 'capitalize',
  },
  foxTailClip: {
    position: 'absolute',
    overflow: 'hidden',
  },
});
