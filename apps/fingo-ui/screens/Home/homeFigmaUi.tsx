import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_COLORS } from '../../theme/figmaTheme';
import { FIGMA_FONT } from '../../theme/fonts';
import { u } from '../../utils/figmaScale';
import { HOME_ICONS } from './homeScreenAssets';
import {
  HOME_STORE_CARD_LAYOUT as CARD,
  HOME_STORE_CARD_SHADOW,
  type HomeStoreCardData,
} from './homeStoreCardAssets';

export const HOME_CARD_SHADOW = {
  shadowColor: '#22183F',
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

export function HomeCoinBadge({ sx, amount }: { sx: number; amount: string }) {
  const CoinIconComponent = HOME_ICONS.coin;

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
      <CoinIconComponent width={u(21.875, sx)} height={u(21.875, sx)} />
      <Text style={[styles.coinAmount, { fontSize: u(13, sx), marginLeft: u(4, sx) }]}>{amount}</Text>
    </View>
  );
}

export function HomeCategoryChip({
  sx,
  label,
  image,
  borderColor,
  gradient,
}: {
  sx: number;
  label: string;
  image: ImageSourcePropType;
  borderColor: string;
  gradient: readonly [string, string];
}) {
  return (
    <View
      style={[
        styles.categoryOuter,
        {
          width: u(90, sx),
          height: u(80, sx),
          borderRadius: u(12, sx),
          borderColor,
          marginRight: u(8, sx),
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
          marginTop: u(12, sx),
        }}
        resizeMode="contain"
        accessibilityLabel={label}
      />
      <Text style={[styles.categoryLabel, { fontSize: u(14, sx), marginTop: u(8, sx) }]}>{label}</Text>
    </View>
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
      >
        {label}
      </Text>
    </Pressable>
  );
}

function StoreMetaRow({
  sx,
  rating,
  distance,
}: {
  sx: number;
  rating: string;
  distance: string;
}) {
  const StarIcon = HOME_ICONS.starNew;
  const PinIcon = HOME_ICONS.pinNew;
  const DotIcon = HOME_ICONS.dotSeparator;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <StarIcon width={u(10, sx)} height={u(10, sx)} />
      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(CARD.metaTextSize, sx),
          color: CARD.metaTextColor,
          marginLeft: u(4, sx),
        }}
      >
        {rating}
      </Text>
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
        width: u(CARD.promoBadgeWidth, sx),
        height: u(CARD.badgeHeight, sx),
        borderRadius: u(CARD.badgeRadius, sx),
        backgroundColor: CARD.promoBadgeBg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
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
        }}
      >
        {promo}
      </Text>
    </View>
  );
}

function StoreTimeStatsPanel({
  sx,
  rating,
  distance,
  eta,
}: {
  sx: number;
  rating: string;
  distance: string;
  eta: string;
}) {
  const StarIcon = HOME_ICONS.starNew;
  const PinIcon = HOME_ICONS.pinNew;
  const TimeIcon = HOME_ICONS.timeClock;

  return (
    <View
      style={{
        width: u(CARD.statsPanelWidth, sx),
        alignSelf: 'stretch',
        borderLeftWidth: 1,
        borderLeftColor: CARD.statsDividerColor,
      }}
    >
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <StarIcon width={u(10, sx)} height={u(10, sx)} />
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(CARD.metaTextSize, sx),
            color: CARD.metaTextColor,
            marginLeft: u(4, sx),
          }}
        >
          {rating}
        </Text>
        <View
          style={{
            width: 1,
            height: u(14, sx),
            backgroundColor: CARD.statsDividerColor,
            marginHorizontal: u(10, sx),
          }}
        />
        <PinIcon width={u(8, sx)} height={u(10, sx)} />
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(CARD.metaTextSize, sx),
            color: CARD.metaTextColor,
            marginLeft: u(4, sx),
          }}
        >
          {distance}
        </Text>
      </View>
      <View style={{ height: 1, backgroundColor: CARD.statsDividerColor }} />
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <TimeIcon width={u(CARD.timeIconSize, sx)} height={u(CARD.timeIconSize, sx)} />
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(CARD.metaTextSize, sx),
            color: CARD.metaTextColor,
            marginLeft: u(4, sx),
          }}
        >
          {eta}
        </Text>
      </View>
    </View>
  );
}

function StoreGasPricePanel({ sx, gasPrice }: { sx: number; gasPrice: string }) {
  const ChevronIcon = HOME_ICONS.chevronRight;
  const [whole, cents = '00'] = gasPrice.split('.');

  return (
    <View
      style={{
        width: u(CARD.gasPanelWidth, sx),
        height: u(CARD.gasPanelHeight, sx),
        borderRadius: u(CARD.gasPanelRadius, sx),
        backgroundColor: CARD.gasPanelBg,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: u(CARD.gasPanelMarginRight, sx),
        paddingHorizontal: u(6, sx),
      }}
    >
      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(CARD.gasLabelSize, sx),
          color: CARD.gasLabelColor,
          textTransform: 'uppercase',
          alignSelf: 'flex-start',
        }}
      >
        Current Price
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          marginTop: u(2, sx),
        }}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(14, sx),
            color: CARD.gasPriceColor,
            marginBottom: u(4, sx),
            marginRight: u(1, sx),
          }}
        >
          $
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(CARD.gasPriceMainSize, sx),
            color: CARD.gasPriceColor,
            lineHeight: u(35, sx),
          }}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        >
          {whole}.
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(CARD.gasPriceCentsSize, sx),
            color: CARD.gasPriceColor,
            marginBottom: u(2, sx),
          }}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        >
          {cents}
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(CARD.gasUnitSize, sx),
            color: '#000000',
            marginLeft: u(6, sx),
            marginBottom: u(3, sx),
            textTransform: 'capitalize',
          }}
        >
          per gallon
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: u(4, sx) }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(CARD.gasLinkSize, sx),
            color: CARD.gasLinkColor,
            textDecorationLine: 'underline',
            textTransform: 'capitalize',
          }}
        >
          View Fuel Prices
        </Text>
        <ChevronIcon width={u(8, sx)} height={u(8, sx)} style={{ marginLeft: u(2, sx) }} />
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
  eta,
  gasPrice,
  marginBottom = 16,
  onPress,
}: HomeStoreCardData & {
  sx: number;
  marginBottom?: number;
  onPress?: () => void;
}) {
  const isGas = variant === 'gas-station';
  const isInline = variant === 'retail-inline';
  const contentNameTop = isGas ? CARD.gasNameTop : CARD.nameTop;
  const badgesGap = isGas ? CARD.gasNameToBadgesGap : CARD.nameToBadgesGap;

  const cardBody = (
    <View
      style={[
        styles.storeBody,
        HOME_STORE_CARD_SHADOW,
        {
          height: u(CARD.height, sx),
          borderRadius: u(CARD.radius, sx),
          paddingLeft: u(CARD.padLeft, sx),
          backgroundColor: CARD.background,
          borderColor: CARD.borderColor,
          overflow: 'hidden',
          alignItems: 'stretch',
        },
      ]}
    >
      <View style={styles.storeImageCol}>
        <Image
          source={image}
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
      </View>

      <View
        style={{
          flex: 1,
          marginLeft: u(CARD.contentGap, sx),
          paddingTop: u(contentNameTop, sx),
          minWidth: 0,
          paddingRight: isGas ? u(2, sx) : 0,
          justifyContent: 'flex-start',
        }}
      >
        <Text
          style={[
            styles.storeName,
            {
              fontSize: u(CARD.nameSize, sx),
              lineHeight: u(isGas ? 18 : 20, sx),
              color: CARD.nameColor,
            },
          ]}
          numberOfLines={1}
          ellipsizeMode="clip"
        >
          {name}
        </Text>

        {isInline ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: u(badgesGap, sx),
              paddingRight: u(4, sx),
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
              <StoreStatusBadge sx={sx} status={status} />
              {promo ? <StorePromoBadge sx={sx} promo={promo} /> : null}
            </View>
            <StoreMetaRow sx={sx} rating={rating} distance={distance} />
          </View>
        ) : (
          <>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: u(badgesGap, sx),
              }}
            >
              <StoreStatusBadge sx={sx} status={status} />
              {promo ? <StorePromoBadge sx={sx} promo={promo} /> : null}
            </View>
            {isGas ? (
              <View style={{ marginTop: u(CARD.gasMetaBelowBadgesGap, sx) }}>
                <StoreMetaRow sx={sx} rating={rating} distance={distance} />
              </View>
            ) : null}
          </>
        )}
      </View>

      {variant === 'retail-time' && eta ? (
        <StoreTimeStatsPanel sx={sx} rating={rating} distance={distance} eta={eta} />
      ) : null}

      {variant === 'gas-station' && gasPrice ? (
        <View style={styles.storeGasPanelCol}>
          <StoreGasPricePanel sx={sx} gasPrice={gasPrice} />
        </View>
      ) : null}
    </View>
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
    <View style={[styles.storeWrap, { width: u(CARD.width, sx), marginBottom: u(marginBottom, sx) }]}>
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
    overflow: 'hidden',
  },
  categoryLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#070606',
    textTransform: 'capitalize',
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
    flexDirection: 'row',
    backgroundColor: '#fefefe',
    borderWidth: 1,
    borderColor: '#ffe6d5',
  },
  storeImageCol: {
    justifyContent: 'center',
  },
  storeGasPanelCol: {
    justifyContent: 'center',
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
