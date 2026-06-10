import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import { HomeStoreCard } from '../Dashboard/figma/homeFigmaUi';
import { HOME_ICONS } from '../Dashboard/figma/homeScreenAssets';
import type { HomeStoreCardData } from '../Dashboard/figma/homeStoreCardAssets';

import StoredDealsTabIcon from '../../assets/icons/deals/stored-deals-icon.svg';
import ForYouTabIcon from '../../assets/icons/deals/for-you-icon.svg';
import BasketIcon from '../../assets/icons/deals/basket-icon.svg';

import {
  FAVOURITES_COPY,
  FAVOURITES_LAYOUT,
  type FavouritesTabId,
} from './myFavouritesScreenAssets';

export const DEALS_MAIN_LAYOUT = {
  tabSwitcherHeight: 60,
  tabSwitcherRadius: 10,
  tabSwitcherBorder: '#ebebeb',
  tabActiveHeight: 50,
  tabActiveBg: '#fe5200',
} as const;

export const DEALS_ICONS = {
  forYou: ForYouTabIcon,
  stored: StoredDealsTabIcon,
  basket: BasketIcon,
} as const;

type ScaleProps = { u: (n: number) => number };

export function FavouritesTabSwitcher({
  u,
  activeTab,
  onTabChange,
  width,
}: ScaleProps & {
  activeTab: FavouritesTabId;
  onTabChange: (tab: FavouritesTabId) => void;
  width: number;
}) {
  const L = DEALS_MAIN_LAYOUT;
  const StoresIcon = DEALS_ICONS.stored;
  const ProductsIcon = DEALS_ICONS.forYou;

  return (
    <View
      style={[
        styles.tabOuter,
        {
          width: u(width),
          height: u(L.tabSwitcherHeight),
          borderRadius: u(L.tabSwitcherRadius),
          borderColor: L.tabSwitcherBorder,
        },
      ]}
    >
      <Pressable
        onPress={() => onTabChange('stores')}
        accessibilityRole="button"
        accessibilityLabel={FAVOURITES_COPY.tabStores}
        accessibilityState={{ selected: activeTab === 'stores' }}
        style={[
          styles.tabInner,
          activeTab === 'stores' && [
            styles.tabActive,
            {
              height: u(L.tabActiveHeight),
              borderRadius: u(L.tabSwitcherRadius),
              backgroundColor: L.tabActiveBg,
            },
          ],
        ]}
      >
        <StoresIcon
          width={u(20)}
          height={u(18)}
          color={activeTab === 'stores' ? '#ffffff' : '#070606'}
        />
        <Text
          style={[
            styles.tabLabel,
            {
              fontSize: u(14),
              marginLeft: u(6),
              color: activeTab === 'stores' ? '#ffffff' : '#070606',
              fontFamily: activeTab === 'stores' ? FIGMA_FONT.medium : FIGMA_FONT.regular,
            },
          ]}
        >
          {FAVOURITES_COPY.tabStores}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => onTabChange('products')}
        accessibilityRole="button"
        accessibilityLabel={FAVOURITES_COPY.tabProducts}
        accessibilityState={{ selected: activeTab === 'products' }}
        style={[
          styles.tabInner,
          activeTab === 'products' && [
            styles.tabActive,
            {
              height: u(L.tabActiveHeight),
              borderRadius: u(L.tabSwitcherRadius),
              backgroundColor: L.tabActiveBg,
            },
          ],
        ]}
      >
        <ProductsIcon
          width={u(16)}
          height={u(19)}
          color={activeTab === 'products' ? '#ffffff' : '#070606'}
        />
        <Text
          style={[
            styles.tabLabel,
            {
              fontSize: u(14),
              marginLeft: u(6),
              color: activeTab === 'products' ? '#ffffff' : '#070606',
              fontFamily: activeTab === 'products' ? FIGMA_FONT.medium : FIGMA_FONT.regular,
            },
          ]}
        >
          {FAVOURITES_COPY.tabProducts}
        </Text>
      </Pressable>
    </View>
  );
}

export function FavoriteStoreCardRow({
  u,
  sx,
  store,
  onPress,
  onRemoveFavorite,
}: ScaleProps & {
  sx: number;
  store: HomeStoreCardData;
  onPress?: () => void;
  onRemoveFavorite?: () => void;
}) {
  const L = FAVOURITES_LAYOUT;
  const HeartIcon = HOME_ICONS.heart;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        marginBottom: u(L.storeCardGap),
      }}
    >
      <HomeStoreCard
        sx={sx}
        marginBottom={0}
        onPress={onPress}
        {...store}
      />
      <Pressable
        onPress={onRemoveFavorite}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${store.name} from favourites`}
        style={{
          position: 'absolute',
          right: u(L.favoriteHeartRight),
          top: u(L.favoriteHeartTop),
        }}
      >
        <HeartIcon width={u(L.favoriteHeartWidth)} height={u(L.favoriteHeartHeight)} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tabOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    padding: 5,
    alignSelf: 'center',
  },
  tabInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  tabActive: {
    shadowColor: '#E9E9E9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 22.5,
    elevation: 6,
  },
  tabLabel: {
    textTransform: 'capitalize',
  },
});
