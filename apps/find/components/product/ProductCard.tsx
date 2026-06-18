import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextLayoutEventData,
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
  const [titleFits, setTitleFits] = React.useState(true);
  const handleTitleLayout = React.useCallback(
    (event: NativeSyntheticEvent<TextLayoutEventData>) => {
      // `lines.length > 1` means the title wrapped onto a second line.
      // The spec is to hide the title entirely when it doesn't fit on a
      // single line rather than ellipsize. We only flip the state when
      // the value actually changes so the render stays cheap.
      const overflow = event.nativeEvent.lines.length > 1;
      setTitleFits((prev) => (prev === !overflow ? prev : !overflow));
    },
    [],
  );
  const cardWidth = isGrid ? L.gridWidth : L.carouselWidth;
  const imageHeight = isGrid ? L.gridImageHeight : L.carouselImageHeight;

  const cWidth = u(cardWidth, sx);
  const cHeight = u(L.height, sx);
  const cRadius = u(L.radius, sx);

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
                  { fontSize: u(L.badgeTextSize, sx), lineHeight: u(L.badgeHeight, sx) },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                numberOfLines={1}
              >
                {badge}
              </Text>
            </View>
          ) : null}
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

        {titleFits && title ? (
          <Text
            style={[
              styles.title,
              {
                fontSize: u(L.titleSize, sx),
                lineHeight: u(L.titleLineHeight, sx),
                marginTop: u(4, sx),
              },
            ]}
            numberOfLines={1}
            onTextLayout={handleTitleLayout}
          >
            {title}
          </Text>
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
