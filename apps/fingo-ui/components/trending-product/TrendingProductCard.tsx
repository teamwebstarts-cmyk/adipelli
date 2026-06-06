import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  TRENDING_PRODUCT_CARD_ICONS,
  TRENDING_PRODUCT_CARD_LAYOUT,
  TRENDING_PRODUCT_CARD_SHADOW,
  type TrendingProductCardData,
} from './trendingProductCardAssets';

type Props = TrendingProductCardData & {
  u: (n: number) => number;
  coinImage: ImageSourcePropType;
  onToggleFavorite?: () => void;
  onPress?: () => void;
};

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export function TrendingProductCard({
  u,
  coinImage,
  title,
  description,
  storeName,
  image,
  discountBadge,
  price,
  originalPrice,
  points,
  favorited = false,
  onToggleFavorite,
  onPress,
}: Props) {
  const L = TRENDING_PRODUCT_CARD_LAYOUT;
  const StoreIcon = TRENDING_PRODUCT_CARD_ICONS.store;
  const HeartIcon = TRENDING_PRODUCT_CARD_ICONS.heart;
  const HeartOutline = TRENDING_PRODUCT_CARD_ICONS.heartOutline;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.card,
        TRENDING_PRODUCT_CARD_SHADOW,
        {
          width: u(L.width),
          height: u(L.height),
          borderRadius: u(L.radius),
          marginBottom: u(L.cardGap),
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      <Image
        source={image}
        style={{
          position: 'absolute',
          left: u(L.padLeft),
          top: u(L.imageTop),
          width: u(L.imageWidth),
          height: u(L.imageHeight),
          borderRadius: u(L.imageRadius),
        }}
        resizeMode="cover"
        accessibilityLabel={title}
      />

      {discountBadge ? (
        <View
          style={{
            position: 'absolute',
            left: u(L.padLeft + L.badgeOffsetLeft),
            top: u(L.imageTop + L.badgeOffsetTop),
            width: u(L.badgeWidth),
            height: u(L.badgeHeight),
            borderRadius: u(L.badgeRadius),
            backgroundColor: L.badgeBg,
            borderWidth: 0.5,
            borderColor: L.badgeBorder,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(10),
              color: '#ffffff',
              textTransform: 'capitalize',
              lineHeight: u(14),
              ...androidFont,
            }}
          >
            {discountBadge}
          </Text>
        </View>
      ) : null}

      <Pressable
        onPress={onToggleFavorite}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
        style={{
          position: 'absolute',
          right: u(L.heartRight),
          top: u(L.heartTop),
        }}
      >
        {favorited ? (
          <HeartIcon width={u(L.heartWidth)} height={u(L.heartHeight)} />
        ) : (
          <HeartOutline width={u(L.heartWidth)} height={u(L.heartHeight)} />
        )}
      </Pressable>

      {/* Store icon — Figma left 156.75 */}
      <View
        style={{
          position: 'absolute',
          left: u(L.storeIconLeft),
          top: u(L.storeRowTop + 1),
        }}
      >
        <StoreIcon width={u(L.storeIconWidth)} height={u(L.storeIconHeight)} />
      </View>

      {/* Store name — Figma left 172, top 577.2 */}
      <Text
        style={{
          position: 'absolute',
          left: u(L.storeNameLeft),
          top: u(L.storeRowTop),
          width: u(L.storeNameWidth),
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.storeNameSize),
          lineHeight: u(L.storeNameLineHeight),
          color: L.storeNameColor,
          textTransform: 'capitalize',
          ...androidFont,
        }}
        numberOfLines={1}
        ellipsizeMode="clip"
      >
        {storeName}
      </Text>

      {/* Product title — Figma left 156.72, top 594.52 */}
      <Text
        style={{
          position: 'absolute',
          left: u(L.contentLeft),
          top: u(L.titleTop),
          width: u(L.titleWidth),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textTransform: 'capitalize',
          ...androidFont,
        }}
        numberOfLines={1}
        ellipsizeMode="clip"
      >
        {title}
      </Text>

      {/* Description — Figma left 156.72, top 616.65 */}
      <Text
        style={{
          position: 'absolute',
          left: u(L.contentLeft),
          top: u(L.descTop),
          width: u(L.descWidth),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.descSize),
          lineHeight: u(L.descLineHeight),
          color: L.descColor,
          ...androidFont,
        }}
        numberOfLines={2}
      >
        {description}
      </Text>

      {/* Price & original price row — Figma left 156.72, top 639.06 */}
      <View
        style={{
          position: 'absolute',
          left: u(L.contentLeft),
          top: u(L.priceTop),
          flexDirection: 'row',
          alignItems: 'baseline',
        }}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.priceSize),
            lineHeight: u(L.priceLineHeight),
            color: '#000000',
            ...androidFont,
          }}
        >
          {price}
        </Text>
        {originalPrice ? (
          <Text
            style={{
              marginLeft: u(8),
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.strikeSize),
              lineHeight: u(L.strikeLineHeight),
              color: L.strikeColor,
              textDecorationLine: 'line-through',
              ...androidFont,
            }}
          >
            {originalPrice}
          </Text>
        ) : null}
      </View>

      {points ? (
        <View
          style={{
            position: 'absolute',
            right: u(L.pointsRight),
            bottom: u(L.pointsBottom),
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <Image
            source={coinImage}
            style={{ width: u(L.coinSize), height: u(L.coinSize) }}
            resizeMode="contain"
            accessibilityLabel="Reward points"
          />
          <Text
            style={{
              marginLeft: u(4),
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.pointsSize),
              color: '#000000',
              lineHeight: u(16),
              ...androidFont,
            }}
          >
            {points}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: TRENDING_PRODUCT_CARD_LAYOUT.background,
    borderWidth: 1,
    borderColor: TRENDING_PRODUCT_CARD_LAYOUT.borderColor,
    overflow: 'hidden',
  },
});
