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

import CoinIcon from '@/assets/icons/home scree/coin.svg';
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
}: ProductCardProps) {
  const L = PRODUCT_CARD_LAYOUT;
  const isGrid = variant === 'grid';
  const cardWidth = isGrid ? L.gridWidth : L.carouselWidth;
  const imageHeight = isGrid ? L.gridImageHeight : L.carouselImageHeight;

  const card = (
    <View
      style={[
        styles.card,
        PRODUCT_CARD_SHADOW,
        {
          width: u(cardWidth, sx),
          height: u(L.height, sx),
          borderRadius: u(L.radius, sx),
          padding: u(L.padding, sx),
          marginRight: isGrid ? 0 : u(L.carouselGap, sx),
        },
        style,
      ]}
    >
      <View style={styles.imageWrap}>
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
        <View
          style={[
            styles.badge,
            {
              top: u(L.badgeOffset, sx),
              right: u(L.badgeOffset, sx),
              width: u(L.badgeWidth, sx),
              height: u(L.badgeHeight, sx),
              borderRadius: u(L.badgeRadius, sx),
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { fontSize: u(L.badgeTextSize, sx), lineHeight: u(L.badgeHeight, sx) },
            ]}
          >
            {badge}
          </Text>
        </View>
      </View>

      <View style={[styles.pointsRow, { marginTop: u(L.badgeOffset, sx) }]}>
        <View style={styles.pointsLeft}>
          <CoinIcon width={u(L.coinSize, sx)} height={u(L.coinSize, sx)} />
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
          >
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

      <Text
        style={[
          styles.title,
          {
            fontSize: u(L.titleSize, sx),
            lineHeight: u(L.titleLineHeight, sx),
            marginTop: u(4, sx),
          },
        ]}
      >
        {title}
      </Text>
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
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
