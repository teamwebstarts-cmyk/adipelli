/**
 * Store Deals product card — Store Deals screen only.
 *
 * Figma reference: Figma node 507:2374 (Store Deals card variant).
 *
 * The visual is intentionally different from the shared `ProductCard`:
 *   - "25% OFF" badge sits on the **top-left** of the image (not the
 *     top-right).
 *   - No heart icon on the image; the heart lives in the row below the
 *     image, on the right.
 *   - That same row shows the **store icon + store name** on the left
 *     (this is where the generic product card shows the coin + 0).
 *   - A new **price row** at the bottom shows the cross-through original
 *     price + the offer price on the left, a thin vertical border, and
 *     the coin value on the right. The entire row is hidden when the
 *     product has no price.
 *
 * This component lives next to `ProductCard.tsx` but is **not** used
 * from the global product grid / Home / For You — only from the Store
 * Deals tab.
 */
import React, { useState } from 'react';
import { FyngoCoinImage } from '@/components/common/FyngoCoinImage';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextLayoutEventData,
  type ViewStyle,
} from 'react-native';
import HeartIcon from '@/assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '@/assets/icons/home scree/Group-Outline.svg';
import StoreBadgeIcon from '@/assets/icons/trending-product/store-icon.svg';
import { FIGMA_FONT } from '@/theme/fonts';
import { u } from '@/utils/figmaScale';
import { getProductPlaceholder } from '@/utils/fallbackImages';

import {
  PRODUCT_CARD_LAYOUT,
  PRODUCT_CARD_SHADOW,
} from './productCardAssets';

/** Layout tokens specific to the Store Deals card variant. */
export const STORE_DEAL_PRODUCT_CARD_LAYOUT = {
  width: PRODUCT_CARD_LAYOUT.carouselWidth,
  // Card uses `position: 'absolute'` on the inner content layer so the
  // outer container is what defines the visible card bounds. Anything
  // not consumed by the stacked content becomes bottom whitespace
  // because the inner content is anchored to the top. The previous
  // bump to 220 was too tall and left a visible empty band under the
  // price row. 195 fits the actual content (image + store row +
  // title + divider + price row + paddings) with a tight 7px buffer
  // and the price row sitting at the bottom of the card so the
  // divider line is fully visible without clipping.
  height: 195,
  radius: PRODUCT_CARD_LAYOUT.radius,
  padding: PRODUCT_CARD_LAYOUT.padding,
  background: PRODUCT_CARD_LAYOUT.background,
  borderWidth: PRODUCT_CARD_LAYOUT.borderWidth,
  borderColor: PRODUCT_CARD_LAYOUT.borderColor,
  imageHeight: PRODUCT_CARD_LAYOUT.carouselImageHeight,
  imageRadius: PRODUCT_CARD_LAYOUT.imageRadius,
  // Badge lives on the top-left of the image (Figma spec).
  badgeWidth: 64.31,
  badgeHeight: 22,
  badgeRadius: 100,
  badgeBg: '#ff5b0d',
  badgeTextSize: 10,
  badgeOffset: 6,
  // Store icon + name row.
  storeIconSize: 12,
  storeNameSize: 12,
  storeNameColor: '#1f2937',
  storeNameLineHeight: 14,
  storeRowGap: 6,
  titleMarginTop: 6,
  // Price row.
  priceOfferSize: 14,
  priceOfferLineHeight: 17,
  priceOfferColor: '#1f2937',
  priceOriginalSize: 11,
  priceOriginalColor: '#9ca3af',
  priceOriginalLineHeight: 14,
  // Top divider line above the price row. The divider shares the same
  // colour as the card's outline (`#ffe6d5`) so the line visually
  // merges with the card's left/right borders and reads as one
  // continuous outline — the price row sits inside the card like a
  // compartment separated by a soft divider.
  priceTopBorderColor: '#ffe6d5',
  priceTopBorderWidth: 1,
  heartWidth: 18,
  heartHeight: 14.83,
  coinWidth: 18,
  coinHeight: 14.83,
  pointsSize: 12,
  pointsColor: '#1f2937',
  // Title row.
  titleSize: PRODUCT_CARD_LAYOUT.titleSize,
  titleLineHeight: PRODUCT_CARD_LAYOUT.titleLineHeight,
  titleColor: PRODUCT_CARD_LAYOUT.titleColor,
  carouselGap: PRODUCT_CARD_LAYOUT.carouselGap,
} as const;

export type StoreDealProductCardData = {
  id: string;
  title: string;
  badge?: string;
  image?: ImageSourcePropType;
  favorited: boolean;
  storeName: string;
  /**
   * Underlying store id — kept on the data so consumers can navigate
   * to the store from a press handler without parsing the composite id.
   */
  storeId?: string;
  /** Slug or Mongo id for favorites toggle — not the composite carousel id. */
  productId?: string;
  /** Original (pre-deal) price. When omitted/null the price row is hidden. */
  originalPrice?: number | null;
  /** Discounted (deal) price. When omitted/null the price row is hidden. */
  dealPrice?: number | null;
  /**
   * Reward coin value shown on the right of the price row. Only
   * rendered when the row is also a promotional product
   * (`promoProductId` is set). For non-promo rows the coin icon and
   * this value are both hidden — the value is never leaked to a
   * non-promo card.
   */
  points?: string;
  /**
   * ObjectId of the PromoProduct — single source of truth for "is this
   * row a promo". When set, the coin icon and `points` are rendered
   * inside the price pill; when undefined, the coin UI is omitted.
   */
  promoProductId?: string;
};

export type StoreDealProductCardProps = StoreDealProductCardData & {
  sx: number;
  onPress?: () => void;
  onToggleFavorite?: () => void;
  style?: StyleProp<ViewStyle>;
};

function formatPrice(value: number | null | undefined): string | undefined {
  if (value === null || value === undefined) return undefined;
  const num = Number(value);
  if (!Number.isFinite(num)) return undefined;
  return `$${num.toFixed(2)}`;
}

/** Rough width estimate — hide strikethrough before the deal price ellipsizes. */
function estimatePriceTextsWidth(
  offer: string,
  original: string,
  sx: number,
): number {
  return (
    offer.length * u(8.2, sx) +
    u(6, sx) +
    original.length * u(6.8, sx)
  );
}

export function StoreDealProductCard({
  sx,
  title,
  badge,
  image,
  favorited = false,
  storeName,
  originalPrice,
  dealPrice,
  points = '0',
  promoProductId,
  onPress,
  onToggleFavorite,
  style,
  id,
}: StoreDealProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const fallbackId = String(id ?? title ?? '');
  const finalImage = (image && !imageError) ? image : getProductPlaceholder(fallbackId);

  const L = STORE_DEAL_PRODUCT_CARD_LAYOUT;
  const [titleFits, setTitleFits] = React.useState(true);
  const handleTitleLayout = React.useCallback(
    (event: NativeSyntheticEvent<TextLayoutEventData>) => {
      // `lines.length > 1` means React Native had to wrap onto a
      // second line to fit the text. The component renders with
      // `numberOfLines={1}`, so anything beyond the first line is
      // considered "too long" — the spec is to hide the title
      // entirely rather than ellipsize. We only flip the state when
      // the value actually changes so the render stays cheap.
      const overflow = event.nativeEvent.lines.length > 1;
      setTitleFits((prev) => (prev === !overflow ? prev : !overflow));
    },
    [],
  );
  // Same hide-on-overflow treatment as the title: the store name
  // also renders with `numberOfLines={1}` and the spec is to hide it
  // entirely when it doesn't fit, never show a trailing "…".
  const [storeNameFits, setStoreNameFits] = React.useState(true);
  const handleStoreNameLayout = React.useCallback(
    (event: NativeSyntheticEvent<TextLayoutEventData>) => {
      const overflow = event.nativeEvent.lines.length > 1;
      setStoreNameFits((prev) => (prev === !overflow ? prev : !overflow));
    },
    [],
  );

  const cWidth = u(L.width, sx);
  const cHeight = u(L.height, sx);
  const cRadius = u(L.radius, sx);

  const containerStyle: StyleProp<ViewStyle> = [
    {
      width: cWidth,
      height: cHeight,
      // Match the spacing used by the shared `ProductCard` so the
      // Store Deals rows line up visually with the rest of the app.
      marginRight: u(L.carouselGap, sx),
      position: 'relative',
      overflow: 'visible',
    },
    style,
  ];

  const shadowStyle = [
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

  const cardStyle = [
    styles.card,
    {
      borderRadius: cRadius,
      padding: u(L.padding, sx),
      flexDirection: 'column' as const,
    },
  ];

  const offerText = formatPrice(dealPrice);
  const originalText = formatPrice(originalPrice);
  const hasPrice =
    (offerText !== undefined || originalText !== undefined) &&
    // Only show the row when at least the offer price is present.
    offerText !== undefined;
  // Coin UI is only rendered for promotional products **with an
  // available coin balance**. The `promoProductId` is the canonical
  // "is this a promo" signal, and a positive numeric `points`
  // value is the "are there coins available" signal. If either is
  // missing — including the legacy `0` placeholder emitted by some
  // mappers — the coin pill and the vertical divider between the
  // price and the coin are both hidden so the row reads as a plain
  // price row (offer + original strikethrough, no orphan icon).
  const pointsValue = Number(points);
  const hasAvailableCoins = Number.isFinite(pointsValue) && pointsValue > 0;
  const showCoinPill = !!promoProductId && hasAvailableCoins;

  const [showOriginalPrice, setShowOriginalPrice] = React.useState(true);
  React.useEffect(() => {
    setShowOriginalPrice(!!originalText);
  }, [offerText, originalText, showCoinPill, points]);

  const handlePriceGroupLayout = React.useCallback(
    (event: LayoutChangeEvent) => {
      if (!originalText || !offerText) {
        setShowOriginalPrice(false);
        return;
      }
      const available = event.nativeEvent.layout.width;
      const fits = estimatePriceTextsWidth(offerText, originalText, sx) <= available + 1;
      setShowOriginalPrice((prev) => (prev === fits ? prev : fits));
    },
    [offerText, originalText, sx],
  );

  const displayTitle = titleFits && title ? title : '';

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
                height: u(L.imageHeight, sx),
                borderRadius: u(L.imageRadius, sx),
              }}
              resizeMode="cover"
              accessibilityLabel={title}
            />
          ) : (
            <View
              style={{
                width: '100%',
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
          {badge ? (
            <View
              style={[
                styles.badge,
                {
                  top: u(L.badgeOffset, sx),
                  left: u(L.badgeOffset, sx),
                  width: u(L.badgeWidth, sx),
                  height: u(L.badgeHeight, sx),
                  borderRadius: u(L.badgeRadius, sx),
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { fontSize: u(L.badgeTextSize, sx) },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                numberOfLines={1}
              >
                {badge}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Store icon + name on the left, heart on the right. The
            store name hides entirely (no "…" at the end) when it
            would need to truncate to fit on a single line — the
            spec is "show the name if it fits, hide it if it
            doesn't". The store icon is always shown so the row
            keeps its visual structure even when the name is hidden. */}
        <View style={[styles.storeRow, { marginTop: u(L.storeRowGap, sx) }]}>
          <View style={styles.storeLeft}>
            <StoreBadgeIcon
              width={u(L.storeIconSize, sx)}
              height={u(L.storeIconSize, sx)}
              accessibilityLabel=""
            />
            {storeNameFits && storeName ? (
              <Text
                style={[
                  styles.storeName,
                  {
                    fontSize: u(L.storeNameSize, sx),
                    lineHeight: u(L.storeNameLineHeight, sx),
                    marginLeft: u(4, sx),
                  },
                ]}
                numberOfLines={1}
                ellipsizeMode="clip"
                onTextLayout={handleStoreNameLayout}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {storeName}
              </Text>
            ) : null}
          </View>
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

        <Text
          style={[
            styles.title,
            {
              fontSize: u(L.titleSize, sx),
              lineHeight: u(L.titleLineHeight, sx),
              marginTop: u(L.titleMarginTop, sx),
              minHeight: u(L.titleLineHeight, sx),
              ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
            },
          ]}
          numberOfLines={1}
          ellipsizeMode="clip"
          onTextLayout={title ? handleTitleLayout : undefined}
        >
          {displayTitle}
        </Text>

        {hasPrice ? (
          <View
            style={[
              styles.priceRowContainer,
              {
                marginTop: 'auto',
                marginLeft: -u(L.padding, sx),
                marginRight: -u(L.padding, sx),
                paddingLeft: u(L.padding, sx),
                paddingRight: u(L.padding, sx),
              },
            ]}
          >
            <View
              style={[
                styles.priceDividerLine,
                {
                  height: u(L.priceTopBorderWidth, sx),
                  backgroundColor: L.priceTopBorderColor,
                  left: -u(L.borderWidth, sx),
                  right: -u(L.borderWidth, sx),
                },
              ]}
            />
            <View style={styles.priceRow}>
              <View
                style={[
                  styles.priceGroup,
                  {
                    paddingTop: u(6, sx),
                    paddingBottom: u(6, sx),
                  },
                ]}
                onLayout={handlePriceGroupLayout}
              >
                <Text
                  style={[
                    styles.priceOffer,
                    {
                      fontSize: u(L.priceOfferSize, sx),
                      lineHeight: u(L.priceOfferLineHeight, sx),
                    },
                  ]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  numberOfLines={1}
                  ellipsizeMode="clip"
                >
                  {offerText}
                </Text>
                {showOriginalPrice && originalText ? (
                  <Text
                    style={[
                      styles.priceOriginal,
                      {
                        fontSize: u(L.priceOriginalSize, sx),
                        lineHeight: u(L.priceOriginalLineHeight, sx),
                        marginLeft: u(6, sx),
                      },
                    ]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                    numberOfLines={1}
                  >
                    {originalText}
                  </Text>
                ) : null}
              </View>
              {showCoinPill ? (
                <View
                  style={[
                    styles.coinColumn,
                    {
                      borderLeftColor: L.priceTopBorderColor,
                      paddingHorizontal: u(8, sx),
                    },
                  ]}
                >
                  <View style={styles.coinPill}>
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
                          marginLeft: u(4, sx),
                        },
                      ]}
                      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                      numberOfLines={1}
                    >
                      {points}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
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
    backgroundColor: STORE_DEAL_PRODUCT_CARD_LAYOUT.background,
    borderWidth: STORE_DEAL_PRODUCT_CARD_LAYOUT.borderWidth,
    borderColor: STORE_DEAL_PRODUCT_CARD_LAYOUT.borderColor,
    zIndex: 1,
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: STORE_DEAL_PRODUCT_CARD_LAYOUT.background,
    zIndex: 0,
  },
  imageWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    backgroundColor: STORE_DEAL_PRODUCT_CARD_LAYOUT.badgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
    textTransform: 'uppercase',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  storeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  storeName: {
    fontFamily: FIGMA_FONT.medium,
    color: STORE_DEAL_PRODUCT_CARD_LAYOUT.storeNameColor,
    flexShrink: 1,
  },
  title: {
    fontFamily: FIGMA_FONT.medium,
    color: STORE_DEAL_PRODUCT_CARD_LAYOUT.titleColor,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
  },
  priceRowContainer: {
    backgroundColor: 'transparent',
    position: 'relative',
    alignSelf: 'stretch',
  },
  priceDividerLine: {
    position: 'absolute',
    top: 0,
  },
  coinColumn: {
    borderLeftWidth: STORE_DEAL_PRODUCT_CARD_LAYOUT.priceTopBorderWidth,
    alignSelf: 'stretch',
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceGroup: {
    // Holds the offer + original (strikethrough) prices. Takes the
    // full width of the row minus the coin pill, and aligns its
    // content (the two prices) to the LEFT inside that space, so
    // the offer price starts at the card content edge instead of
    // being centered under the title.
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    // `minWidth: 0` is required for the inner `Text` to actually
    // shrink and ellipsize inside a flex row. Without it the
    // intrinsic text width wins and the strikethrough price can be
    // pushed off the right edge, overlapping the coin pill.
    minWidth: 0,
  },
  priceOffer: {
    fontFamily: FIGMA_FONT.semibold,
    color: STORE_DEAL_PRODUCT_CARD_LAYOUT.priceOfferColor,
    flexShrink: 0,
  },
  priceOriginal: {
    fontFamily: FIGMA_FONT.regular,
    color: STORE_DEAL_PRODUCT_CARD_LAYOUT.priceOriginalColor,
    textDecorationLine: 'line-through',
    flexShrink: 0,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  points: {
    fontFamily: FIGMA_FONT.medium,
    color: STORE_DEAL_PRODUCT_CARD_LAYOUT.pointsColor,
  },
});
