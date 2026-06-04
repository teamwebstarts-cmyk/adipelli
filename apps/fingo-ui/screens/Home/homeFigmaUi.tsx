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

export function HomeSearchBar({
  sx,
  onPress,
  placeholder = 'search for store, products...',
  width,
  marginBottom = 16,
}: {
  sx: number;
  onPress?: () => void;
  placeholder?: string;
  width?: number;
  marginBottom?: number;
}) {
  const SearchIcon = HOME_ICONS.search;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Search for store, products"
      style={[
        styles.searchBar,
        HOME_CARD_SHADOW,
        {
          height: u(60, sx),
          borderRadius: u(15, sx),
          paddingHorizontal: u(16, sx),
          marginBottom: u(marginBottom, sx),
          ...(width != null ? { width: u(width, sx) } : {}),
        },
      ]}
    >
      <SearchIcon width={u(20, sx)} height={u(20, sx)} />
      <Text style={[styles.searchPlaceholder, { fontSize: u(16, sx), marginLeft: u(12, sx) }]}>
        {placeholder}
      </Text>
    </Pressable>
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

export function HomeDealCard({
  sx,
  title,
  points,
  badge,
  image,
  borderColor,
  favorited,
  variant = 'carousel',
  onPress,
  onToggleFavorite,
}: {
  sx: number;
  title: string;
  points: string;
  badge: string;
  image: ImageSourcePropType;
  borderColor: string;
  favorited?: boolean;
  variant?: 'carousel' | 'grid';
  onPress?: () => void;
  onToggleFavorite?: () => void;
}) {
  const HeartIcon = HOME_ICONS.heart;
  const HeartOutlineIcon = HOME_ICONS.heartOutline;
  const CoinIcon = HOME_ICONS.coin;
  const isGrid = variant === 'grid';
  const cardWidth = isGrid ? 185 : 180;
  const imageHeight = isGrid ? 100 : 96;

  const card = (
    <View
      style={[
        styles.dealCard,
        HOME_CARD_SHADOW,
        {
          width: u(cardWidth, sx),
          height: u(190, sx),
          borderRadius: u(15, sx),
          borderColor,
          marginRight: isGrid ? 0 : u(12, sx),
          padding: u(10, sx),
        },
      ]}
    >
      <View style={styles.dealImageWrap}>
        <Image
          source={image}
          style={{
            width: '100%',
            height: u(imageHeight, sx),
            borderRadius: u(10, sx),
          }}
          resizeMode="cover"
          accessibilityLabel={title}
        />
        <View
          style={[
            styles.dealBadge,
            {
              top: u(6, sx),
              right: u(6, sx),
              width: u(64.31, sx),
              height: u(22, sx),
              borderRadius: u(100, sx),
              paddingHorizontal: 0,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          <Text style={[styles.dealBadgeText, { fontSize: u(10, sx), lineHeight: u(22, sx) }]}>{badge}</Text>
        </View>
      </View>
      <View
        style={[
          styles.dealPointsRow,
          {
            marginTop: u(6, sx),
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <CoinIcon
            width={u(10, sx)}
            height={u(10, sx)}
          />
          <Text
            style={[
              styles.dealPoints,
              {
                fontSize: u(12, sx),
                lineHeight: u(15, sx),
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
      <Text style={[styles.dealTitle, { fontSize: u(14, sx), lineHeight: u(18, sx), marginTop: u(4, sx) }]}>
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

export function HomeStoreCard({
  sx,
  name,
  address,
  types,
  image,
  promo,
  gasPrice,
}: {
  sx: number;
  name: string;
  address: string;
  types: readonly string[];
  image: ImageSourcePropType;
  promo: string;
  gasPrice: string | null;
}) {
  const CoffeeIcon = HOME_ICONS.coffee;
  const DotIcon = HOME_ICONS.dotSeparator;
  const GasIcon = HOME_ICONS.gasPump;

  return (
    <View style={[styles.storeWrap, { width: u(385, sx), marginBottom: u(16, sx) }]}>
      <View
        style={[
          styles.storePromo,
          {
            height: u(53.35, sx),
            borderTopLeftRadius: u(15, sx),
            borderTopRightRadius: u(15, sx),
            position: 'relative',
          },
        ]}
      >
        <View
          style={{
            position: 'absolute',
            top: u(5.73, sx),
            left: 0,
            right: 0,
            height: u(15.64, sx),
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CoffeeIcon width={u(15, sx)} height={u(13, sx)} />
          <Text
            style={[
              styles.storePromoText,
              {
                fontSize: u(14, sx),
                fontFamily: FIGMA_FONT.medium,
                letterSpacing: u(1.4, sx),
                marginLeft: u(7.67, sx),
                lineHeight: u(15.64, sx),
                height: u(15.64, sx),
              },
            ]}
          >
            {promo}
          </Text>
        </View>
      </View>
      <View
        style={[
          styles.storeBody,
          HOME_CARD_SHADOW,
          {
            height: u(95, sx),
            borderRadius: u(15, sx),
            marginTop: u(-26.67, sx),
            paddingVertical: 0,
            paddingHorizontal: 0,
          },
        ]}
      >
        <Image
          source={image}
          style={{
            width: u(70, sx),
            height: u(70, sx),
            borderRadius: u(15, sx),
            borderWidth: 1,
            borderColor: '#ffe6d5',
            marginLeft: u(14.69, sx),
            marginTop: u(13.32, sx),
            marginBottom: u(11.68, sx),
          }}
          resizeMode="cover"
          accessibilityLabel={name}
        />
        <View style={[styles.storeInfo, { marginLeft: u(12, sx), flex: 1, justifyContent: 'center', height: '100%' }]}>
          <Text
            style={[
              styles.storeName,
              {
                fontSize: u(16, sx),
                lineHeight: u(20, sx),
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {name}
          </Text>
          <Text
            style={[
              styles.storeAddress,
              {
                fontSize: u(12, sx),
                lineHeight: u(15, sx),
                marginTop: u(2, sx),
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {address}
          </Text>
          <View style={[styles.storeTypesRow, { marginTop: u(4, sx) }]}>
            {types.map((type, index) => (
              <React.Fragment key={type}>
                {index > 0 ? (
                  <DotIcon width={u(3.332, sx)} height={u(3.332, sx)} style={{ marginHorizontal: u(6, sx) }} />
                ) : null}
                <Text
                  style={[
                    styles.storeType,
                    {
                      fontSize: u(10, sx),
                      lineHeight: u(12, sx),
                    },
                  ]}
                >
                  {type}
                </Text>
              </React.Fragment>
            ))}
          </View>
        </View>
        {gasPrice ? (
          <View
            style={[
              styles.gasPriceCol,
              {
                borderLeftWidth: 1,
                borderLeftColor: '#ffe6d5',
                minWidth: u(80, sx),
                alignSelf: 'stretch',
                alignItems: 'center',
                justifyContent: 'center',
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', height: u(32, sx), overflow: 'visible' }}>
              <Text style={{ fontSize: u(14, sx), fontFamily: FIGMA_FONT.semibold, color: '#1c1c1c', marginTop: u(2, sx), marginRight: u(4, sx) }}>$</Text>
              <Text
                style={[
                  styles.gasPriceValue,
                  {
                    fontSize: u(32, sx),
                    fontFamily: FIGMA_FONT.dsDigital,
                    color: '#1c1c1c',
                    lineHeight: u(35, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {gasPrice}
              </Text>
            </View>
            <View style={[styles.gasPriceLabelRow, { marginTop: u(4, sx) }]}>
              <GasIcon width={u(6, sx)} height={u(6, sx)} />
              <Text style={[styles.gasPriceLabel, { fontSize: u(7.5, sx), marginLeft: u(3, sx), color: '#888888', fontFamily: FIGMA_FONT.semibold }]}>GAS PRICE</Text>
            </View>
            <Text style={{ fontSize: u(8, sx), color: '#999999', fontFamily: FIGMA_FONT.medium, marginTop: u(1, sx) }}>2 min ago</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function Group1171277972({
  sx,
  name,
  image,
  gasPrice,
  promo,
  rating = "4.8",
  distance = "0.3 mi",
  status = "Open",
  timeAgo = "2 min ago",
}: {
  sx: number;
  name: string;
  image: ImageSourcePropType;
  gasPrice: string | null;
  promo: string;
  rating?: string;
  distance?: string;
  status?: string;
  timeAgo?: string;
}) {
  const StarIcon = HOME_ICONS.starNew;
  const PinIcon = HOME_ICONS.pinNew;
  const DotIcon = HOME_ICONS.dotSeparator;
  const GasIcon = HOME_ICONS.gasPump;
  const CoffeeIcon = HOME_ICONS.coffee;
  const GreenDotIcon = HOME_ICONS.greenDot;

  return (
    <View style={[styles.storeWrap, { width: u(385, sx), marginBottom: u(16, sx) }]}>
      <View
        style={[
          styles.storeBody,
          HOME_CARD_SHADOW,
          {
            minHeight: u(95, sx),
            borderRadius: u(15, sx),
            paddingVertical: u(12, sx),
            paddingHorizontal: u(14, sx),
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#ffffff',
            borderWidth: 1,
            borderColor: '#ffe6d5',
          },
        ]}
      >
        <Image
          source={image}
          style={{
            width: u(70, sx),
            height: u(70, sx),
            borderRadius: u(15, sx),
            borderWidth: 1,
            borderColor: '#ffe6d5',
          }}
          resizeMode="cover"
          accessibilityLabel={name}
        />

        <View style={{ marginLeft: u(12, sx), flex: 1, justifyContent: 'center' }}>
          {/* Top row: Star and Pin details */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(4, sx) }}>
            <StarIcon width={u(10, sx)} height={u(10, sx)} />
            <Text style={{ fontFamily: FIGMA_FONT.medium, fontSize: u(12, sx), color: '#999999', marginLeft: u(4, sx) }}>
              {rating}
            </Text>
            <DotIcon width={u(3, sx)} height={u(3, sx)} style={{ marginHorizontal: u(6, sx) }} />
            <PinIcon width={u(8, sx)} height={u(10, sx)} />
            <Text style={{ fontFamily: FIGMA_FONT.medium, fontSize: u(12, sx), color: '#999999', marginLeft: u(4, sx) }}>
              {distance}
            </Text>
          </View>

          {/* Middle: Title */}
          <Text
            style={[
              styles.storeName,
              {
                fontSize: u(16, sx),
                lineHeight: u(20, sx),
                marginBottom: u(4, sx),
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {name}
          </Text>

          {/* Bottom row: status chip and coffee promo chip */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(6, sx) }}>
            {/* Status chip */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#ecffea',
              borderColor: '#d5ffd3',
              borderWidth: 1,
              borderRadius: u(3, sx),
              paddingHorizontal: u(6, sx),
              height: u(24, sx),
            }}>
              <GreenDotIcon width={u(6, sx)} height={u(6, sx)} style={{ marginRight: u(4, sx) }} />
              <Text style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(12, sx),
                color: '#04C129',
                textTransform: 'capitalize',
              }}>
                {status}
              </Text>
            </View>

            {/* Coffee chip */}
            {promo ? (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#ffe8e3',
                borderColor: '#ffdcd3',
                borderWidth: 1,
                borderRadius: u(3, sx),
                paddingHorizontal: u(6, sx),
                height: u(24, sx),
              }}>
                <CoffeeIcon width={u(12, sx)} height={u(10, sx)} fill="#FF7F26" style={{ marginRight: u(4, sx) }} />
                <Text style={{
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(12, sx),
                  color: '#FF7F26',
                  textTransform: 'capitalize',
                }}>
                  {promo}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Gas price column on the right */}
        {gasPrice ? (
          <View
            style={[
              styles.gasPriceCol,
              {
                borderLeftWidth: 1,
                borderLeftColor: '#ffe6d5',
                minWidth: u(80, sx),
                alignSelf: 'stretch',
                alignItems: 'center',
                justifyContent: 'center',
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', height: u(32, sx), overflow: 'visible' }}>
              <Text style={{ fontSize: u(14, sx), fontFamily: FIGMA_FONT.semibold, color: '#1c1c1c', marginTop: u(2, sx), marginRight: u(4, sx) }}>$</Text>
              <Text
                style={[
                  styles.gasPriceValue,
                  {
                    fontSize: u(32, sx),
                    fontFamily: FIGMA_FONT.dsDigital,
                    color: '#1c1c1c',
                    lineHeight: u(35, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {gasPrice}
              </Text>
            </View>
            <View style={[styles.gasPriceLabelRow, { marginTop: u(4, sx) }]}>
              <GasIcon width={u(6, sx)} height={u(6, sx)} />
              <Text style={[styles.gasPriceLabel, { fontSize: u(7.5, sx), marginLeft: u(3, sx), color: '#888888', fontFamily: FIGMA_FONT.semibold }]}>GAS PRICE</Text>
            </View>
            <Text style={{ fontSize: u(8, sx), color: '#999999', fontFamily: FIGMA_FONT.medium, marginTop: u(1, sx) }}>{timeAgo}</Text>
          </View>
        ) : null}
      </View>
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fefefe',
    borderWidth: 1,
    borderColor: '#ffe6d5',
  },
  searchPlaceholder: {
    fontFamily: FIGMA_FONT.regular,
    color: '#c7c7c7',
    textTransform: 'lowercase',
    flex: 1,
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
  dealCard: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
  },
  dealImageWrap: {
    position: 'relative',
  },
  dealBadge: {
    position: 'absolute',
    backgroundColor: '#ff5b0d',
    height: 22,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  dealBadgeText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#ffffff',
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  dealHeart: {
    position: 'absolute',
  },
  dealPointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dealPoints: {
    fontFamily: FIGMA_FONT.medium,
    color: '#000000',
    textTransform: 'capitalize',
  },
  dealTitle: {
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
    alignItems: 'center',
    backgroundColor: '#fefefe',
    borderWidth: 1,
    borderColor: '#ffe6d5',
  },
  storeInfo: {
    justifyContent: 'center',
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
