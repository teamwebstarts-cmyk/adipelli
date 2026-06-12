import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  SCAN_RECEIPT_BANNER_ICONS,
  SCAN_RECEIPT_BANNER_IMAGES,
  SCAN_RECEIPT_BANNER_LAYOUT,
  SCAN_RECEIPT_BANNER_SHADOW,
  type ScanReceiptBannerSpacingOverrides,
} from './scanReceiptBannerAssets';

type Props = {
  u: (n: number) => number;
  onPress?: () => void;
  /** Defaults to 21.5 — Figma contentPadX on Rewards screens. */
  contentPadX?: number;
  width?: number;
  height?: number;
  /** Skip outer horizontal padding wrapper (embedded inside another card). */
  embedded?: boolean;
  /** Hide drop shadow (embedded hero card). */
  showShadow?: boolean;
  borderRadius?: number;
  spacingOverrides?: ScanReceiptBannerSpacingOverrides;
};

export function FyngoScanReceiptBanner({
  u,
  onPress,
  contentPadX = 21.5,
  width = SCAN_RECEIPT_BANNER_LAYOUT.width,
  height = SCAN_RECEIPT_BANNER_LAYOUT.height,
  embedded = false,
  showShadow = !embedded,
  borderRadius = SCAN_RECEIPT_BANNER_LAYOUT.radius,
  spacingOverrides,
}: Props) {
  const L = SCAN_RECEIPT_BANNER_LAYOUT;
  const ScanIcon = SCAN_RECEIPT_BANNER_ICONS.scanReceipt;
  const scale = height / L.height;
  const gapScale = spacingOverrides?.gapScale ?? scale;
  const titleDividerGap = spacingOverrides?.titleDividerGap ?? L.titleDividerGap * gapScale;
  const dividerPillGap = spacingOverrides?.dividerPillGap ?? L.dividerPillGap * gapScale;
  const coinsPillPaddingHorizontal = spacingOverrides?.coinsPillPaddingHorizontal ?? 8;
  const coinsPillMarginRight = spacingOverrides?.coinsPillMarginRight ?? 0;

  const banner = (
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel="Scan receipt"
        accessibilityState={{ disabled: !onPress }}
        style={{ width: u(width), position: 'relative', overflow: 'visible' }}
      >
        {showShadow ? (
        <View
          style={[
            styles.shadowLayer,
            SCAN_RECEIPT_BANNER_SHADOW,
            {
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: u(borderRadius),
              backgroundColor: L.color,
            },
          ]}
        />
        ) : null}
        <View
          style={[
            styles.banner,
            {
              height: u(height),
              borderRadius: u(borderRadius),
              backgroundColor: L.color,
              paddingLeft: u(L.contentPadLeft * scale),
              paddingRight: u(38 * scale),
              zIndex: 1,
            },
          ]}
        >
          <View style={styles.contentRow}>
            <ScanIcon width={u(L.scanIconWidth * scale)} height={u(L.scanIconHeight * scale)} />

            <Text
              numberOfLines={1}
              style={[
                styles.title,
                {
                  marginLeft: u(L.iconTitleGap * scale),
                  fontSize: u(L.titleSize * scale),
                  lineHeight: u(L.titleLineHeight * scale),
                  flexShrink: 1,
                },
              ]}
            >
              Scan Receipt
            </Text>

            <View style={{ width: u(titleDividerGap) }} />

            <View
              style={[
                styles.divider,
                {
                  width: u(L.dividerWidth),
                  height: u(L.dividerHeight * scale),
                },
              ]}
            />

            <View
              style={[
                styles.coinsPill,
                {
                  marginLeft: u(dividerPillGap),
                  marginRight: u(coinsPillMarginRight),
                  minWidth: u(L.coinsPillWidth * scale),
                  height: u(L.coinsPillHeight * scale),
                  borderRadius: u(L.coinsPillRadius),
                  gap: u(L.coinsPillGap),
                  paddingHorizontal: u(coinsPillPaddingHorizontal),
                },
              ]}
            >
              <Image
                source={SCAN_RECEIPT_BANNER_IMAGES.coinSmall}
                style={{
                  width: u(L.coinIconWidth * scale),
                  height: u(L.coinIconHeight * scale),
                }}
                resizeMode="contain"
              />
              <Text
                style={[
                  styles.coinsLabel,
                  {
                    fontSize: u(L.coinsLabelSize * scale),
                    lineHeight: u(L.coinsLabelLineHeight * scale),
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
                width: u(L.foxTailWidth * scale),
                borderTopRightRadius: u(borderRadius),
                borderBottomRightRadius: u(borderRadius),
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
                bottom: u(-L.foxTailBottomBleed * scale),
                width: '100%',
                height: u((L.foxTailHeight + L.foxTailBottomBleed) * scale),
              }}
              resizeMode="cover"
              accessibilityLabel="Fox mascot tail"
            />
          </View>
        </View>
      </Pressable>
  );

  if (embedded) {
    return banner;
  }

  return <View style={{ paddingHorizontal: u(contentPadX) }}>{banner}</View>;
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
