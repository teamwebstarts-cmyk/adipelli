import React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';
import { PRODUCT_CARD_SHADOW } from '@/components/product/productCardAssets';
import {
  SHOP_DETAIL_ICONS,
  SHOP_DETAIL_IMAGES,
} from '@/screens/Home/shopDetailScreenAssets';

/** Figma 550:7573 — positions relative to banner box (385×152.236). */
export const COFFEE_STREAK_DEALS_BANNER_LAYOUT = {
  width: 385,
  height: 152.236,
  radius: 15,
  borderColor: 'rgba(254,82,0,0.25)',
  innerLeft: 7.76,
  innerTop: 7.71,
  innerWidth: 369.486,
  innerHeight: 136.865,
  innerRadius: 10,
  innerBorderColor: 'rgba(255,255,255,0.23)',
  coffeeLeft: 21.11,
  coffeeTop: 21.55,
  coffeeWidth: 122,
  coffeeHeight: 110,
  textLeft: 161.25,
  textTop: 25.09,
  textWidth: 192.773,
  titleSize: 17,
  titleLineHeight: 20,
  titleColor: '#431600',
  titleBodyGap: 5,
  bodySize: 12,
  bodyLineHeight: 15,
  bodyColor: '#401414',
  bodyButtonGap: 10,
  buttonWidth: 106.854,
  buttonHeight: 35.433,
  buttonRadius: 10,
  buttonTextColor: '#63270b',
  beansLeft: 318.54,
  beansTop: 101.89,
  beansWidth: 29.65,
  beansHeight: 29.66,
  gradientStart: { x: 0.08, y: 0.12 } as const,
  gradientEnd: { x: 0.92, y: 0.88 } as const,
  gradientLocations: [0.097, 1] as const,
} as const;

type Props = {
  u: (n: number) => number;
  contentPadX?: number;
  marginBottom?: number;
  onViewStores?: () => void;
};

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export function CoffeeStreakDealsBanner({
  u,
  contentPadX = 21.5,
  marginBottom = 24,
  onViewStores,
}: Props) {
  const B = COFFEE_STREAK_DEALS_BANNER_LAYOUT;
  const Beans = SHOP_DETAIL_ICONS.rewardsBeans;

  return (
    <View
      style={{
        paddingHorizontal: u(contentPadX),
        marginBottom: u(marginBottom),
      }}
    >
      <View
        style={{
          width: u(B.width),
          height: u(B.height),
          position: 'relative',
          overflow: 'visible',
        }}
      >
        <View
          style={[
            styles.shadowLayer,
            PRODUCT_CARD_SHADOW,
            {
              borderRadius: u(B.radius),
              top: u(10),
              left: u(10),
              right: u(10),
              bottom: u(10),
            },
          ]}
        />

        <View
          style={[
            styles.outer,
            {
              width: u(B.width),
              height: u(B.height),
              borderRadius: u(B.radius),
              borderWidth: 1,
              borderColor: B.borderColor,
              zIndex: 1,
            },
          ]}
        >
          <LinearGradient
            colors={['#ffebe2', '#ff8246']}
            locations={[...B.gradientLocations]}
            start={B.gradientStart}
            end={B.gradientEnd}
            style={[StyleSheet.absoluteFillObject, { borderRadius: u(B.radius) }]}
          />

          <View
            style={[
              styles.inner,
              {
                left: u(B.innerLeft),
                top: u(B.innerTop),
                width: u(B.innerWidth),
                height: u(B.innerHeight),
                borderRadius: u(B.innerRadius),
                borderColor: B.innerBorderColor,
              },
            ]}
          />

          <Image
            source={SHOP_DETAIL_IMAGES.rewardsCoffee}
            style={{
              position: 'absolute',
              left: u(B.coffeeLeft),
              top: u(B.coffeeTop),
              width: u(B.coffeeWidth),
              height: u(B.coffeeHeight),
            }}
            resizeMode="contain"
            accessibilityLabel="Coffee reward"
          />

          <View
            style={{
              position: 'absolute',
              left: u(B.beansLeft),
              top: u(B.beansTop),
            }}
            pointerEvents="none"
          >
            <Beans width={u(B.beansWidth)} height={u(B.beansHeight)} />
          </View>

          <View
            style={{
              position: 'absolute',
              left: u(B.textLeft),
              top: u(B.textTop),
              width: u(B.textWidth),
            }}
          >
            <Text
              style={[
                styles.title,
                {
                  fontSize: u(B.titleSize),
                  lineHeight: u(B.titleLineHeight),
                  color: B.titleColor,
                  ...androidFont,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              Coffee Streak Deals
            </Text>

            <Text
              style={[
                styles.body,
                {
                  marginTop: u(B.titleBodyGap),
                  fontSize: u(B.bodySize),
                  lineHeight: u(B.bodyLineHeight),
                  color: B.bodyColor,
                  ...androidFont,
                },
              ]}
              numberOfLines={2}
            >
              Buy coffee. build your streak. Earn more coins every day!
            </Text>

            <Pressable
              onPress={onViewStores}
              accessibilityRole="button"
              accessibilityLabel="View Stores"
              style={{
                marginTop: u(B.bodyButtonGap),
                width: u(B.buttonWidth),
                height: u(B.buttonHeight),
                borderRadius: u(B.buttonRadius),
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(12),
                  lineHeight: u(20),
                  color: B.buttonTextColor,
                  textTransform: 'capitalize',
                  ...androidFont,
                }}
              >
                View Stores
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowLayer: {
    position: 'absolute',
    backgroundColor: '#ffebe2',
    zIndex: 0,
  },
  outer: {
    overflow: 'hidden',
    position: 'relative',
  },
  inner: {
    position: 'absolute',
    borderWidth: 1,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    textTransform: 'capitalize',
  },
  body: {
    fontFamily: FIGMA_FONT.regular,
  },
});
