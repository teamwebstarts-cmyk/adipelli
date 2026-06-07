import React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';
import {
  SHOP_DETAIL_CARD_SHADOW,
  SHOP_DETAIL_ICONS,
  SHOP_DETAIL_IMAGES,
  SHOP_DETAIL_LAYOUT,
} from '@/screens/Home/shopDetailScreenAssets';

/** Figma 550:7573 — Coffee Streak Deals banner with View Stores CTA. */
export const COFFEE_STREAK_DEALS_BANNER_LAYOUT = {
  textBlockTop: 36.59,
  titleBodyGap: 6,
  bodyButtonGap: 12,
  buttonWidth: 106.854,
  buttonHeight: 35.433,
  buttonRadius: 10,
  buttonTextColor: '#63270b',
  titleColor: '#431600',
  bodyColor: '#401414',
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
  contentPadX = SHOP_DETAIL_LAYOUT.contentPadX,
  marginBottom = 24,
  onViewStores,
}: Props) {
  const L = SHOP_DETAIL_LAYOUT;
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
        style={[
          styles.outer,
          SHOP_DETAIL_CARD_SHADOW,
          {
            width: u(L.rewardsWidth),
            height: u(L.rewardsHeight),
            borderRadius: u(L.rewardsRadius),
            borderWidth: 1,
            borderColor: L.rewardsBorderColor,
          },
        ]}
      >
        <LinearGradient
          colors={['#ffebe2', '#ff8246']}
          start={{ x: 0.1, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[StyleSheet.absoluteFillObject, { borderRadius: u(L.rewardsRadius) }]}
        />

        <View
          style={[
            styles.inner,
            {
              left: u(L.rewardsInnerLeft),
              top: u(L.rewardsInnerTop),
              width: u(L.rewardsInnerWidth),
              height: u(L.rewardsInnerHeight),
              borderRadius: u(L.rewardsInnerRadius),
              borderColor: L.rewardsInnerBorderColor,
            },
          ]}
        />

        <Image
          source={SHOP_DETAIL_IMAGES.rewardsCoffee}
          style={{
            position: 'absolute',
            left: u(L.rewardsCoffeeLeft),
            top: u(L.rewardsCoffeeTop),
            width: u(L.rewardsCoffeeWidth),
            height: u(L.rewardsCoffeeHeight),
          }}
          resizeMode="contain"
          accessibilityLabel="Coffee reward"
        />

        <View
          style={{
            position: 'absolute',
            left: u(L.rewardsBeansLeft),
            top: u(L.rewardsBeansTop),
          }}
          pointerEvents="none"
        >
          <Beans width={u(L.rewardsBeansWidth)} height={u(L.rewardsBeansHeight)} />
        </View>

        <View
          style={{
            position: 'absolute',
            left: u(L.rewardsTextLeft),
            top: u(B.textBlockTop),
            width: u(L.rewardsBodyWidth),
          }}
        >
          <Text
            style={[
              styles.title,
              {
                fontSize: u(20),
                lineHeight: u(23),
                color: B.titleColor,
                ...androidFont,
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            Coffee Streak Deals
          </Text>

          <Text
            style={[
              styles.body,
              {
                marginTop: u(B.titleBodyGap),
                fontSize: u(12),
                lineHeight: u(15),
                color: B.bodyColor,
                ...androidFont,
              },
            ]}
          >
            Buy coffee. build your streak.{'\n'}Earn more coins every day!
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
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
  },
  inner: {
    position: 'absolute',
    borderWidth: 1,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
  },
  body: {
    fontFamily: FIGMA_FONT.regular,
  },
});
