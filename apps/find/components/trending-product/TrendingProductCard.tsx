import React, { useState } from 'react';
import { getProductPlaceholder } from '../../utils/fallbackImages';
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
import { FyngoCoinImage } from '@/components/common/FyngoCoinImage';

import {
  TRENDING_PRODUCT_CARD_ICONS,
  TRENDING_PRODUCT_CARD_LAYOUT,
  TRENDING_PRODUCT_CARD_SHADOW,
  type TrendingProductCardData,
} from './trendingProductCardAssets';

type Props = TrendingProductCardData & {
  u: (n: number) => number;
  /** @deprecated Uses canonical FyngoCoinImage; kept for call-site compat. */
  coinImage?: ImageSourcePropType;
  onToggleFavorite?: () => void;
  onPress?: () => void;
  disabled?: boolean;
};

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

function toSentenceCase(str: string): string {
  if (!str) return '';
  const trimmed = str.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

function parseMoneyString(str?: string): number | null {
  if (!str) return null;
  const cleaned = str.replace(/[$,]/g, '').trim();
  const val = parseFloat(cleaned);
  return isNaN(val) ? null : val;
}

function formatPriceValue(priceStr?: string): string | undefined {
  if (!priceStr) return undefined;
  const num = parseMoneyString(priceStr);
  if (num !== null && num <= 0) return undefined;
  if (num === null) return priceStr;

  const prefixMatch = priceStr.match(/^[^0-9.]+/);
  const prefix = prefixMatch ? prefixMatch[0].trim() : '$';

  if (num < 1000) {
    return priceStr;
  }

  try {
    if (num < 10000) {
      const formatted = new Intl.NumberFormat('en-US', {
        maximumFractionDigits: 0,
      }).format(num);
      return `${prefix}${formatted}`;
    }

    const formatted = new Intl.NumberFormat('en-US', {
      notation: 'compact',
      compactDisplay: 'short',
      maximumFractionDigits: 0,
    }).format(num);
    return `${prefix}${formatted}`;
  } catch (e) {
    if (num < 10000) {
      return `${prefix}${Math.round(num).toLocaleString('en-US')}`;
    }
    if (num < 1000000) {
      return `${prefix}${Math.round(num / 1000)}K`;
    }
    return `${prefix}${(num / 1000000).toFixed(1)}M`;
  }
}

function parsePointsString(str?: string): number | null {
  if (!str) return null;
  const cleaned = str.replace(/[,]/g, '').trim();
  const val = parseFloat(cleaned);
  return isNaN(val) ? null : val;
}

function formatPointsValue(pointsStr?: string): string | undefined {
  if (!pointsStr) return undefined;
  const num = parsePointsString(pointsStr);
  if (num === null) return pointsStr;

  if (num < 10000) {
    return pointsStr;
  }

  try {
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      compactDisplay: 'short',
      maximumFractionDigits: 1,
    }).format(num);
  } catch (e) {
    if (num < 1000000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return `${(num / 1000000).toFixed(1)}M`;
  }
}

export function TrendingProductCard({
  u,
  coinImage: _coinImage,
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
  promoProductId,
  id,
  disabled,
}: Props) {
  const [imageError, setImageError] = useState(false);
  const fallbackId = String(id ?? title ?? '');
  const finalImage = (image && !imageError) ? image : getProductPlaceholder(fallbackId);

  const L = TRENDING_PRODUCT_CARD_LAYOUT;
  const StoreIcon = TRENDING_PRODUCT_CARD_ICONS.store;
  const HeartIcon = TRENDING_PRODUCT_CARD_ICONS.heart;
  const HeartOutline = TRENDING_PRODUCT_CARD_ICONS.heartOutline;

  const cWidth = u(L.width);
  const cHeight = u(L.height);
  const cRadius = u(L.radius);

  const formattedPrice = React.useMemo(() => formatPriceValue(price), [price]);
  const formattedOriginalPrice = React.useMemo(() => formatPriceValue(originalPrice), [originalPrice]);
  // Coin UI is only shown for active promos **with an available coin
  // balance**. `promoProductId` is the canonical "is this a promo"
  // signal: it is set on rows that were built from a promo feed and
  // is undefined for everything else (favorites, search,
  // store-detail product lists, etc.). A positive numeric `points`
  // value is the "are there coins available" signal — the legacy
  // `0` placeholder emitted by some mappers is treated as "no
  // coins" so the coin row stays hidden for those rows.
  const pointsValue = Number(points);
  const hasAvailableCoins = Number.isFinite(pointsValue) && pointsValue > 0;
  const showCoinRow = !!promoProductId && hasAvailableCoins;
  // While `showCoinRow` is false, ignore the (potentially mock) points
  // value so the coin image and "0" placeholder never render.
  const formattedPoints = React.useMemo(
    () => (showCoinRow ? formatPointsValue(points) : undefined),
    [points, showCoinRow],
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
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
            {finalImage ? (
              <Image
                source={finalImage}
                onError={() => {
                  if (image && typeof image === 'object' && 'uri' in image && image.uri) {
                    setImageError(true);
                  }
                }}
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
                  backgroundColor: '#FFF1E7',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#FFE6D5',
                }}
              >
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.semibold,
                    fontSize: u(28),
                    color: '#FE5200',
                    textTransform: 'uppercase',
                    ...androidFont,
                  }}
                >
                  {title ? title.trim().charAt(0) : ''}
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
            justifyContent: 'center',
            gap: u(L.contentToPriceGap),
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
                  ...androidFont,
                }}
                numberOfLines={1}
                ellipsizeMode="clip"
              >
                {toSentenceCase(title)}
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
                paddingRight: showCoinRow ? u(70) : u(L.heartRight + L.heartWidth),
              },
            ]}
          >
            <View style={styles.priceRow}>
              {formattedPrice ? (
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.semibold,
                    fontSize: u(L.priceSize),
                    lineHeight: u(L.priceLineHeight),
                    color: '#000000',
                    ...androidFont,
                  }}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {formattedPrice}
                </Text>
              ) : null}
              {formattedOriginalPrice ? (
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
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {formattedOriginalPrice}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        {formattedPoints ? (
          <View
            style={[
              styles.pointsRow,
              {
                position: 'absolute',
                right: u(L.heartRight),
                bottom: u(L.imageBottom),
                zIndex: 3,
              },
            ]}
          >
            <FyngoCoinImage width={u(L.heartWidth)} height={u(L.heartHeight)} />
            <Text
              style={{
                marginLeft: u(L.pointsCoinTextGap),
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(L.pointsSize),
                lineHeight: u(L.pointsSize),
                color: '#000000',
                ...androidFont,
              }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {formattedPoints}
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
    width: '100%',
    justifyContent: 'space-between',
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
  },
});
