import {
  TRENDING_PRODUCT_IMAGES,
  type TrendingProductCardData,
} from '@/components/trending-product';
import type { HomeStoreCardData } from './homeStoreCardAssets';
import { HOME_ASSETS } from './homeScreenAssets';

/** Figma 507:2110 — Search Store populated screen. */
export const SEARCH_SCREEN_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  titleToSearchGap: 32.29,
  sectionGap: 24,
  storeCardGap: 10.79,
  homeIndicatorWidth: 148.373,
  homeIndicatorHeight: 5.707,
} as const;

export const SEARCH_SCREEN_COPY = {
  title: 'Search Store',
  placeholder: 'search stores,products...',
  popularLight: 'Popular',
  popularBold: 'Nearby',
  trendingLight: 'Trending',
  trendingBold: 'Products',
} as const;

/** Figma 507:2110 — two nearby store cards (retail-time + gas-station). */
export const SEARCH_NEARBY_STORES: readonly HomeStoreCardData[] = [
  {
    id: 'search-zenvista',
    name: 'Zenvista Store',
    image: HOME_ASSETS.storeZenvistaNew,
    promo: 'Free Coffee',
    status: 'Open',
    rating: '4.8',
    distance: '0.3 mi',
    eta: '9min',
    variant: 'retail-time',
  },
  {
    id: 'search-texaco',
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

/** Figma 731:1335 / 731:1359 — exact copy + Figma-exported images. */
export const SEARCH_TRENDING_PRODUCTS: readonly TrendingProductCardData[] = [
  {
    id: 'search-croissant',
    title: 'Fresh Croissant Combo',
    description: 'Buttery croissants baked fresh daily',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.freshCroissantCombo,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    points: '500',
    favorited: false,
  },
  {
    id: 'search-donut',
    title: 'Donut Box',
    description: 'Assorted glazed donuts - 12 pack',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.donutBox,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    favorited: false,
  },
  {
    id: 'search-energy',
    title: 'Energy Drink Combo',
    description: '4-pack energy drinks - boost your day',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.energyDrinkCombo,
    price: '$12.99',
    originalPrice: '$21.99',
    favorited: false,
  },
] as const;
