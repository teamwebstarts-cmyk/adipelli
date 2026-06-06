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
          paddingLeft: u(L.padLeft),
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      <View
        style={{
          paddingTop: u(L.imageTop),
          paddingBottom: u(L.imageBottom),
        }}
      >
        <View style={{ width: u(L.imageWidth), height: u(L.imageHeight) }}>
          <Image
            source={image}
            style={{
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
                left: u(L.badgeOffsetLeft),
                top: u(L.badgeOffsetTop),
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
                  lineHeight: u(10),
                  ...androidFont,
                }}
              >
                {discountBadge}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View
        style={{
          flex: 1,
          marginLeft: u(L.imageToContentGap),
          paddingTop: u(L.imageTop),
          height: u(L.imageHeight),
          minWidth: 0,
          paddingRight: u(8),
          justifyContent: 'space-between',
        }}
      >
        <View style={{ gap: u(L.contentRowGap) }}>
          <View style={styles.storeRow}>
            <StoreIcon width={u(L.storeIconWidth)} height={u(L.storeIconHeight)} />
            <Text
              style={{
                marginLeft: u(L.storeIconGap),
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(L.storeNameSize),
                lineHeight: u(L.storeNameLineHeight),
                color: L.storeNameColor,
                textTransform: 'capitalize',
                flexShrink: 1,
                ...androidFont,
              }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {storeName}
            </Text>
          </View>

          <Text
            style={{
              width: u(L.titleWidth),
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.titleSize),
              lineHeight: u(L.titleLineHeight),
              color: L.titleColor,
              textTransform: 'capitalize',
              ...androidFont,
            }}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {title}
          </Text>

          <Text
            style={{
              width: u(L.descWidth),
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.descSize),
              lineHeight: u(L.descLineHeight),
              color: L.descColor,
              ...androidFont,
            }}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {description}
          </Text>
        </View>

        <View
          style={[
            styles.bottomRow,
            {
              minHeight: u(L.bottomRowMinHeight),
              paddingRight: u(L.heartRight + L.heartWidth - 8),
            },
          ]}
        >
          <View style={styles.priceRow}>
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
                  marginLeft: u(L.strikeGap),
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
            <View style={styles.pointsRow}>
              <Image
                source={coinImage}
                style={{
                  width: u(L.pointsCoinWidth),
                  height: u(L.pointsCoinHeight),
                }}
                resizeMode="contain"
                accessibilityLabel="Reward points"
              />
              <Text
                style={{
                  marginLeft: u(L.pointsCoinTextGap),
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(L.pointsSize),
                  lineHeight: u(L.pointsLineHeight),
                  color: '#000000',
                  ...androidFont,
                }}
              >
                {points}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: TRENDING_PRODUCT_CARD_LAYOUT.background,
    borderWidth: 1,
    borderColor: TRENDING_PRODUCT_CARD_LAYOUT.borderColor,
    overflow: 'hidden',
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    minWidth: 0,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    marginLeft: 8,
  },
});
