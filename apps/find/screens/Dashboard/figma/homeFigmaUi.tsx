import React, { useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextLayoutEventData,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_COLORS } from '../../../theme/figmaTheme';
import { FIGMA_FONT } from '../../../theme/fonts';
import { u } from '../../../utils/figmaScale';
import { FyngoCoinImage } from '@/components/common/FyngoCoinImage';
import { HOME_HEADLINE, HOME_ICONS } from './homeScreenAssets';

/** ponytail: RN has no outside text stroke — 8 offsets simulate Figma 0.5 #FF7F26. */
const HOME_HEADLINE_STROKE_OFFSETS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

export function HomeHeadline({ sx }: { sx: number }) {
  const stroke = u(HOME_HEADLINE.strokeWidth, sx);
  const baseTextStyle = {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: u(HOME_HEADLINE.fontSize, sx),
    lineHeight: u(HOME_HEADLINE.lineHeight, sx),
    textTransform: 'capitalize' as const,
  };
  const lightStyle = { fontFamily: FIGMA_FONT.regular };
  const label = (
    <>
      Discover stores <Text style={lightStyle}>around you</Text>
    </>
  );

  return (
    <View style={{ maxWidth: u(HOME_HEADLINE.maxWidth, sx), marginBottom: u(HOME_HEADLINE.marginBottom, sx) }}>
      {HOME_HEADLINE_STROKE_OFFSETS.map(([dx, dy], i) => (
        <Text
          key={i}
          accessible={false}
          importantForAccessibility="no"
          style={[
            baseTextStyle,
            {
              position: 'absolute',
              color: HOME_HEADLINE.stroke,
              left: dx * stroke,
              top: dy * stroke,
            },
          ]}
        >
          {label}
        </Text>
      ))}
      <Text style={[baseTextStyle, { color: HOME_HEADLINE.fill }]}>{label}</Text>
    </View>
  );
}
import {
  HOME_STORE_CARD_LAYOUT as CARD,
  HOME_STORE_CARD_SHADOW,
  type HomeStoreCardData,
} from './homeStoreCardAssets';
import { getStorePlaceholder } from '../../../utils/fallbackImages';

export const HOME_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 20,
  elevation: 8,
};

export function HomeSectionHeader({
  sx,
  title,
  titleBold,
  actionLabel,
  onActionPress,
  style,
}: {
  sx: number;
  title: string;
  titleBold: string;
  actionLabel: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionHeaderRow, { marginBottom: u(12, sx) }, style]}>
      <Text style={[styles.sectionTitle, { fontSize: u(20, sx), lineHeight: u(35, sx) }]}>
        {title}
        <Text style={styles.sectionTitleBold}>{titleBold}</Text>
      </Text>
      <Pressable
        onPress={onActionPress}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
        hitSlop={8}
      >
        <Text style={[styles.sectionAction, { fontSize: u(14, sx), lineHeight: u(33, sx) }]}>
          {actionLabel}
        </Text>
      </Pressable>
    </View>
  );
}

export function HomeCoinBadge({ sx, amount }: { sx: number; amount?: string }) {
  const displayAmount = amount != null && amount !== '' ? amount : '0';
  return (
    <View
      style={[
        styles.coinBadge,
        {
          height: u(35, sx),
          minWidth: u(74.646, sx),
          borderRadius: u(20, sx),
          paddingHorizontal: u(8, sx),
        },
      ]}
    >
      <FyngoCoinImage
        width={u(23.542, sx)}
        height={u(24.659, sx)}
        accessibilityLabel="Coin balance icon"
      />
      <Text style={[styles.coinAmount, { fontSize: u(13, sx), marginLeft: u(4, sx) }]}>{displayAmount}</Text>
    </View>
  );
}

export function HomeCategoryChip({
  sx,
  label,
  image,
  borderColor,
  gradient,
  selected = false,
  onPress,
}: {
  sx: number;
  label: string;
  image: ImageSourcePropType;
  borderColor: string;
  gradient: readonly [string, string];
  selected?: boolean;
  onPress?: () => void;
}) {
  const Wrapper = onPress ? Pressable : View;
  const firstWord = label.trim().split(/\s+/)[0] || '';

  return (
    <Wrapper
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        styles.categoryOuter,
        {
          width: u(90, sx),
          height: u(80, sx),
          borderRadius: u(12, sx),
          borderColor: selected ? '#fe5200' : borderColor,
          borderWidth: selected ? 2 : 1,
          marginRight: u(8, sx),
          paddingHorizontal: u(4, sx),
          justifyContent: 'flex-start',
        },
      ]}
    >
      <LinearGradient
        colors={[...gradient]}
        style={[StyleSheet.absoluteFillObject, { borderRadius: u(12, sx) }]}
      />
      <Image
        source={image}
        style={{
          width: u(35.38, sx),
          height: u(32.65, sx),
          marginTop: u(14, sx),
        }}
        resizeMode="contain"
        accessibilityLabel={label}
      />
      <View
        style={{
          marginTop: u(6, sx),
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          overflow: 'visible',
          width: '100%',
        }}
      >
        <Text
          style={[
            styles.categoryLabel,
            {
              fontSize: u(12, sx),
              lineHeight: u(14, sx),
              letterSpacing: 0,
              textAlign: 'center',
              width: '100%',
              ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
            },
          ]}
          numberOfLines={1}
          ellipsizeMode="clip"
        >
          {firstWord}
        </Text>
      </View>
    </Wrapper>
  );
}


export function HomeFilterChip({
  sx,
  label,
  selected,
  onPress,
}: {
  sx: number;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const firstWord = label.trim().split(/\s+/)[0] || '';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[
        styles.filterChip,
        selected ? styles.filterChipActive : styles.filterChipInactive,
        {
          height: u(40, sx),
          borderRadius: u(8, sx),
          paddingHorizontal: u(14, sx),
          marginRight: u(8, sx),
        },
      ]}
    >
      <Text
        style={[
          styles.filterChipText,
          selected && styles.filterChipTextActive,
          { fontSize: u(14, sx), lineHeight: u(33, sx) },
        ]}
        numberOfLines={1}
        ellipsizeMode="clip"
      >
        {firstWord}
      </Text>
    </Pressable>
  );
}

function StoreMetaRow({
  sx,
  rating,
  distance,
  onRatingPress,
}: {
  sx: number;
  rating: string;
  distance: string;
  onRatingPress?: () => void;
}) {
  const StarIcon = HOME_ICONS.starNew;
  const PinIcon = HOME_ICONS.pinNew;
  const DotIcon = HOME_ICONS.dotSeparator;

  const ratingBlock = (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <StarIcon width={u(10, sx)} height={u(10, sx)} />
      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(CARD.metaTextSize, sx),
          color: CARD.metaTextColor,
          marginLeft: u(4, sx),
          ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
        }}
      >
        {rating}
      </Text>
    </View>
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {onRatingPress ? (
        <Pressable
          onPress={(event) => {
            event.stopPropagation?.();
            onRatingPress();
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Rating ${rating}. View reviews`}
        >
          {ratingBlock}
        </Pressable>
      ) : (
        ratingBlock
      )}
      <DotIcon
        width={u(CARD.metaDotSize, sx)}
        height={u(CARD.metaDotSize, sx)}
        style={{ marginHorizontal: u(6, sx) }}
      />
      <PinIcon width={u(8, sx)} height={u(10, sx)} />
      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(CARD.metaTextSize, sx),
          color: CARD.metaTextColor,
          marginLeft: u(4, sx),
          ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
        }}
      >
        {distance}
      </Text>
    </View>
  );
}

function StoreStatusBadge({
  sx,
  status,
}: {
  sx: number;
  status: 'Open' | 'Closed';
}) {
  const GreenDotIcon = HOME_ICONS.greenDot;
  const isOpen = status === 'Open';

  return (
    <View
      style={{
        width: u(isOpen ? CARD.openBadgeWidth : CARD.closedBadgeWidth, sx),
        height: u(CARD.badgeHeight, sx),
        borderRadius: u(CARD.badgeRadius, sx),
        backgroundColor: isOpen ? CARD.openBadgeBg : CARD.closedBadgeBg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: u(CARD.openBadgePadY, sx),
        overflow: 'visible',
      }}
    >
      {isOpen ? (
        <GreenDotIcon
          width={u(CARD.statusDotSize, sx)}
          height={u(CARD.statusDotSize, sx)}
          style={{ marginRight: u(4, sx) }}
        />
      ) : (
        <View
          style={{
            width: u(CARD.statusDotSize, sx),
            height: u(CARD.statusDotSize, sx),
            borderRadius: u(CARD.statusDotSize / 2, sx),
            backgroundColor: '#ffa4ad',
            marginRight: u(4, sx),
          }}
        />
      )}
      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(CARD.badgeTextSize, sx),
          color: isOpen ? CARD.openTextColor : CARD.closedTextColor,
          textTransform: 'capitalize',
          ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
        }}
      >
        {status}
      </Text>
    </View>
  );
}

function StorePromoBadge({ sx, promo }: { sx: number; promo: string }) {
  const CoffeeIcon = HOME_ICONS.coffeePromo;

  return (
    <View
      style={{
        minWidth: u(CARD.promoBadgeWidth, sx),
        height: u(CARD.badgeHeight, sx),
        borderRadius: u(CARD.badgeRadius, sx),
        backgroundColor: CARD.promoBadgeBg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: u(CARD.promoBadgePadX, sx),
        marginLeft: u(CARD.badgeGap, sx),
      }}
    >
      <CoffeeIcon
        width={u(CARD.promoIconWidth, sx)}
        height={u(CARD.promoIconHeight, sx)}
        style={{ marginRight: u(4, sx) }}
      />
      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(CARD.badgeTextSize, sx),
          color: CARD.promoTextColor,
          textTransform: 'capitalize',
          ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
        }}
      >
        {promo}
      </Text>
    </View>
  );
}

function StoreGasPricePanel({
  sx,
  gasPrice,
  hasHeart = false,
}: {
  sx: number;
  gasPrice: string;
  hasHeart?: boolean;
}) {
  const ChevronIcon = HOME_ICONS.chevronRight;
  const [whole, cents = '00'] = gasPrice.split('.');
  const androidText = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

  return (
    <View
      style={{
        width: u(CARD.gasPanelWidth, sx),
        height: u(CARD.gasPanelHeight, sx),
        borderRadius: u(CARD.gasPanelRadius, sx),
        backgroundColor: CARD.gasPanelBg,
        marginRight: u(CARD.gasPanelMarginRight, sx),
        paddingHorizontal: u(CARD.gasPanelPadX, sx),
        paddingTop: u(7.5, sx),
        paddingBottom: u(7.5, sx),
        justifyContent: 'space-between',
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          width: '100%',
          paddingRight: hasHeart ? u(10, sx) : 0,
        }}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(CARD.gasLabelSize, sx),
            color: CARD.gasLabelColor,
            textTransform: 'uppercase',
            ...androidText,
          }}
          numberOfLines={1}
          ellipsizeMode="clip"
        >
          Current Price
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(CARD.gasDollarSize, sx),
            color: CARD.gasPriceColor,
            marginBottom: u(CARD.gasDollarBottom, sx),
            marginRight: u(1, sx),
            ...androidText,
          }}
        >
          $
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(CARD.gasPriceMainSize, sx),
            color: CARD.gasPriceColor,
            ...androidText,
          }}
        >
          {whole}.
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(CARD.gasPriceCentsSize, sx),
            color: CARD.gasPriceColor,
            marginBottom: u(CARD.gasCentsBottom, sx),
            ...androidText,
          }}
        >
          {cents}
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(8.5, sx),
            color: '#626262',
            marginLeft: u(4, sx),
            marginBottom: u(CARD.gasUnitBottom ?? 4, sx),
            ...androidText,
          }}
          numberOfLines={1}
        >
          Per Gallon
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(CARD.gasLinkSize, sx),
            color: CARD.gasLinkColor,
            textDecorationLine: 'underline',
            textTransform: 'capitalize',
            ...androidText,
          }}
        >
          View Fuel Prices
        </Text>
        <ChevronIcon width={u(8, sx)} height={u(8, sx)} fill={CARD.gasLinkColor} color={CARD.gasLinkColor} style={{ marginLeft: u(2, sx) }} />
      </View>
    </View>
  );
}

export function HomeStoreCard({
  sx,
  name,
  image,
  promo,
  status,
  rating,
  distance,
  variant,
  gasPrice,
  marginBottom = 16,
  onPress,
  onRatingPress,
  favorited = false,
  onFavoritePress,
  id,
}: HomeStoreCardData & {
  sx: number;
  marginBottom?: number;
  onPress?: () => void;
  onRatingPress?: () => void;
  favorited?: boolean;
  onFavoritePress?: () => void;
}) {
  const [imageError, setImageError] = useState(false);
  const fallbackId = String(id ?? name ?? '');
  const finalImage = (image && !imageError) ? image : getStorePlaceholder(fallbackId);

  const isGas = variant === 'gas-station';
  const cRadius = u(CARD.radius, sx);

  const shadowStyle = [
    styles.shadowLayer,
    HOME_STORE_CARD_SHADOW,
    {
      borderRadius: cRadius,
      top: u(10, sx),
      left: u(10, sx),
      right: u(10, sx),
      bottom: u(10, sx),
    },
  ];

  const bodyStyle = [
    styles.storeBody,
    {
      borderRadius: cRadius,
      paddingLeft: u(CARD.padLeft, sx),
    },
  ];

  const cardBody = (
    <>
      <View style={shadowStyle} />
      <View style={bodyStyle}>
        <View
          style={{
            paddingTop: u(CARD.imageTop, sx),
            paddingBottom: u(CARD.imageBottom, sx),
          }}
        >
          {finalImage ? (
            <Image
              source={finalImage}
              onError={() => {
                if (image && typeof image === 'object' && 'uri' in image && image.uri) {
                  setImageError(true);
                }
              }}
              style={{
                width: u(CARD.imageSize, sx),
                height: u(CARD.imageSize, sx),
                borderRadius: u(CARD.imageRadius, sx),
                borderWidth: 1,
                borderColor: CARD.imageBorderColor,
              }}
              resizeMode="cover"
              accessibilityLabel={name}
            />
          ) : (
            <View
              style={{
                width: u(CARD.imageSize, sx),
                height: u(CARD.imageSize, sx),
                borderRadius: u(CARD.imageRadius, sx),
                borderWidth: 1,
                borderColor: '#ffe6d5',
                backgroundColor: '#FFF1E7',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel={`${name} image unavailable`}
            >
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(24, sx),
                  color: '#FE5200',
                  textTransform: 'uppercase',
                  ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
                }}
              >
                {name ? name.charAt(0) : ''}
              </Text>
            </View>
          )}
        </View>

        <View
          style={{
            flex: 1,
            marginLeft: u(CARD.contentGap, sx),
            minWidth: 0,
            paddingRight: isGas ? u(2, sx) : (onFavoritePress ? u(36, sx) : 0),
            justifyContent: 'center',
            alignSelf: 'stretch',
            gap: u(CARD.contentRowGap, sx),
          }}
        >
          <Text
            style={[
              styles.storeName,
              {
                fontSize: u(CARD.nameSize, sx),
                color: CARD.nameColor,
                ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="clip"
          >
            {name}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <StoreStatusBadge sx={sx} status={status} />
            {promo === 'Free Coffee' ? <StorePromoBadge sx={sx} promo={promo} /> : null}
          </View>

          <StoreMetaRow
            sx={sx}
            rating={rating}
            distance={distance}
            onRatingPress={onRatingPress}
          />
        </View>

        {variant === 'gas-station' && gasPrice ? (
          <View
            style={[
              styles.storeGasPanelCol,
              {
                paddingTop: u((CARD.height - CARD.gasPanelHeight) / 2, sx),
                paddingBottom: u((CARD.height - CARD.gasPanelHeight) / 2, sx),
              },
            ]}
          >
            <StoreGasPricePanel
              sx={sx}
              gasPrice={gasPrice}
              hasHeart={!!onFavoritePress}
            />
          </View>
        ) : null}

        {onFavoritePress ? (
          <Pressable
            onPress={onFavoritePress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={favorited ? `Remove ${name} from favourites` : `Add ${name} to favourites`}
            style={{
              position: 'absolute',
              right: u(10, sx),
              top: u(11, sx),
              zIndex: 3,
            }}
          >
            {favorited ? (
              <HOME_ICONS.heart width={u(24, sx)} height={u(20, sx)} />
            ) : (
              <HOME_ICONS.heartOutline width={u(24, sx)} height={u(20, sx)} />
            )}
          </Pressable>
        ) : null}
      </View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Open ${name}`}
        style={({ pressed }) => [
          styles.storeWrap,
          {
            width: u(CARD.width, sx),
            height: u(CARD.height, sx),
            marginBottom: u(marginBottom, sx),
            opacity: pressed ? 0.96 : 1,
          },
        ]}
      >
        {cardBody}
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.storeWrap,
        {
          width: u(CARD.width, sx),
          height: u(CARD.height, sx),
          marginBottom: u(marginBottom, sx),
        },
      ]}
    >
      {cardBody}
    </View>
  );
}


export function HomeBannerDots({
  sx,
  activeIndex = 0,
  count = 3,
  style,
}: {
  sx: number;
  activeIndex?: number;
  count?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.bannerDots, style]}>
      {Array.from({ length: count }).map((_, index) => (
        <View
          key={index}
          style={[
            index === activeIndex ? styles.bannerDotActive : styles.bannerDot,
            {
              width: index === activeIndex ? u(25, sx) : u(6, sx),
              height: u(6, sx),
              borderRadius: u(100, sx),
              marginHorizontal: u(3, sx),
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#070606',
    textTransform: 'capitalize',
  },
  sectionTitleBold: {
    fontFamily: FIGMA_FONT.semibold,
  },
  sectionAction: {
    fontFamily: FIGMA_FONT.medium,
    color: FIGMA_COLORS.primary,
    textTransform: 'capitalize',
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  coinAmount: {
    fontFamily: FIGMA_FONT.medium,
    color: '#000000',
  },
  categoryOuter: {
    alignItems: 'center',
    borderWidth: 1,
    overflow: 'visible',
  },
  categoryLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#070606',
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  filterChip: {
    justifyContent: 'center',
    borderWidth: 1,
  },
  filterChipInactive: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e5e5',
  },
  filterChipActive: {
    backgroundColor: FIGMA_COLORS.primary,
    borderColor: FIGMA_COLORS.primary,
  },
  filterChipText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#000000',
    textTransform: 'capitalize',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  storeWrap: {
    alignSelf: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  storePromo: {
    backgroundColor: '#63270b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storePromoText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  storeBody: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: '#fefefe',
    borderWidth: 1,
    borderColor: '#ffe6d5',
    zIndex: 1,
    overflow: 'hidden',
    alignItems: 'stretch',
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: '#fefefe',
    zIndex: 0,
  },
  storeGasPanelCol: {
    justifyContent: 'center',
    paddingTop: 0,
    paddingRight: 0,
  },
  storeName: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#1c1c1c',
    textTransform: 'capitalize',
  },
  storeAddress: {
    fontFamily: FIGMA_FONT.medium,
    color: '#333333',
    textTransform: 'capitalize',
  },
  storeTypesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  storeType: {
    fontFamily: FIGMA_FONT.regular,
    color: '#999999',
    textTransform: 'uppercase',
  },
  gasPriceCol: {
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: '#e5e5e5',
    minWidth: 56,
  },
  gasPriceValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#202020',
    textAlign: 'center',
  },
  gasPriceLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gasPriceLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#3f3f3f',
    textTransform: 'uppercase',
    letterSpacing: 0.16,
  },
  bannerDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerDotActive: {
    backgroundColor: FIGMA_COLORS.primary,
  },
  bannerDot: {
    backgroundColor: '#ffe5d9',
  },
});
