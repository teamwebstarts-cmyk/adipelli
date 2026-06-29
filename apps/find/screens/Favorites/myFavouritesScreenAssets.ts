import type { TrendingProductCardData } from '@/components/trending-product';
import { TRENDING_PRODUCT_IMAGES } from '@/components/trending-product';

import { HOME_ASSETS } from '../Dashboard/figma/homeScreenAssets';
import type { HomeStoreCardData } from '../Dashboard/figma/homeStoreCardAssets';

/** Figma 559:10222 / 887:2801 — My Favourites (428×926). */
export const FAVOURITES_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  subtitleSize: 16,
  subtitleColor: '#191818',
  subtitleLineHeight: 24,
  subtitleMarginTop: 6,
  subtitleMarginBottom: 15,
  tabMarginTop: 12,
  tabMarginBottom: 16,
  titleGapAfterBackButton: 23.74,
  storeCardGap: 10,
  emptyMarginTop: 48,
  favoriteHeartRight: 10,
  favoriteHeartTop: 11,
  favoriteHeartWidth: 24,
  favoriteHeartHeight: 20,
} as const;

export const FAVOURITES_COPY = {
  title: 'My Favourites',
  subtitle: 'Stores & products you\'ve saved',
  tabStores: 'Stores',
  tabProducts: 'Products',
} as const;

/** Shared mascot empty state — shown when stores and/or products lists are empty. */
export const FAVOURITES_EMPTY_COPY = {
  title: 'No Favorites yet',
  description:
    'Start exploring stores and tap the heart icon\nto save your favorites!',
} as const;

export type FavouritesTabId = 'stores' | 'products';

export const FAVOURITE_STORES: readonly HomeStoreCardData[] = [
  {
    id: 'fav-zenvista',
    name: 'Zenvista Store',
    image: HOME_ASSETS.storeZenvistaNew,
    promo: 'Free Coffee',
    status: 'Open',
    rating: '4.8',
    distance: '0.3 mi',
    variant: 'retail-inline',
  },
  {
    id: 'fav-texaco',
    name: 'Texaco Gas Station',
    image: HOME_ASSETS.storeTexacoNew,
    promo: 'Free Coffee',
    status: 'Closed',
    rating: '4.8',
    distance: '0.3 mi',
    gasPrice: '2.00',
    variant: 'gas-station',
  },
] as const;

export const FAVOURITE_PRODUCTS: readonly TrendingProductCardData[] = [
  {
    id: 'fav-chocolate-cake',
    title: 'Chocolate Truffle Cake',
    description: 'Rich chocolate chocolate cake with truffle frosting',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.fallback,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    favorited: true,
  },
  {
    id: 'fav-croissant',
    title: 'Fresh Croissant Combo',
    description: 'Buttery croissants baked fresh daily',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.fallback,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    // Mocked points removed — favorites can only show coins for items
    // that are part of an active promo. This entry is not a promo in
    // the seed data, so the coin UI stays hidden.
    favorited: true,
  },
  {
    id: 'fav-donut',
    title: 'Donut Box',
    description: 'Assorted glazed donuts - 12 pack',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.fallback,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    favorited: true,
  },
  {
    id: 'fav-energy',
    title: 'Energy Drink Combo',
    description: '4-pack energy drinks - boost your day',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.fallback,
    price: '$12.99',
    originalPrice: '$21.99',
    favorited: true,
  },
] as const;
