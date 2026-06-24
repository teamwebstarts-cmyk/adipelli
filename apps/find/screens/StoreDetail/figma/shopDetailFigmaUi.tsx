import React from 'react';
import {
  Animated,
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import { PRODUCT_CARD_SHADOW } from '@/components/product/productCardAssets';

import {
  SHOP_DETAIL_CARD_SHADOW,
  SHOP_DETAIL_ICONS,
  SHOP_DETAIL_IMAGES,
  SHOP_DETAIL_LAYOUT,
  type ShopDetailStore,
} from './shopDetailScreenAssets';

type ScaleProps = { u: (n: number) => number };

export function ShopDetailHeroHeader({
  u,
  topInset,
  favorited,
  onBack,
  onToggleFavorite,
}: ScaleProps & {
  topInset: number;
  favorited: boolean;
  onBack: () => void;
  onToggleFavorite?: () => void;
}) {
  const L = SHOP_DETAIL_LAYOUT;
  const BackBg = SHOP_DETAIL_ICONS.backBg;
  const BackArrow = SHOP_DETAIL_ICONS.backArrow;
  const HeroHeart = SHOP_DETAIL_ICONS.heroHeart;
  const HeartFilled = SHOP_DETAIL_ICONS.heartFilled;
  const buttonSize = u(L.headerButtonSize);
  const heartIconW = u(L.heroHeartWidth);
  const heartIconH = u(L.heroHeartHeight);

  return (
    <View
      style={{
        position: 'absolute',
        top: topInset + u(L.headerOffsetTop),
        left: u(L.headerSide),
        right: u(L.headerSide),
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 10,
      }}
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[
          styles.heroButton,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: u(L.headerButtonRadius),
          },
        ]}
      >
        <BackBg
          width={buttonSize}
          height={buttonSize}
          style={StyleSheet.absoluteFillObject}
        />
        <BackArrow width={u(7)} height={u(12)} />
      </Pressable>

      <Pressable
        onPress={onToggleFavorite}
        accessibilityRole="button"
        accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
        style={[
          styles.heroButton,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: u(L.headerButtonRadius),
          },
        ]}
      >
        {favorited ? (
          <HeartFilled width={heartIconW} height={heartIconH} />
        ) : (
          <HeroHeart width={heartIconW} height={heartIconH} />
        )}
      </Pressable>
    </View>
  );
}

export function ShopDetailCarouselDots({
  u,
  count,
  activeIndex = 0,
}: ScaleProps & {
  count: number;
  activeIndex?: number;
}) {
  const L = SHOP_DETAIL_LAYOUT;
  if (count <= 1) return null;

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: u(L.carouselDotsTop),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 5,
      }}
      pointerEvents="none"
    >
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={{
            width: u(7.37),
            height: u(7.37),
            borderRadius: u(3.68),
            marginHorizontal: u(6.5),
            backgroundColor: index === activeIndex ? '#fe5200' : '#ffffff',
          }}
        />
      ))}
    </View>
  );
}

export function ShopDetailStoreInfo({
  u,
  store,
  onOpenHoursPress,
  titleFadeOpacity,
  showCategory,
}: ScaleProps & {
  store: ShopDetailStore;
  onOpenHoursPress?: () => void;
  /** Fades category + title while the sticky store-name bar appears on scroll. */
  titleFadeOpacity?: Animated.AnimatedInterpolation<number>;
  /** Hidden when sticky — category sits under the status bar if left visible. */
  showCategory?: boolean;
}) {
  const L = SHOP_DETAIL_LAYOUT;
  const Pin = SHOP_DETAIL_ICONS.locationPin;
  const OpenDot = SHOP_DETAIL_ICONS.openDot;
  const TitleBlock = titleFadeOpacity ? Animated.View : View;
  const TitleText = titleFadeOpacity ? Animated.Text : Text;
  const showCategoryLabel = showCategory !== false;

  return (
    <View style={{ paddingHorizontal: u(L.contentPadX), marginTop: u(L.categoryMarginTop) }}>
      <TitleBlock style={titleFadeOpacity ? { opacity: titleFadeOpacity } : undefined}>
        {showCategoryLabel ? (
          <Text
            style={[
              styles.category,
              {
                fontSize: u(L.categorySize),
                lineHeight: u(L.categoryLineHeight),
                color: L.categoryColor,
              },
            ]}
          >
            {store.category}
          </Text>
        ) : null}

        <TitleText
          style={[
            styles.title,
            {
              fontSize: u(L.titleSize),
              lineHeight: u(L.titleLineHeight),
              color: L.titleColor,
              marginTop: showCategoryLabel ? u(L.categoryToTitleGap) : 0,
            },
          ]}
          numberOfLines={1}
        >
          {store.name}
        </TitleText>
      </TitleBlock>

      <View style={[styles.addressRow, { marginTop: u(L.addressMarginTop) }]}>
        <Pin width={u(13)} height={u(16.25)} />
        <Text
          style={[
            styles.address,
            {
              fontSize: u(L.addressSize),
              lineHeight: u(L.addressLineHeight),
              color: L.addressColor,
              marginLeft: u(L.addressIconGap),
              flex: 1,
              marginRight: u(8),
            },
          ]}
          numberOfLines={1}
        >
          {store.address}
        </Text>

        <Pressable
          onPress={onOpenHoursPress}
          accessibilityRole="button"
          accessibilityLabel={`${store.status}, view opening hours`}
          style={[
            styles.openBadge,
            {
              minWidth: u(L.openBadgeMinWidth),
              minHeight: u(L.openBadgeHeight),
              borderRadius: u(L.openBadgeRadius),
              backgroundColor: L.openBadgeBg,
              paddingHorizontal: u(8),
              paddingVertical: u(L.openBadgePadY),
              gap: u(L.openBadgeGap),
            },
          ]}
        >
          <OpenDot width={u(L.openDotSize)} height={u(L.openDotSize)} />
          <Text
            style={[
              styles.openText,
              {
                fontSize: u(L.openBadgeTextSize),
                lineHeight: u(L.openBadgeTextLineHeight),
                color: L.openBadgeTextColor,
              },
            ]}
          >
            {store.status}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function ShopDetailStatsRow({
  u,
  store,
  screenWidth,
  onRatingPress,
}: ScaleProps & {
  store: ShopDetailStore;
  screenWidth: number;
  onRatingPress?: () => void;
}) {
  const L = SHOP_DETAIL_LAYOUT;
  const Star = SHOP_DETAIL_ICONS.star;
  const statsHeight = u(L.statsHeight);

  return (
    <View style={{ marginTop: u(L.statsMarginTop) }}>
      <View style={[styles.horizontalRule, { width: screenWidth }]} />

      <View style={[styles.statsRow, { height: statsHeight }]}>
        <View style={[styles.statCol, { gap: u(L.statsLabelValueGap) }]}>
          <Text
            style={[
              styles.statLabel,
              { fontSize: u(L.statsLabelSize), lineHeight: u(L.statsLabelLineHeight) },
            ]}
          >
            Distance:
          </Text>
          <Text
            style={[
              styles.statValue,
              { fontSize: u(L.statsValueSize), lineHeight: u(L.statsValueLineHeight) },
            ]}
          >
            {store.distance}
          </Text>
        </View>

        <View style={[styles.statDivider, { height: statsHeight }]} />

        <View style={[styles.statCol, { gap: u(L.statsLabelValueGap) }]}>
          <Text
            style={[
              styles.statLabel,
              { fontSize: u(L.statsLabelSize), lineHeight: u(L.statsLabelLineHeight) },
            ]}
          >
            Drive:
          </Text>
          <Text
            style={[
              styles.statValue,
              { fontSize: u(L.statsValueSize), lineHeight: u(L.statsValueLineHeight) },
            ]}
          >
            {store.driveTime}
          </Text>
        </View>

        <View style={[styles.statDivider, { height: statsHeight }]} />

        <Pressable
          style={[styles.statCol, { gap: u(L.statsLabelValueGap) }]}
          onPress={onRatingPress}
          disabled={!onRatingPress}
          accessibilityRole="button"
          accessibilityLabel="View ratings and reviews"
        >
          <Text
            style={[
              styles.statLabel,
              styles.ratingLabel,
              { fontSize: u(L.statsLabelSize), lineHeight: u(L.statsLabelLineHeight) },
            ]}
          >
            {store.ratingLabel}
          </Text>
          <View style={styles.ratingValueRow}>
            <Text
              style={[
                styles.statValue,
                { fontSize: u(L.statsValueSize), lineHeight: u(L.statsValueLineHeight) },
              ]}
            >
              {store.rating}
            </Text>
            <Star width={u(13.47)} height={u(13.47)} style={{ marginLeft: u(4) }} />
          </View>
        </Pressable>
      </View>

      <View style={[styles.horizontalRule, { width: screenWidth }]} />
    </View>
  );
}

export function ShopDetailActionRow({
  u,
  onDirections,
  onShare,
}: ScaleProps & {
  onDirections?: () => void;
  onShare?: () => void;
}) {
  const L = SHOP_DETAIL_LAYOUT;
  const Directions = SHOP_DETAIL_ICONS.directions;
  const Share = SHOP_DETAIL_ICONS.share;

  return (
    <View
      style={[
        styles.actionsRow,
        {
          paddingHorizontal: u(L.contentPadX),
          marginTop: u(L.actionsMarginTop),
          gap: u(11),
        },
      ]}
    >
      <Pressable
        onPress={onDirections}
        accessibilityRole="button"
        accessibilityLabel="Get directions"
        style={({ pressed }) => [
          styles.directionsButton,
          SHOP_DETAIL_CARD_SHADOW,
          {
            width: u(L.directionsWidth),
            height: u(L.directionsHeight),
            borderRadius: u(L.directionsRadius),
            opacity: pressed ? 0.92 : 1,
          },
        ]}
      >
        <Directions width={u(L.directionsIconSize)} height={u(L.directionsIconSize)} />
        <Text
          style={[
            styles.directionsText,
            {
              fontSize: u(16),
              lineHeight: u(23),
              marginLeft: u(10),
              letterSpacing: u(1),
            },
          ]}
        >
          get directions
        </Text>
      </Pressable>

      <ProductCardShadowShell
        u={u}
        borderRadius={L.shareButtonRadius}
        style={{
          width: u(L.shareButtonWidth),
          height: u(L.shareButtonHeight),
        }}
      >
        <Pressable
          onPress={onShare}
          accessibilityRole="button"
          accessibilityLabel="Share store"
          style={({ pressed }) => [
            styles.shareButton,
            {
              width: '100%',
              height: '100%',
              borderRadius: u(L.shareButtonRadius),
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <Share width={u(L.shareIconWidth)} height={u(L.shareIconHeight)} />
        </Pressable>
      </ProductCardShadowShell>
    </View>
  );
}

export function ShopDetailRewardsBanner({
  u,
  onGetStarted,
}: ScaleProps & {
  onGetStarted?: () => void;
}) {
  const L = SHOP_DETAIL_LAYOUT;
  const Beans = SHOP_DETAIL_ICONS.rewardsBeans;

  return (
    <View
      style={{
        paddingHorizontal: u(L.contentPadX),
        marginTop: u(L.rewardsMarginTop),
      }}
    >
      <View
        style={{
          width: u(L.rewardsWidth),
          height: u(L.rewardsHeight),
          position: 'relative',
          overflow: 'visible',
        }}
      >
        <View
          style={[
            styles.rewardsShadowLayer,
            PRODUCT_CARD_SHADOW,
            {
              borderRadius: u(L.rewardsRadius),
              top: u(10),
              left: u(10),
              right: u(10),
              bottom: u(10),
            },
          ]}
        />

        <View
          style={[
            styles.rewardsOuter,
            {
              width: u(L.rewardsWidth),
              height: u(L.rewardsHeight),
              borderRadius: u(L.rewardsRadius),
              borderWidth: 1,
              borderColor: L.rewardsBorderColor,
              zIndex: 1,
            },
          ]}
        >
          <LinearGradient
            colors={['#ffebe2', '#ff8246']}
            start={{ x: 0.1, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[
              StyleSheet.absoluteFillObject,
              { borderRadius: u(L.rewardsRadius) },
            ]}
          />

          <View
            style={[
              styles.rewardsInner,
              {
                left: u(L.rewardsInnerLeft),
                top: u(L.rewardsInnerTop),
                width: u(L.rewardsInnerWidth),
                height: u(L.rewardsInnerHeight),
                borderRadius: u(L.rewardsInnerRadius),
                borderColor: L.rewardsInnerBorderColor,
              },
            ]}
          />

          <Image
            source={SHOP_DETAIL_IMAGES.rewardsCoffee}
            style={{
              position: 'absolute',
              left: u(L.rewardsCoffeeLeft),
              top: u(L.rewardsCoffeeTop),
              width: u(L.rewardsCoffeeWidth),
              height: u(L.rewardsCoffeeHeight),
            }}
            resizeMode="contain"
            accessibilityLabel="Coffee reward"
          />

          <View
            style={{
              position: 'absolute',
              left: u(L.rewardsBeansLeft),
              top: u(L.rewardsBeansTop),
            }}
            pointerEvents="none"
          >
            <Beans width={u(L.rewardsBeansWidth)} height={u(L.rewardsBeansHeight)} />
          </View>

          <Text
            style={[
              styles.rewardsEyebrow,
              {
                position: 'absolute',
                left: u(L.rewardsTextLeft),
                top: u(L.rewardsEyebrowTop),
                width: u(L.rewardsTitleWidth),
                fontSize: u(10),
                lineHeight: u(L.rewardsEyebrowLineHeight),
              },
            ]}
          >
            REWARDS PROGRAM
          </Text>
          <Text
            style={[
              styles.rewardsTitle,
              {
                position: 'absolute',
                left: u(L.rewardsTextLeft),
                top: u(L.rewardsTitleTop),
                width: u(L.rewardsTitleWidth),
                fontSize: u(20),
                lineHeight: u(23),
              },
            ]}
          >
            Coffee Streak
          </Text>
          <Text
            style={[
              styles.rewardsBody,
              {
                position: 'absolute',
                left: u(L.rewardsTextLeft),
                top: u(L.rewardsBodyTop),
                width: u(L.rewardsBodyWidth),
                fontSize: u(12),
                lineHeight: u(15),
              },
            ]}
          >
            Buy 7 days in a row-unlock a free coffee
          </Text>
          <Text
            onPress={onGetStarted}
            accessibilityRole="link"
            accessibilityLabel="Get Started"
            style={[
              styles.rewardsLink,
              {
                position: 'absolute',
                left: u(L.rewardsTextLeft),
                top: u(L.rewardsCtaTop),
                fontSize: u(12),
                lineHeight: u(14),
              },
            ]}
          >
            Get Started
          </Text>
        </View>
      </View>
    </View>
  );
}

export function ShopDetailProductsHeader({
  u,
  viewMode,
  onToggleViewMode,
}: ScaleProps & {
  viewMode: 'grid' | 'list';
  onToggleViewMode: (mode: 'grid' | 'list') => void;
}) {
  const L = SHOP_DETAIL_LAYOUT;
  const GridIcon = SHOP_DETAIL_ICONS.viewGrid;
  const ListIcon = SHOP_DETAIL_ICONS.viewList;

  return (
    <View
      style={[
        styles.productsHeaderRow,
        {
          paddingHorizontal: u(L.contentPadX),
          marginTop: u(L.productsHeaderMarginTop),
        },
      ]}
    >
      <Text
        style={[
          styles.productsTitle,
          { fontSize: u(L.productsTitleSize), lineHeight: u(35) },
        ]}
      >
        Products list
      </Text>

      <View style={styles.viewToggleRow}>
        <Pressable
          onPress={() => onToggleViewMode('grid')}
          accessibilityRole="button"
          accessibilityLabel="Grid view"
          accessibilityState={{ selected: viewMode === 'grid' }}
          hitSlop={6}
        >
          <GridIcon
            width={u(26)}
            height={u(26)}
            color={viewMode === 'grid' ? FIGMA_COLORS.primary : '#8e8e8e'}
          />
        </Pressable>

        <Pressable
          onPress={() => onToggleViewMode('list')}
          accessibilityRole="button"
          accessibilityLabel="List view"
          accessibilityState={{ selected: viewMode === 'list' }}
          hitSlop={6}
          style={{ marginLeft: u(10) }}
        >
          <ListIcon
            width={u(26)}
            height={u(26)}
            color={viewMode === 'list' ? FIGMA_COLORS.primary : '#8e8e8e'}
          />
        </Pressable>
      </View>
    </View>
  );
}

export function ShopDetailFlashSaleCarousel({
  u,
  banners,
}: ScaleProps & { banners: readonly ImageSourcePropType[] }) {
  const L = SHOP_DETAIL_LAYOUT;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingLeft: u(L.flashSalePadLeft),
        paddingRight: u(L.contentPadX),
        gap: u(L.flashSaleGap),
      }}
      style={{ marginTop: u(L.flashSaleMarginTop) }}
    >
      {banners.map((banner, index) => (
        <Image
          key={`flash-sale-${index}`}
          source={banner}
          style={{
            width: u(L.flashSaleWidth),
            height: u(L.flashSaleHeight),
            borderRadius: u(L.flashSaleRadius),
          }}
          resizeMode="cover"
          accessibilityLabel="Flash sale promotion"
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heroButton: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  category: {
    fontFamily: FIGMA_FONT.regular,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    textTransform: 'capitalize',
  },
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  openText: {
    fontFamily: FIGMA_FONT.medium,
    textTransform: 'capitalize',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  address: {
    fontFamily: FIGMA_FONT.medium,
    textTransform: 'capitalize',
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCol: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontFamily: FIGMA_FONT.regular,
    color: '#000000',
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  ratingLabel: {
    textDecorationLine: 'underline',
  },
  statValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  ratingValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: SHOP_DETAIL_LAYOUT.statsDividerColor,
  },
  horizontalRule: {
    height: 1,
    backgroundColor: '#eeeeee',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  directionsButton: {
    backgroundColor: '#fe5200',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  directionsText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#ffffff',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  shareButton: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
    borderColor: '#ffe6d5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardsShadowLayer: {
    position: 'absolute',
    backgroundColor: '#ffebe2',
    zIndex: 0,
  },
  rewardsOuter: {
    overflow: 'hidden',
    position: 'relative',
  },
  rewardsInner: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.23)',
    backgroundColor: 'transparent',
  },
  rewardsEyebrow: {
    fontFamily: FIGMA_FONT.medium,
    color: '#63270b',
    textTransform: 'uppercase',
  },
  rewardsTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#1f0a00',
    textTransform: 'capitalize',
  },
  rewardsBody: {
    fontFamily: FIGMA_FONT.regular,
    color: '#401414',
  },
  rewardsLink: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#fe5200',
    textDecorationLine: 'underline',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  productsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productsTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  viewToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
