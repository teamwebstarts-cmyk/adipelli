/**
 * Smart Basket (Find app) — Reusable product card with price-compare.
 *
 * Source of truth for visuals: Fyngo `SmartBasketProductCard` in
 * `apps/fingo-ui/screens/Deals/smartBasketFigmaUi.tsx`. Re-implemented with the
 * same Fyngo design tokens (LAYOUT, COLORS, FONT, FyngoShimmer) used elsewhere
 * in the Find app, but consumed via the `useFigmaScale` hook so that the
 * `ComparisonItem` payload from `/deals-hub/smart-basket/search` drives the UI.
 */
import React, { useCallback, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { Heart, ChevronDown, ChevronUp, Package } from 'lucide-react-native';

import { resolveImageUrl } from '../../../services/utils';
import { FyngoShimmerBone } from '../../../components/skeleton/FyngoShimmer';
import { FIGMA_FONT } from '../../../theme/fonts';

import {
  SMART_BASKET_CARD_SHADOW,
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  formatMoney,
  type ComparisonItem,
} from './smartBasketAssets';

type ScaleProps = {
  u: (n: number) => number;
  sx: number;
};

type Props = ScaleProps & {
  item: ComparisonItem;
  expanded: boolean;
  /** Whether the user has already added this product to the cart. */
  inCart?: boolean;
  onToggleExpand: () => void;
  onToggleFavorite: () => void;
  onPress?: () => void;
  onOpenStore?: (storeId: string) => void;
};

/**
 * Best-Price / Compare card (Figma 850:3037).
 * Shows: image, store name, product title, "Lowest Price" + expandable list of
 * offers per store. Replaces the bottom-sheet cards previously rendered by
 * `SmartBasketSheet`.
 */
export function SmartBasketProductCard({
  u,
  sx,
  item,
  expanded,
  inCart,
  onToggleExpand,
  onToggleFavorite,
  onPress,
  onOpenStore,
}: Props) {
  const L = SMART_BASKET_LAYOUT;
  const [imageFailed, setImageFailed] = useState(false);
  const textWidth = u(L.cardWidth - L.cardImageLeft * 2 - L.cardImageWidth - L.cardContentGap);

  const handleExpandPress = useCallback(
    (e: GestureResponderEvent) => {
      e.stopPropagation?.();
      onToggleExpand();
    },
    [onToggleExpand],
  );

  const handleFavPress = useCallback(
    (e: GestureResponderEvent) => {
      e.stopPropagation?.();
      onToggleFavorite();
    },
    [onToggleFavorite],
  );

  const handleOfferPress = useCallback(
    (storeId: string) => {
      if (onOpenStore) onOpenStore(storeId);
    },
    [onOpenStore],
  );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.productName}
      style={[
        styles.card,
        SMART_BASKET_CARD_SHADOW,
        {
          width: u(L.cardWidth),
          borderRadius: u(L.cardRadius),
          borderColor: L.cardBorder,
          marginBottom: u(L.cardGap),
        },
      ]}
    >
      <View
        style={{
          paddingTop: u(L.cardImageTop),
          paddingHorizontal: u(L.cardImageLeft),
          flexDirection: 'row',
        }}
      >
        <View
          style={{
            width: u(L.cardImageWidth),
            height: u(L.cardImageHeight),
            borderRadius: u(L.cardImageRadius),
            overflow: 'hidden',
            backgroundColor: '#F8FAFC',
            borderWidth: 1,
            borderColor: '#E2E8F0',
          }}
        >
          {item.productImage && !imageFailed ? (
            <Image
              source={{ uri: resolveImageUrl(item.productImage) }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
              accessibilityLabel={item.productName}
            />
          ) : (
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#fff5ee',
              }}
            >
              <Package size={28} color="#fe5200" strokeWidth={1.8} />
            </View>
          )}
        </View>

        <View
          style={{
            width: textWidth,
            marginLeft: u(L.cardContentGap),
            paddingRight: u(24),
          }}
        >
          {item.brand ? (
            <Text
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(L.storeNameSize),
                lineHeight: u(16),
                color: L.storeNameColor,
                textTransform: 'capitalize',
              }}
              numberOfLines={1}
            >
              {item.brand}
            </Text>
          ) : null}
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.titleTextSize),
              lineHeight: u(18),
              color: L.titleTextColor,
              marginTop: u(item.brand ? 6 : 0),
            }}
            numberOfLines={2}
          >
            {item.productName}
          </Text>
          {item.category ? (
            <Text
              style={{
                fontFamily: FIGMA_FONT.regular,
                fontSize: u(L.descTextSize),
                lineHeight: u(L.descTextSize + 4),
                color: L.descTextColor,
                opacity: 0.6,
                marginTop: u(4),
              }}
              numberOfLines={1}
            >
              {item.category}
            </Text>
          ) : null}
        </View>
      </View>

      <Pressable
        onPress={handleFavPress}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={inCart ? 'Remove from cart' : 'Add to cart'}
        style={{
          position: 'absolute',
          right: u(L.cardImageLeft),
          top: u(L.cardImageTop + 4),
          width: u(28),
          alignItems: 'center',
        }}
      >
        <Heart
          width={u(L.heartWidth)}
          height={u(L.heartHeight)}
          color={inCart ? '#EF4444' : '#CBD5E1'}
          fill={inCart ? '#EF4444' : 'none'}
          strokeWidth={2}
        />
      </Pressable>

      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: L.dividerColor,
          marginTop: u(14),
        }}
      />

      <View style={{ paddingHorizontal: u(14), paddingTop: u(12), paddingBottom: u(12) }}>
        <View style={styles.compareRow}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.lowestLabelSize),
              color: L.lowestLabelColor,
              textTransform: 'uppercase',
              letterSpacing: 0.4,
            }}
          >
              {SMART_BASKET_COPY.lowestPriceLabel}
          </Text>
          {item.offers.length > 1 ? (
            <Pressable
              onPress={handleExpandPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={expanded ? 'Collapse prices' : 'Expand prices'}
            >
              {expanded ? (
                <ChevronUp
                  width={u(L.expandButtonSize)}
                  height={u(L.expandButtonSize)}
                  color="#070606"
                  strokeWidth={2.2}
                />
              ) : (
                <ChevronDown
                  width={u(L.expandButtonSize)}
                  height={u(L.expandButtonSize)}
                  color="#070606"
                  strokeWidth={2.2}
                />
              )}
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.compareRow, { marginTop: u(8), alignItems: 'center' }]}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.priceSize),
              lineHeight: u(20),
              color: L.priceColor,
            }}
          >
            {formatMoney(item.bestOffer.effectivePrice)}
          </Text>
          <Text
            style={{
              flex: 1,
              minWidth: 0,
              marginLeft: u(12),
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.storeAtSize),
              lineHeight: u(L.compareStoreLineHeight),
              color: L.storeAtColor,
            }}
            numberOfLines={1}
          >
            {`At ${item.bestOffer.storeName}`}
          </Text>
        </View>

        {expanded
          ? item.offers.map((offer) => {
              const isBest = offer.effectivePrice === item.bestOffer.effectivePrice;
              return (
                <Pressable
                  key={offer.storeId}
                  onPress={() => handleOfferPress(offer.storeId)}
                  accessibilityRole="button"
                  accessibilityLabel={`${offer.storeName} ${formatMoney(offer.effectivePrice)}`}
                  style={[styles.compareRow, { marginTop: u(10) }]}
                >
                  <Text
                    style={{
                      flex: 1,
                      fontFamily: FIGMA_FONT.medium,
                      fontSize: u(L.compareStoreSize),
                      lineHeight: u(L.compareStoreLineHeight),
                      color: L.storeAtColor,
                    }}
                    numberOfLines={1}
                  >
                    {offer.storeName}
                  </Text>
                  <Text
                    style={{
                      fontFamily: FIGMA_FONT.semibold,
                      fontSize: u(L.comparePriceSize),
                      lineHeight: u(20),
                      color: isBest ? '#fe5200' : L.priceColor,
                    }}
                  >
                    {formatMoney(offer.effectivePrice)}
                  </Text>
                </Pressable>
              );
            })
          : null}
      </View>
    </Pressable>
  );
}

type SkeletonProps = ScaleProps;

/** Skeleton placeholder that mirrors the SmartBasketProductCard shape. */
export function SmartBasketProductCardSkeleton({ u }: SkeletonProps) {
  const L = SMART_BASKET_LAYOUT;
  return (
    <View
      style={[
        styles.card,
        {
          width: u(L.cardWidth),
          minHeight: u(L.cardCollapsedHeight),
          borderRadius: u(L.cardRadius),
          borderColor: L.cardBorder,
          marginBottom: u(L.cardGap),
          padding: u(12),
        },
      ]}
    >
      <View style={{ flexDirection: 'row' }}>
        <FyngoShimmerBone
          width={u(L.cardImageWidth)}
          height={u(L.cardImageHeight)}
          borderRadius={u(L.cardImageRadius)}
        />
        <View style={{ marginLeft: u(12), flex: 1 }}>
          <FyngoShimmerBone width={u(80)} height={u(12)} borderRadius={6} />
          <FyngoShimmerBone
            width={'90%'}
            height={u(16)}
            borderRadius={6}
            style={{ marginTop: u(8) }}
          />
          <FyngoShimmerBone
            width={'60%'}
            height={u(12)}
            borderRadius={6}
            style={{ marginTop: u(8) }}
          />
        </View>
      </View>
      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: L.dividerColor,
          marginTop: u(14),
        }}
      />
      <View style={{ paddingHorizontal: u(2), paddingTop: u(12) }}>
        <FyngoShimmerBone width={u(80)} height={u(10)} borderRadius={4} />
        <FyngoShimmerBone
          width={'40%'}
          height={u(16)}
          borderRadius={6}
          style={{ marginTop: u(10) }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
    overflow: 'hidden',
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
