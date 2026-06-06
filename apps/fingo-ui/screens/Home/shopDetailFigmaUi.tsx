import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';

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
  const Heart = favorited ? SHOP_DETAIL_ICONS.heart : SHOP_DETAIL_ICONS.heartOutline;

  return (
    <View
      style={{
        position: 'absolute',
        top: topInset + u(L.headerTop - 47),
        left: u(L.headerSide),
        right: u(L.headerSide),
        flexDirection: 'row',
        justifyContent: 'space-between',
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
            width: u(L.headerButtonSize),
            height: u(L.headerButtonSize),
            borderRadius: u(L.headerButtonRadius),
          },
        ]}
      >
        <BackBg
          width={u(L.headerButtonSize)}
          height={u(L.headerButtonSize)}
          style={StyleSheet.absoluteFillObject}
        />
        <BackArrow width={u(8)} height={u(13)} />
      </Pressable>

      <Pressable
        onPress={onToggleFavorite}
        accessibilityRole="button"
        accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
        style={[
          styles.heroButton,
          {
            width: u(L.headerButtonSize),
            height: u(L.headerButtonSize),
            borderRadius: u(L.headerButtonRadius),
          },
        ]}
      >
        <BackBg
          width={u(L.headerButtonSize)}
          height={u(L.headerButtonSize)}
          style={StyleSheet.absoluteFillObject}
        />
        <Heart width={u(18)} height={u(15)} />
      </Pressable>
    </View>
  );
}

export function ShopDetailCarouselDots({ u }: ScaleProps) {
  const L = SHOP_DETAIL_LAYOUT;
  return (
    <View
      style={[
        styles.dotsRow,
        {
          marginTop: u(L.carouselDotsTop - L.heroHeight),
          width: u(L.carouselDotsWidth),
          height: u(L.carouselDotsHeight),
        },
      ]}
    >
      <View style={[styles.dot, styles.dotActive, { width: u(18), height: u(7), borderRadius: u(4) }]} />
      <View style={[styles.dot, { width: u(7), height: u(7), borderRadius: u(4), marginLeft: u(4) }]} />
      <View style={[styles.dot, { width: u(7), height: u(7), borderRadius: u(4), marginLeft: u(4) }]} />
    </View>
  );
}

export function ShopDetailStoreInfo({
  u,
  store,
}: ScaleProps & { store: ShopDetailStore }) {
  const L = SHOP_DETAIL_LAYOUT;
  const Pin = SHOP_DETAIL_ICONS.locationPin;
  const OpenDot = SHOP_DETAIL_ICONS.openDot;

  return (
    <View style={{ paddingHorizontal: u(L.contentPadX), marginTop: u(12) }}>
      <Text
        style={[
          styles.category,
          {
            fontSize: u(L.categorySize),
            lineHeight: u(33),
            color: L.categoryColor,
          },
        ]}
      >
        {store.category}
      </Text>

      <View style={styles.titleRow}>
        <Text
          style={[
            styles.title,
            {
              fontSize: u(L.titleSize),
              lineHeight: u(33),
              color: L.titleColor,
              flex: 1,
              paddingRight: u(72),
            },
          ]}
        >
          {store.name}
        </Text>

        <View
          style={[
            styles.openBadge,
            {
              width: u(L.openBadgeWidth),
              height: u(L.openBadgeHeight),
              borderRadius: u(L.openBadgeRadius),
              backgroundColor: L.openBadgeBg,
            },
          ]}
        >
          <OpenDot width={u(6)} height={u(6)} />
          <Text
            style={[
              styles.openText,
              {
                fontSize: u(L.openBadgeTextSize),
                lineHeight: u(33),
                color: L.openBadgeTextColor,
                marginLeft: u(6),
              },
            ]}
          >
            {store.status}
          </Text>
        </View>
      </View>

      <View style={[styles.addressRow, { marginTop: u(4) }]}>
        <Pin width={u(8)} height={u(10)} />
        <Text
          style={[
            styles.address,
            {
              fontSize: u(L.addressSize),
              lineHeight: u(33),
              color: L.addressColor,
              marginLeft: u(8),
            },
          ]}
          numberOfLines={1}
        >
          {store.address}
        </Text>
      </View>
    </View>
  );
}

export function ShopDetailStatsRow({
  u,
  store,
}: ScaleProps & { store: ShopDetailStore }) {
  const L = SHOP_DETAIL_LAYOUT;
  const Star = SHOP_DETAIL_ICONS.star;

  return (
    <View style={{ paddingHorizontal: u(L.contentPadX), marginTop: u(20) }}>
      <View style={[styles.statsRow, { height: u(L.statsHeight) }]}>
        <View style={styles.statCol}>
          <Text style={[styles.statLabel, { fontSize: u(L.statsLabelSize), lineHeight: u(33) }]}>
            Distance:
          </Text>
          <Text style={[styles.statValue, { fontSize: u(L.statsValueSize), lineHeight: u(33) }]}>
            {store.distance}
          </Text>
        </View>

        <View style={[styles.statDivider, { height: u(L.statsHeight) }]} />

        <View style={styles.statCol}>
          <Text style={[styles.statLabel, { fontSize: u(L.statsLabelSize), lineHeight: u(33) }]}>
            Drive:
          </Text>
          <Text style={[styles.statValue, { fontSize: u(L.statsValueSize), lineHeight: u(33) }]}>
            {store.driveTime}
          </Text>
        </View>

        <View style={[styles.statDivider, { height: u(L.statsHeight) }]} />

        <View style={styles.statCol}>
          <Text
            style={[
              styles.statLabel,
              styles.ratingLabel,
              { fontSize: u(L.statsLabelSize), lineHeight: u(33) },
            ]}
          >
            {store.ratingLabel}
          </Text>
          <View style={styles.ratingValueRow}>
            <Text style={[styles.statValue, { fontSize: u(L.statsValueSize), lineHeight: u(33) }]}>
              {store.rating}
            </Text>
            <Star width={u(14)} height={u(14)} style={{ marginLeft: u(4) }} />
          </View>
        </View>
      </View>

      <View style={[styles.horizontalRule, { marginTop: u(4) }]} />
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
          marginTop: u(20),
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
        <Directions width={u(16)} height={u(16)} />
        <Text
          style={[
            styles.directionsText,
            { fontSize: u(16), lineHeight: u(23), marginLeft: u(10), letterSpacing: u(1) },
          ]}
        >
          get directions
        </Text>
      </Pressable>

      <Pressable
        onPress={onShare}
        accessibilityRole="button"
        accessibilityLabel="Share store"
        style={({ pressed }) => [
          styles.shareButton,
          SHOP_DETAIL_CARD_SHADOW,
          {
            width: u(L.shareButtonSize),
            height: u(L.directionsHeight),
            borderRadius: u(10),
            opacity: pressed ? 0.92 : 1,
          },
        ]}
      >
        <Share width={u(22)} height={u(22)} />
      </Pressable>
    </View>
  );
}

export function ShopDetailRewardsBanner({
  u,
  onStartDeals,
}: ScaleProps & { onStartDeals?: () => void }) {
  const L = SHOP_DETAIL_LAYOUT;
  const Planet = SHOP_DETAIL_ICONS.planetDeco;

  return (
    <View style={{ paddingHorizontal: u(L.contentPadX), marginTop: u(20) }}>
      <View
        style={[
          styles.rewardsOuter,
          SHOP_DETAIL_CARD_SHADOW,
          {
            width: u(L.rewardsWidth),
            height: u(L.rewardsHeight),
            borderRadius: u(L.rewardsRadius),
          },
        ]}
      >
        <LinearGradient
          colors={['#ffebe2', '#ff8246']}
          start={{ x: 0.1, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[
            StyleSheet.absoluteFillObject,
            { borderRadius: u(L.rewardsRadius), borderWidth: 1, borderColor: 'rgba(254,82,0,0.25)' },
          ]}
        />

        <View
          style={[
            styles.rewardsInner,
            SHOP_DETAIL_CARD_SHADOW,
            {
              left: u(10),
              right: u(10),
              top: u(8),
              bottom: u(8),
              borderRadius: u(L.rewardsInnerRadius),
            },
          ]}
        />

        <View style={{ position: 'absolute', left: u(12), top: u(10), opacity: 0.35 }}>
          <Planet width={u(34)} height={u(142)} />
        </View>

        <Image
          source={SHOP_DETAIL_IMAGES.rewardsCoffee}
          style={{
            position: 'absolute',
            left: u(21),
            top: u(22),
            width: u(122),
            height: u(110),
          }}
          resizeMode="contain"
          accessibilityLabel="Coffee reward"
        />

        <View style={{ position: 'absolute', left: u(152), top: u(18), right: u(16) }}>
          <Text
            style={[
              styles.rewardsEyebrow,
              { fontSize: u(10), lineHeight: u(23), marginBottom: u(2) },
            ]}
          >
            REWARDS PROGRAM
          </Text>
          <Text style={[styles.rewardsTitle, { fontSize: u(20), lineHeight: u(23) }]}>
            Coffee Streak
          </Text>
          <Text
            style={[
              styles.rewardsBody,
              { fontSize: u(12), lineHeight: u(15), marginTop: u(8), maxWidth: u(161) },
            ]}
          >
            Buy 7 days in a row-unlock a free coffee
          </Text>
          <Pressable
            onPress={onStartDeals}
            accessibilityRole="button"
            accessibilityLabel="Start Deals"
            style={{ marginTop: u(10), alignSelf: 'flex-start' }}
          >
            <Text style={[styles.rewardsLink, { fontSize: u(12), lineHeight: u(15) }]}>
              Start Deals
            </Text>
          </Pressable>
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

  return (
    <View
      style={[
        styles.productsHeaderRow,
        {
          paddingHorizontal: u(L.contentPadX),
          marginTop: u(24),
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
          style={[
            styles.viewToggleBtn,
            viewMode === 'grid' && styles.viewToggleBtnActive,
            { width: u(28), height: u(28), borderRadius: u(6) },
          ]}
        >
          <View style={styles.gridIcon}>
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                style={[
                  styles.gridIconCell,
                  {
                    width: u(5),
                    height: u(5),
                    borderRadius: u(1),
                    backgroundColor: viewMode === 'grid' ? '#fe5200' : '#808080',
                  },
                ]}
              />
            ))}
          </View>
        </Pressable>

        <Pressable
          onPress={() => onToggleViewMode('list')}
          accessibilityRole="button"
          accessibilityLabel="List view"
          accessibilityState={{ selected: viewMode === 'list' }}
          style={[
            styles.viewToggleBtn,
            viewMode === 'list' && styles.viewToggleBtnActive,
            { width: u(28), height: u(28), borderRadius: u(6), marginLeft: u(8) },
          ]}
        >
          <View style={styles.listIcon}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={{
                  width: u(14),
                  height: u(2),
                  borderRadius: u(1),
                  backgroundColor: viewMode === 'list' ? '#fe5200' : '#808080',
                  marginBottom: i < 2 ? u(3) : 0,
                }}
              />
            ))}
          </View>
        </Pressable>
      </View>
    </View>
  );
}

export function ShopDetailFilterRow({
  u,
  filters,
  selected,
  onSelect,
}: ScaleProps & {
  filters: readonly string[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  const L = SHOP_DETAIL_LAYOUT;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: u(L.contentPadX),
        paddingTop: u(L.filterTopGap),
        gap: u(10),
      }}
    >
      {filters.map((label) => {
        const isActive = label === selected;
        return (
          <Pressable
            key={label}
            onPress={() => onSelect(label)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={label}
            style={[
              styles.filterChip,
              isActive ? styles.filterChipActive : styles.filterChipInactive,
              {
                height: u(L.filterHeight),
                borderRadius: u(L.filterRadius),
                paddingHorizontal: u(14),
              },
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                isActive && styles.filterChipTextActive,
                { fontSize: u(14), lineHeight: isActive ? u(20) : u(33) },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heroButton: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dotsRow: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  dotActive: {
    backgroundColor: '#ffffff',
  },
  category: {
    fontFamily: FIGMA_FONT.regular,
    textTransform: 'uppercase',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    textTransform: 'capitalize',
  },
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  openText: {
    fontFamily: FIGMA_FONT.medium,
    textTransform: 'capitalize',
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
  },
  shareButton: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
    borderColor: '#ffe6d5',
    alignItems: 'center',
    justifyContent: 'center',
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
  viewToggleBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewToggleBtnActive: {
    backgroundColor: 'rgba(254,82,0,0.08)',
  },
  gridIcon: {
    width: 14,
    height: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'space-between',
  },
  gridIconCell: {},
  listIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChip: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipInactive: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e5e5',
  },
  filterChipActive: {
    backgroundColor: '#fe5200',
    borderWidth: 1,
    borderColor: '#fe5200',
  },
  filterChipText: {
    fontFamily: FIGMA_FONT.regular,
    color: '#474747',
    textTransform: 'capitalize',
  },
  filterChipTextActive: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
  },
});
