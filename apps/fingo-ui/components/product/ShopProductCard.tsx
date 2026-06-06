import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import { u } from '@/utils/figmaScale';

import {
  SHOP_PRODUCT_CARD_LAYOUT,
  SHOP_PRODUCT_CARD_SHADOW,
  type ShopProductCardData,
} from './shopProductCardAssets';

export type ShopProductCardProps = ShopProductCardData & {
  sx: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export function ShopProductCard({
  sx,
  title,
  category,
  price,
  originalPrice,
  discountLabel,
  image,
  onPress,
  style,
}: ShopProductCardProps) {
  const L = SHOP_PRODUCT_CARD_LAYOUT;

  const card = (
    <View
      style={[
        styles.card,
        SHOP_PRODUCT_CARD_SHADOW,
        {
          width: u(L.width, sx),
          height: u(L.height, sx),
          borderRadius: u(L.radius, sx),
          padding: u(L.padding, sx),
        },
        style,
      ]}
    >
      <View style={styles.imageWrap}>
        <Image
          source={image}
          style={{
            width: u(L.imageWidth, sx),
            height: u(L.imageHeight, sx),
            borderRadius: u(L.imageRadius, sx),
          }}
          resizeMode="cover"
          accessibilityLabel={title}
        />
        {discountLabel ? (
          <View
            style={[
              styles.discountBadge,
              {
                top: u(L.badgeOffsetTop, sx),
                left: u(L.badgeOffsetLeft, sx),
                width: u(L.discountBadgeWidth, sx),
                height: u(L.discountBadgeHeight, sx),
                borderRadius: u(L.discountBadgeRadius, sx),
              },
            ]}
          >
            <Text
              style={[
                styles.discountText,
                {
                  fontSize: u(L.discountTextSize, sx),
                  lineHeight: u(L.discountTextSize, sx),
                },
              ]}
            >
              {discountLabel}
            </Text>
          </View>
        ) : null}
      </View>

      <Text
        style={[
          styles.category,
          {
            fontSize: u(L.categorySize, sx),
            lineHeight: u(L.categoryLineHeight, sx),
            marginTop: u(L.imageToCategoryGap, sx),
          },
        ]}
        numberOfLines={1}
      >
        {category}
      </Text>

      <Text
        style={[
          styles.title,
          {
            fontSize: u(L.titleSize, sx),
            lineHeight: u(L.titleLineHeight, sx),
            marginTop: u(L.categoryToTitleGap, sx),
          },
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>

      <View
        style={[
          styles.priceRow,
          { marginTop: u(L.titleToPriceGap, sx) },
        ]}
      >
        <Text
          style={[
            styles.price,
            {
              fontSize: u(L.priceSize, sx),
              lineHeight: u(L.priceLineHeight, sx),
            },
          ]}
        >
          {price}
        </Text>
        {originalPrice ? (
          <Text
            style={[
              styles.originalPrice,
              {
                fontSize: u(L.originalPriceSize, sx),
                lineHeight: u(L.originalPriceLineHeight, sx),
                marginLeft: u(L.priceToStrikeGap, sx),
              },
            ]}
          >
            {originalPrice}
          </Text>
        ) : null}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}
      >
        {card}
      </Pressable>
    );
  }

  return card;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: SHOP_PRODUCT_CARD_LAYOUT.background,
    borderWidth: SHOP_PRODUCT_CARD_LAYOUT.borderWidth,
    borderColor: SHOP_PRODUCT_CARD_LAYOUT.borderColor,
    overflow: 'hidden',
  },
  imageWrap: {
    position: 'relative',
  },
  discountBadge: {
    position: 'absolute',
    backgroundColor: SHOP_PRODUCT_CARD_LAYOUT.discountBadgeBg,
    borderWidth: 0.5,
    borderColor: SHOP_PRODUCT_CARD_LAYOUT.discountBadgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discountText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#ffffff',
    textTransform: 'capitalize',
    textAlign: 'center',
    ...androidFont,
  },
  category: {
    fontFamily: FIGMA_FONT.medium,
    color: SHOP_PRODUCT_CARD_LAYOUT.categoryColor,
    textTransform: 'capitalize',
    ...androidFont,
  },
  title: {
    fontFamily: FIGMA_FONT.medium,
    color: SHOP_PRODUCT_CARD_LAYOUT.titleColor,
    textTransform: 'capitalize',
    ...androidFont,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
  },
  price: {
    fontFamily: FIGMA_FONT.semibold,
    color: SHOP_PRODUCT_CARD_LAYOUT.priceColor,
    flexShrink: 0,
    ...androidFont,
  },
  originalPrice: {
    fontFamily: FIGMA_FONT.medium,
    color: SHOP_PRODUCT_CARD_LAYOUT.originalPriceColor,
    textDecorationLine: 'line-through',
    flexShrink: 1,
    ...androidFont,
  },
});
