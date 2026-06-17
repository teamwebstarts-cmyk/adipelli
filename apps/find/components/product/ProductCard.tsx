import React from 'react';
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

import { REWARDS_IMAGES } from '@/screens/Rewards/shared/rewardsSharedAssets';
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
  points,
  badge,
  image,
  favorited = false,
  variant = 'carousel',
  onPress,
  onToggleFavorite,
  style,
  promoProductId,
}: ProductCardProps) {
  // Coin UI is ONLY shown for promotional products **with an
  // available coin balance**. The `promoProductId` is the canonical
  // "is this a promo" signal, and a positive numeric `points`
  // value is the "are there coins available" signal. If either is
  // missing — including the legacy `0` placeholder emitted by some
  // mappers — the entire coin row is hidden so we never render a
  // stray coin icon next to a "0".
  const pointsValue = Number(points);
  const hasAvailableCoins = Number.isFinite(pointsValue) && pointsValue > 0;
  const showPointsRow = !!promoProductId && hasAvailableCoins;
  const L = PRODUCT_CARD_LAYOUT;
  const isGrid = variant === 'grid';
  const cardWidth = isGrid ? L.gridWidth : L.carouselWidth;
  const imageHeight = isGrid ? L.gridImageHeight : L.carouselImageHeight;

  const cWidth = u(cardWidth, sx);
  const cRadius = u(L.radius, sx);

  // The card sizes to its content rather than using a fixed
  // height. Previously `height: cHeight` pinned the card to a
  // single 190px box, which left a large empty band below the
  // product name (the gap was ~25px when the coin row is visible
  // and ~48px when it was hidden). With `minHeight` removed and
  // no fixed `height`, the card grows to fit its actual contents,
  // and the inner `padding` (L.padding) now provides equal top
  // and bottom breathing room — the gap above the image and the
  // gap below the title are both `L.padding` (10px), matching the
  // user's spec: "show only the gap which is the gap is above
  // the image". For grids, the column wrapper uses
  // `alignItems: 'flex-start'` so each card in a row sizes
  // independently and top-aligns with its neighbours.
  const containerStyle: StyleProp<ViewStyle> = [
    {
      width: cWidth,
      marginRight: isGrid ? 0 : u(L.carouselGap, sx),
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
                  { fontSize: u(L.badgeTextSize, sx) },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                numberOfLines={1}
              >
                {badge}
              </Text>
            </View>
          ) : null}
          {/* The previous "PROMO" pill on the top-left was removed — the
              orange "Spend $X" badge on the top-right is the single promo
              affordance now. Promotional vs non-promotional cards are
              differentiated only by that badge text. */}
        </View>

        {showPointsRow ? (
          <View style={[styles.pointsRow, { marginTop: u(L.badgeOffset, sx) }]}>
            <View style={styles.pointsLeft}>
              <Image
                source={REWARDS_IMAGES.goldCoin}
                style={{ width: u(L.coinSize, sx), height: u(L.coinSize, sx) }}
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
              >
                {/* The row is only mounted when `points` is a positive
                    number (see `showPointsRow`), so we can render the
                    raw value without a `'0'` fallback. */}
                {points}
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
        ) : null}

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
          // Single-line product name with hard-clip overflow. The
          // user's spec is "if it's too big we just hide it — and
          // don't show the ellipsis", so we use `numberOfLines={1}`
          // with `ellipsizeMode="clip"` to truncate mid-character
          // (no "…" appended) instead of letting the title wrap
          // onto a second line.
          numberOfLines={1}
          ellipsizeMode="clip"
        >
          {title}
        </Text>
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
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
    textTransform: 'uppercase',
    textAlign: 'center',
    letterSpacing: 0.2,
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
  },
});
