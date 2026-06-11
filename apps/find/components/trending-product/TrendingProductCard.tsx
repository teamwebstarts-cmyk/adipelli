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

  const cWidth = u(L.width);
  const cHeight = u(L.height);
  const cRadius = u(L.radius);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        {
          width: cWidth,
          height: cHeight,
          marginBottom: u(L.cardGap),
          position: 'relative' as const,
          overflow: 'visible' as const,
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.shadowLayer,
          TRENDING_PRODUCT_CARD_SHADOW,
          {
            borderRadius: cRadius,
            top: u(10),
            left: u(10),
            right: u(10),
            bottom: u(10),
          },
        ]}
      />
      <View
        style={[
          styles.card,
          {
            borderRadius: cRadius,
            paddingLeft: u(L.padLeft),
          },
        ]}
      >
        <View style={{ paddingTop: u(L.imageTop), paddingBottom: u(L.imageBottom) }}>
          <View style={{ width: u(L.imageWidth), height: u(L.imageHeight) }}>
            {image ? (
              <Image
                source={image}
                style={{
                  width: u(L.imageWidth),
                  height: u(L.imageHeight),
                  borderRadius: u(L.imageRadius),
                }}
                resizeMode="cover"
              />
            ) : (
              <View
                style={{
                  width: u(L.imageWidth),
                  height: u(L.imageHeight),
                  borderRadius: u(L.imageRadius),
                  backgroundColor: '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                }}
              >
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.semibold,
                    fontSize: u(28),
                    color: '#94A3B8',
                    textTransform: 'uppercase',
                    ...androidFont,
                  }}
                >
                  {title ? title.charAt(0) : ''}
                </Text>
              </View>
            )}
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
                  zIndex: 2,
                }}
              >
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.medium,
                    fontSize: u(10),
                    color: '#ffffff',
                    textTransform: 'capitalize',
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
            paddingBottom: u(L.imageBottom),
            minWidth: 0,
            paddingRight: u(36),
            justifyContent: 'space-between',
            zIndex: 2,
          }}
        >
          <View style={{ gap: u(L.contentRowGap) }}>
            {storeName ? (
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
                  ellipsizeMode="clip"
                >
                  {storeName}
                </Text>
              </View>
            ) : null}
            {title ? (
              <Text
                style={{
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
            ) : null}
            <Text
              style={{
                fontFamily: FIGMA_FONT.regular,
                fontSize: u(L.descSize),
                lineHeight: u(L.descLineHeight),
                color: L.descColor,
                ...androidFont,
              }}
              numberOfLines={1}
              ellipsizeMode="clip"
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
                  style={{ width: u(L.pointsCoinWidth), height: u(L.pointsCoinHeight) }}
                  resizeMode="contain"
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
            zIndex: 3,
          }}
        >
          {favorited ? (
            <HeartIcon width={u(L.heartWidth)} height={u(L.heartHeight)} />
          ) : (
            <HeartOutline width={u(L.heartWidth)} height={u(L.heartHeight)} />
          )}
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: TRENDING_PRODUCT_CARD_LAYOUT.background,
    borderWidth: 1,
    borderColor: TRENDING_PRODUCT_CARD_LAYOUT.borderColor,
    zIndex: 1,
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: TRENDING_PRODUCT_CARD_LAYOUT.background,
    zIndex: 0,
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
    zIndex: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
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
