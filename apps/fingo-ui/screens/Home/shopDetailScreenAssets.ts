import type { ImageSourcePropType } from 'react-native';

import type { ShopProductCardData } from '@/components/product';

import ShareIcon from '@/assets/icons/prodcut details icons/icon-share.svg';
import HeroBackBgIcon from '@/assets/icons/prodcut details icons/hero-back-bg.svg';
import HeroBackArrowIcon from '@/assets/icons/prodcut details icons/Vector.svg';
import DirectionsIcon from '@/assets/icons/home scree/map-icon-orange.svg';
import LocationPinIcon from '@/assets/icons/home scree/location-pin-orange-small.svg';
import StarIcon from '@/assets/icons/home scree/star_new.svg';
import HeartIcon from '@/assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '@/assets/icons/home scree/Group-Outline.svg';
import GreenDotIcon from '@/assets/icons/home scree/green_dot.svg';
import PlanetDecoIcon from '@/assets/icons/home scree/Planet.svg';

import { HOME_ASSETS } from './homeScreenAssets';
import { HOME_CARD_SHADOW } from './homeFigmaUi';

/** Figma 517:3901 — Shop Detail (428×926). */
export const SHOP_DETAIL_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.35,
  contentWidth: 385,
  heroHeight: 285.944,
  heroOverlayHeight: 239.764,
  headerButtonSize: 35,
  headerButtonRadius: 10,
  headerTop: 39,
  headerSide: 21.21,
  carouselDotsTop: 258.53,
  carouselDotsWidth: 61.904,
  carouselDotsHeight: 7.368,
  categoryTop: 313.63,
  categorySize: 14,
  categoryColor: '#808080',
  titleTop: 338.47,
  titleSize: 26,
  titleColor: '#141414',
  addressTop: 378.2,
  addressSize: 16,
  addressColor: '#333333',
  openBadgeWidth: 64.344,
  openBadgeHeight: 30,
  openBadgeRadius: 3,
  openBadgeBg: '#d8f2e3',
  openBadgeTextColor: '#04c129',
  openBadgeTextSize: 12,
  statsTop: 424.53,
  statsHeight: 71.833,
  statsLabelSize: 12,
  statsValueSize: 18,
  statsDividerColor: '#eeeeee',
  actionsTop: 516.14,
  directionsWidth: 310,
  directionsHeight: 60,
  directionsRadius: 13,
  shareButtonSize: 63.441,
  rewardsTop: 595.74,
  rewardsWidth: 385,
  rewardsHeight: 152.236,
  rewardsRadius: 15,
  rewardsInnerRadius: 10,
  productsSheetRadius: 20,
  productsTitleSize: 20,
  searchTopGap: 18.53,
  searchHeight: 60,
  searchRadius: 13,
  searchBorderColor: '#dddddd',
  filterTopGap: 20.77,
  filterHeight: 40,
  filterRadius: 8,
  gridTopGap: 20.77,
  gridPadX: 23.22,
  columnGap: 10.9,
  rowGap: 11.38,
} as const;

export { HOME_CARD_SHADOW as SHOP_DETAIL_CARD_SHADOW };

export const SHOP_DETAIL_ICONS = {
  backBg: HeroBackBgIcon,
  backArrow: HeroBackArrowIcon,
  heart: HeartIcon,
  heartOutline: HeartOutlineIcon,
  locationPin: LocationPinIcon,
  star: StarIcon,
  directions: DirectionsIcon,
  share: ShareIcon,
  openDot: GreenDotIcon,
  planetDeco: PlanetDecoIcon,
} as const;

export const SHOP_DETAIL_IMAGES = {
  hero: HOME_ASSETS.storeZenvistaNew,
  rewardsCoffee: HOME_ASSETS.dealCake,
} as const;

export type ShopDetailStore = {
  id: string;
  category: string;
  name: string;
  address: string;
  status: 'Open' | 'Closed';
  distance: string;
  driveTime: string;
  rating: string;
  ratingLabel: string;
  heroImage: ImageSourcePropType;
};

export const SHOP_DETAIL_DEFAULT_STORE: ShopDetailStore = {
  id: 'zenvista-1',
  category: 'Dispenser',
  name: 'Zenvista Store',
  address: '14 Victoria Rd, Nottingham, UK',
  status: 'Open',
  distance: '58.0 mi',
  driveTime: '2h 7 min',
  rating: '4.5',
  ratingLabel: 'No Reviews:',
  heroImage: SHOP_DETAIL_IMAGES.hero,
};

export const SHOP_DETAIL_FILTERS = ['All', 'Limited Deal', 'Cigar', 'Bakery'] as const;
export type ShopDetailFilter = (typeof SHOP_DETAIL_FILTERS)[number];

export const SHOP_DETAIL_PRODUCTS: ShopProductCardData[] = [
  {
    id: 'shop-p-1',
    title: 'Multigrain Bread',
    category: 'Bakery',
    price: '$12.99',
    originalPrice: '$21.99',
    discountLabel: '25% OFF',
    image: HOME_ASSETS.dealBread,
  },
  {
    id: 'shop-p-2',
    title: 'Garlic Bread',
    category: 'Bakery',
    price: '$12.99',
    originalPrice: '$21.99',
    discountLabel: '25% OFF',
    image: HOME_ASSETS.categoryBakery,
  },
  {
    id: 'shop-p-3',
    title: 'Whole Wheat Bread',
    category: 'Bakery',
    price: '$12.99',
    originalPrice: '$21.99',
    discountLabel: '25% OFF',
    image: HOME_ASSETS.dealBread,
  },
  {
    id: 'shop-p-4',
    title: 'Red Velvet Cake',
    category: 'Bakery',
    price: '$12.99',
    originalPrice: '$21.99',
    discountLabel: '25% OFF',
    image: HOME_ASSETS.dealCake,
  },
  {
    id: 'shop-p-5',
    title: 'Nutella Croissant',
    category: 'Bakery',
    price: '$12.99',
    originalPrice: '$21.99',
    discountLabel: '25% OFF',
    image: HOME_ASSETS.categorySnacks,
  },
  {
    id: 'shop-p-6',
    title: 'Veg Puff',
    category: 'Bakery',
    price: '$12.99',
    originalPrice: '$21.99',
    discountLabel: '',
    image: HOME_ASSETS.categoryBakery,
  },
];

export function getShopDetailStore(storeId?: string): ShopDetailStore {
  if (storeId === 'texaco-1' || storeId === 'texaco-2') {
    return {
      ...SHOP_DETAIL_DEFAULT_STORE,
      id: storeId,
      category: 'Gas Station',
      name: 'Texaco Gas Station',
      heroImage: HOME_ASSETS.storeTexacoNew,
    };
  }
  return SHOP_DETAIL_DEFAULT_STORE;
}

export function filterShopProducts(
  products: ShopProductCardData[],
  query: string,
  filter: ShopDetailFilter,
): ShopProductCardData[] {
  const q = query.trim().toLowerCase();
  return products.filter((item) => {
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    const matchesFilter =
      filter === 'All' ||
      (filter === 'Bakery' && item.category === 'Bakery') ||
      (filter === 'Limited Deal' && Boolean(item.discountLabel)) ||
      (filter === 'Cigar' && item.category === 'Cigar');
    return matchesQuery && matchesFilter;
  });
}
