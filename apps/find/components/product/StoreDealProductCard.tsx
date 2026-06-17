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
import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { REWARDS_IMAGES } from '@/screens/Rewards/shared/rewardsSharedAssets';
import HeartIcon from '@/assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '@/assets/icons/home scree/Group-Outline.svg';
import StoreBadgeIcon from '@/assets/icons/trending-product/store-icon.svg';
import { FIGMA_FONT } from '@/theme/fonts';
import { u } from '@/utils/figmaScale';

import {
  PRODUCT_CARD_LAYOUT,
  PRODUCT_CARD_SHADOW,
} from './productCardAssets';

/** Layout tokens specific to the Store Deals card variant. */
export const STORE_DEAL_PRODUCT_CARD_LAYOUT = {
  width: PRODUCT_CARD_LAYOUT.carouselWidth,
  height: 190,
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
  // Price row.
  priceOfferSize: 14,
  priceOfferLineHeight: 17,
  priceOfferColor: '#1f2937',
  priceOriginalSize: 11,
  priceOriginalColor: '#9ca3af',
  priceOriginalLineHeight: 14,
  // 1px line drawn above the price row, spanning the card content
  // width. The card has no other visible chrome between the title
  // and the price, so this top border acts as the section divider.
  priceTopBorderColor: '#ffe6d5',
  priceTopBorderWidth: 1,
  coinSize: 14,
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
}: StoreDealProductCardProps) {
  const L = STORE_DEAL_PRODUCT_CARD_LAYOUT;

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

  const card = (
    <View style={containerStyle}>
      <View style={shadowStyle} />
      <View style={cardStyle}>
        <View style={styles.imageWrap}>
          {image ? (
            <Image
              source={image}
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

        {/* Store icon + name on the left, heart on the right. */}
        <View style={[styles.storeRow, { marginTop: u(L.badgeOffset, sx) }]}>
          <View style={styles.storeLeft}>
            <StoreBadgeIcon
              width={u(L.storeIconSize, sx)}
              height={u(L.storeIconSize, sx)}
              accessibilityLabel=""
            />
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
              ellipsizeMode="tail"
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              {storeName}
            </Text>
          </View>
          <Pressable
            onPress={onToggleFavorite}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
          >
            {favorited ? (
              <HeartIcon width={u(18, sx)} height={u(14.83, sx)} />
            ) : (
              <HeartOutlineIcon width={u(18, sx)} height={u(14.83, sx)} />
            )}
          </Pressable>
        </View>

        <Text
          style={[
            styles.title,
            {
              fontSize: u(L.titleSize, sx),
              lineHeight: u(L.titleLineHeight, sx),
              marginTop: u(4, sx),
              ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
            },
          ]}
          numberOfLines={1}
          ellipsizeMode="clip"
        >
          {title}
        </Text>

        {/* Price row — hidden when the product has no price. The row
            sits at the bottom of the card, separated from the title
            by a single 1px top divider that spans the full card
            width edge-to-edge (drawn via a negative horizontal
            margin so it reaches past the card's 10px content padding
            and visually connects to the card outline, which is the
            same colour). The price group (offer + original
            strikethrough) is horizontally centered in the row; the
            coin pill (when present) sits to the right. Long price
            values ellipsize cleanly so the offer and the
            strikethrough never overlap. */}
        {hasPrice ? (
          <View style={[styles.priceRowContainer, { marginTop: u(6, sx) }]}>
            <View
              style={[
                styles.priceDividerLine,
                {
                  height: u(L.priceTopBorderWidth, sx),
                  backgroundColor: L.priceTopBorderColor,
                  marginHorizontal: -u(L.padding, sx),
                },
              ]}
            />
            <View style={[styles.priceRow, { paddingTop: u(6, sx) }]}>
              <View style={styles.priceGroup}>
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
                  ellipsizeMode="tail"
                >
                  {offerText}
                </Text>
                {originalText ? (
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
                    ellipsizeMode="tail"
                  >
                    {originalText}
                  </Text>
                ) : null}
              </View>
              {showCoinPill ? (
                <View
                  style={[
                    styles.priceRowDivider,
                    {
                      backgroundColor: L.priceTopBorderColor,
                      marginHorizontal: u(8, sx),
                    },
                  ]}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              ) : null}
              {showCoinPill ? (
                <View style={styles.coinPill}>
                  <Image
                    source={REWARDS_IMAGES.goldCoin}
                    style={{
                      width: u(L.coinSize, sx),
                      height: u(L.coinSize, sx),
                    }}
                    resizeMode="contain"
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
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceRowContainer: {
    // Wraps the price + coin row. No more bordered "pill" chrome —
    // the only chrome is a single 1px top divider line (see
    // `priceDividerLine`) that spans the card width edge-to-edge,
    // and a 1px vertical divider between the centered price group
    // and the coin pill (see `priceRowDivider`).
    backgroundColor: 'transparent',
  },
  priceDividerLine: {
    // 1px line drawn above the price row. Reaches the card's
    // left/right edges via a negative `marginHorizontal` set
    // inline (= `-L.padding`); since the card outline uses the
    // same colour, the line visually merges with the card's
    // left/right borders and reads as a single continuous divider.
    width: '100%',
  },
  priceRowDivider: {
    // 1px vertical line that sits between the centered price group
    // and the coin pill. Uses the same colour as the top divider
    // and the card outline so the chrome reads as one continuous
    // grid (horizontal top edge + vertical mid-line). `alignSelf:
    // 'stretch'` makes the line fill the full height of the row so
    // it visually connects the two halves (top to bottom of the
    // price block).
    width: 1,
    alignSelf: 'stretch',
  },
  priceGroup: {
    // Holds the offer + original (strikethrough) prices. Takes the
    // full width of the row minus the coin pill, and centers its
    // content (the two prices) horizontally inside that space.
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    // `minWidth: 0` is required for the inner `Text` to actually
    // shrink and ellipsize inside a flex row. Without it the
    // intrinsic text width wins and the strikethrough price can be
    // pushed off the right edge, overlapping the coin pill.
    minWidth: 0,
  },
  priceOffer: {
    fontFamily: FIGMA_FONT.semibold,
    color: STORE_DEAL_PRODUCT_CARD_LAYOUT.priceOfferColor,
    flexShrink: 1,
  },
  priceOriginal: {
    fontFamily: FIGMA_FONT.regular,
    color: STORE_DEAL_PRODUCT_CARD_LAYOUT.priceOriginalColor,
    textDecorationLine: 'line-through',
    // The original (strikethrough) is the secondary price — never
    // grows, always ellipsizes if its width would otherwise push
    // the row past the right edge of the card.
    flexShrink: 0,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
  },
  points: {
    fontFamily: FIGMA_FONT.medium,
    color: STORE_DEAL_PRODUCT_CARD_LAYOUT.pointsColor,
  },
});
