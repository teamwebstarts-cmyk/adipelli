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
  id,
}: ShopProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const fallbackId = String(id ?? title ?? '');
  const finalImage = (image && !imageError) ? image : getProductPlaceholder(fallbackId);

  const L = SHOP_PRODUCT_CARD_LAYOUT;

  const formattedPrice = React.useMemo(() => formatPriceValue(price), [price]);
  const formattedOriginalPrice = React.useMemo(() => formatPriceValue(originalPrice), [originalPrice]);

  const cWidth = u(L.width, sx);
  const cHeight = u(L.height, sx);
  const cRadius = u(L.radius, sx);

  const containerStyle: StyleProp<ViewStyle> = [
    {
      width: cWidth,
      height: cHeight,
      position: 'relative',
      overflow: 'visible',
    },
    style,
  ];

  const shadowStyle = [
    styles.shadowLayer,
    SHOP_PRODUCT_CARD_SHADOW,
    {
      borderRadius: cRadius,
      top: u(10, sx),
      left: u(10, sx),
      right: u(10, sx),
      bottom: u(10, sx),
    },
  ];

  const cardStyle = [
    styles.card,
    {
      borderRadius: cRadius,
      padding: u(L.padding, sx),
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
                width: u(L.imageWidth, sx),
                height: u(L.imageHeight, sx),
                borderRadius: u(L.imageRadius, sx),
              }}
              resizeMode="cover"
              accessibilityLabel={title}
            />
          ) : (
            <View
              style={{
                width: u(L.imageWidth, sx),
                height: u(L.imageHeight, sx),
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
          ellipsizeMode="clip"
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
          ellipsizeMode="clip"
        >
          {title}
        </Text>

        {(formattedPrice || formattedOriginalPrice) ? (
          <View
            style={[
              styles.priceRow,
              { marginTop: u(L.titleToPriceGap, sx) },
            ]}
          >
            {formattedPrice ? (
              <Text
                style={[
                  styles.price,
                  {
                    fontSize: u(L.priceSize, sx),
                    lineHeight: u(L.priceLineHeight, sx),
                  },
                ]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {formattedPrice}
              </Text>
            ) : null}
            {formattedOriginalPrice ? (
              <Text
                style={[
                  styles.originalPrice,
                  {
                    fontSize: u(L.originalPriceSize, sx),
                    lineHeight: u(L.originalPriceLineHeight, sx),
                    marginLeft: u(L.priceToStrikeGap, sx),
                  },
                ]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {formattedOriginalPrice}
              </Text>
            ) : null}
          </View>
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: SHOP_PRODUCT_CARD_LAYOUT.background,
    borderWidth: SHOP_PRODUCT_CARD_LAYOUT.borderWidth,
    borderColor: SHOP_PRODUCT_CARD_LAYOUT.borderColor,
    zIndex: 1,
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: SHOP_PRODUCT_CARD_LAYOUT.background,
    zIndex: 0,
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
    zIndex: 2,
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
    alignItems: 'baseline',
    flexWrap: 'nowrap',
    zIndex: 2,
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
