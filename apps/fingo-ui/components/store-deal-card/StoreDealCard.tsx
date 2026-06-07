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
  STORE_DEAL_CARD_ICONS,
  STORE_DEAL_CARD_LAYOUT,
  STORE_DEAL_CARD_SHADOW,
  type StoreDealCardData,
} from './storeDealCardAssets';

type Props = StoreDealCardData & {
  u: (n: number) => number;
  coinImage: ImageSourcePropType;
  onToggleFavorite?: () => void;
  onPress?: () => void;
};

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export function StoreDealCard({
  u,
  coinImage,
  title,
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
  const L = STORE_DEAL_CARD_LAYOUT;
  const StoreIcon = STORE_DEAL_CARD_ICONS.store;
  const HeartIcon = STORE_DEAL_CARD_ICONS.heart;
  const HeartOutline = STORE_DEAL_CARD_ICONS.heartOutline;
  const showPoints = Boolean(points);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.card,
        STORE_DEAL_CARD_SHADOW,
        {
          width: u(L.width),
          height: u(L.height),
          borderRadius: u(L.radius),
          marginRight: u(L.carouselGap),
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      <View style={{ paddingHorizontal: u(L.padX), paddingTop: u(L.imageTop) }}>
        <View
          style={{
            width: u(L.imageWidth),
            height: u(L.imageHeight),
            borderRadius: u(L.imageRadius),
            overflow: 'hidden',
          }}
        >
          <Image
            source={image}
            style={{
              width: u(L.imageWidth),
              height: u(L.imageHeight),
            }}
            resizeMode="cover"
            accessibilityLabel={title}
          />

          {discountBadge ? (
            <View
              style={{
                position: 'absolute',
                left: u(L.badgeLeft - L.padX),
                top: u(L.badgeTop - L.imageTop),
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
                  fontSize: u(L.badgeTextSize),
                  lineHeight: u(L.badgeTextSize),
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
          paddingHorizontal: u(L.padX),
          marginTop: u(L.contentTopGap),
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: u(L.storeRowMinHeight),
          }}
        >
          <View style={[styles.storeRow, { flex: 1, minWidth: 0, marginRight: u(6) }]}>
            <View style={styles.iconBox}>
              <StoreIcon width={u(L.storeIconWidth)} height={u(L.storeIconHeight)} />
            </View>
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

          <Pressable
            onPress={onToggleFavorite}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
            style={styles.iconBox}
          >
            {favorited ? (
              <HeartIcon width={u(L.heartWidth)} height={u(L.heartHeight)} />
            ) : (
              <HeartOutline width={u(L.heartWidth)} height={u(L.heartHeight)} />
            )}
          </Pressable>
        </View>

        <View
          style={{
            marginTop: u(L.titleMarginTop),
            height: u(L.titleLineHeight),
            overflow: 'hidden',
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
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
        </View>
      </View>

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: u(L.footerTop),
          height: u(L.footerHeight),
          borderTopWidth: 1,
          borderTopColor: L.dividerColor,
          flexDirection: 'row',
        }}
      >
        <View
          style={{
            width: u(showPoints ? L.footerPriceWidth : L.width),
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: u(L.padX),
            paddingRight: u(showPoints ? 8 : L.padX),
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

        {showPoints ? (
          <>
            <View
              style={{
                width: 1,
                height: '100%',
                backgroundColor: L.dividerColor,
              }}
            />

            <View
              style={{
                width: u(L.footerPointsWidth - 1),
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'flex-end',
                paddingRight: u(L.padX),
              }}
            >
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
                  textTransform: 'capitalize',
                  ...androidFont,
                }}
              >
                {points}
              </Text>
            </View>
          </>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: STORE_DEAL_CARD_LAYOUT.background,
    borderWidth: 1,
    borderColor: STORE_DEAL_CARD_LAYOUT.borderColor,
    overflow: 'hidden',
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
