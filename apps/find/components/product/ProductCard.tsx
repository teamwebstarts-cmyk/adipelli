import React, { useState } from 'react';
import { getProductPlaceholder } from '../../utils/fallbackImages';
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

import { FyngoCoinImage } from '@/components/common/FyngoCoinImage';
import HeartIcon from '@/assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '@/assets/icons/home scree/Group-Outline.svg';
import { FIGMA_FONT } from '@/theme/fonts';
import { u } from '@/utils/figmaScale';

import {
  PRODUCT_CARD_LAYOUT,
  PRODUCT_CARD_SHADOW,
  type ProductCardData,
} from './productCardAssets';

export type ProductCardProps = ProductCardData & {
  sx: number;
  variant?: 'carousel' | 'grid';
  onPress?: () => void;
  onToggleFavorite?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function ProductCard({
  sx,
  title,
  points = '0',
  badge,
  image,
  favorited = false,
  promoProductId,
  variant = 'carousel',
  onPress,
  onToggleFavorite,
  style,
  id,
}: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const fallbackId = String(id ?? title ?? '');
  const finalImage = (image && !imageError) ? image : getProductPlaceholder(fallbackId);

  const L = PRODUCT_CARD_LAYOUT;
  const pointsValue = Number(points);
  const hasAvailableCoins = Number.isFinite(pointsValue) && pointsValue > 0;
  const showCoinPill = !!promoProductId && hasAvailableCoins;
  const isGrid = variant === 'grid';
  const cardWidth = isGrid ? L.gridWidth : L.carouselWidth;
  const imageHeight = isGrid ? L.gridImageHeight : L.carouselImageHeight;

  const cWidth = u(cardWidth, sx);
  const cRadius = u(L.radius, sx);
  const cHeight = u(L.height, sx);
  const titleBlockHeight = u(L.titleLineHeight * L.titleLineCount, sx);
  const titleGap = u(L.titleGap, sx);
  const pointsRowHeight = u(L.pointsRowHeight, sx);
  const footerHeight = pointsRowHeight + titleGap + titleBlockHeight;
  const innerHeight = cHeight - u(L.padding, sx) * 2;
  const gapAfterImage = Math.max(0, innerHeight - u(imageHeight, sx) - footerHeight);

  const containerStyle: StyleProp<ViewStyle> = [
    {
      width: cWidth,
      height: cHeight,
      marginRight: isGrid ? 0 : u(L.carouselGap, sx),
      position: 'relative',
      overflow: 'visible',
    },
    style,
  ];

  const shadowStyle: StyleProp<ViewStyle> = [
    styles.shadowLayer,
    PRODUCT_CARD_SHADOW,
    {
      borderRadius: cRadius,
      top: u(10, sx),
      left: u(10, sx),
      right: u(10, sx),
      bottom: u(10, sx),
    },
  ];

  const cardStyle: StyleProp<ViewStyle> = [
    styles.card,
    {
      borderRadius: cRadius,
      padding: u(L.padding, sx),
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
  ];

  const card = (
    <View style={containerStyle}>
      <View style={shadowStyle} />
      <View style={cardStyle}>
        <View style={styles.imageWrap}>
          {finalImage ? (
            <Image
              source={finalImage}
              onError={() => {
                if (image && typeof image === 'object' && 'uri' in image && image.uri) {
                  setImageError(true);
                }
              }}
              style={{
                width: '100%',
                height: u(imageHeight, sx),
                borderRadius: u(L.imageRadius, sx),
              }}
              resizeMode="cover"
              accessibilityLabel={title}
            />
          ) : (
            <View
              style={{
                width: '100%',
                height: u(imageHeight, sx),
                borderRadius: u(L.imageRadius, sx),
                backgroundColor: '#F1F5F9',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: '#E2E8F0',
              }}
              accessibilityLabel={`${title} image unavailable`}
            >
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(28, sx),
                  color: '#94A3B8',
                  textTransform: 'uppercase',
                  ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
                }}
              >
                {title ? title.charAt(0) : ''}
              </Text>
            </View>
          )}
          {badge ? (
            <View
              style={[
                styles.badge,
                {
                  top: u(L.badgeOffset, sx),
                  right: u(L.badgeOffset, sx),
                  minWidth: u(L.badgeWidth, sx),
                  height: u(L.badgeHeight, sx),
                  borderRadius: u(L.badgeRadius, sx),
                  paddingHorizontal: u(8, sx),
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  {
                    fontSize: u(L.badgeTextSize, sx),
                    lineHeight: u(L.badgeTextSize + 2, sx),
                  },
                ]}
                numberOfLines={1}
              >
                {badge}
              </Text>
            </View>
          ) : null}
        </View>

        {/*
          Fixed footer: coin row + 2-line title slot always sit at the same Y.
          A single-line title leaves blank space on line 2 — that is intentional.
        */}
        {gapAfterImage > 0 ? <View style={{ height: gapAfterImage }} /> : null}

        <View style={[styles.pointsRow, { minHeight: pointsRowHeight }]}>
          {showCoinPill ? (
            <View style={styles.pointsLeft}>
              <FyngoCoinImage
                width={u(L.coinWidth, sx)}
                height={u(L.coinHeight, sx)}
                accessibilityLabel="Reward points coin"
              />
              <Text
                style={[
                  styles.points,
                  {
                    fontSize: u(L.pointsSize, sx),
                    lineHeight: u(L.pointsLineHeight, sx),
                    marginLeft: u(4, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                numberOfLines={1}
                ellipsizeMode="clip"
              >
                {points}
              </Text>
            </View>
          ) : (
            <View style={styles.pointsLeft} />
          )}
          <Pressable
            onPress={onToggleFavorite}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
          >
            {favorited ? (
              <HeartIcon width={u(L.heartWidth, sx)} height={u(L.heartHeight, sx)} />
            ) : (
              <HeartOutlineIcon width={u(L.heartWidth, sx)} height={u(L.heartHeight, sx)} />
            )}
          </Pressable>
        </View>

        {title ? (
          <View style={{ marginTop: titleGap, minHeight: titleBlockHeight }}>
            <Text
              style={[
                styles.title,
                {
                  fontSize: u(L.titleSize, sx),
                  lineHeight: u(L.titleLineHeight, sx),
                },
              ]}
              numberOfLines={L.titleLineCount}
              ellipsizeMode="clip"
            >
              {title}
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: titleGap, minHeight: titleBlockHeight }} />
        )}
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
    backgroundColor: PRODUCT_CARD_LAYOUT.background,
    borderWidth: PRODUCT_CARD_LAYOUT.borderWidth,
    borderColor: PRODUCT_CARD_LAYOUT.borderColor,
    zIndex: 1,
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: PRODUCT_CARD_LAYOUT.background,
    zIndex: 0,
  },
  imageWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    backgroundColor: PRODUCT_CARD_LAYOUT.badgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#ffffff',
    textTransform: 'capitalize',
    textAlign: 'center',
    // Android's default text rendering reserves extra top padding inside the
    // line box, which pushes a single-line badge string up against the top of
    // its pill. `textAlignVertical: 'center'` aligns the glyph to the line's
    // vertical midpoint instead; the pill's `justifyContent: 'center'` then
    // takes care of the rest. iOS ignores this property and centers text
    // naturally, so it's safe to apply unconditionally.
    textAlignVertical: 'center',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  pointsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  points: {
    fontFamily: FIGMA_FONT.medium,
    color: PRODUCT_CARD_LAYOUT.pointsColor,
    textTransform: 'capitalize',
  },
  title: {
    fontFamily: FIGMA_FONT.medium,
    color: PRODUCT_CARD_LAYOUT.titleColor,
    textTransform: 'capitalize',
  },
});
