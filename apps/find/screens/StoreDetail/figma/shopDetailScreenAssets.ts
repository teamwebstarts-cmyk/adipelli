import type { ImageSourcePropType } from 'react-native';

import {
  SHOP_PRODUCT_CARD_LAYOUT,
  type ShopProductCardData,
} from '@/components/product/shopProductCardAssets';
import type { TrendingProductCardData } from '@/components/trending-product';

import BackBgIcon from '../../../assets/icons/store-details/back-bg.svg';
import BackArrowIcon from '../../../assets/icons/store-details/icon-back-arrow.svg';
import CarouselDotsIcon from '../../../assets/icons/store-details/carousel-dots.svg';
import HeroHeartIcon from '../../../assets/icons/store-details/hero-heart.svg';
import HeartFilledIcon from '../../../assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '../../../assets/icons/home scree/Group-Outline.svg';
import LocationPinIcon from '../../../assets/icons/store-details/location-pin.svg';
import RatingStarIcon from '../../../assets/icons/store-details/star.svg';
import DirectionsIcon from '../../../assets/icons/store-details/directions.svg';
import ShareIcon from '../../../assets/icons/store-details/icon-share-orange.svg';
import ViewGridIcon from '../../../assets/icons/store-details/view-grid.svg';
import ViewListIcon from '../../../assets/icons/store-details/view-list.svg';
import OpenDotIcon from '../../../assets/icons/store-details/open-dot.svg';
import RewardsBeansIcon from '../../../assets/icons/store-details/rewards-beans.svg';

import { HOME_CARD_SHADOW } from '@/screens/Dashboard/figma/homeFigmaUi';

const STORE_IMAGES = {
  hero: require('@/assets/images/store-details/hero.png'),
  rewardsCoffee: require('@/assets/images/store-details/rewards-coffee.png'),
  product1: require('@/assets/images/store-details/product1.png'),
  product2: require('@/assets/images/store-details/product2.png'),
  product3: require('@/assets/images/store-details/product3.png'),
  product4: require('@/assets/images/store-details/product4.png'),
  product5: require('@/assets/images/store-details/product5.png'),
  product6: require('@/assets/images/store-details/product6.png'),
  flashSale1: require('@/assets/images/store-details/flash-sale1.png'),
  flashSale2: require('@/assets/images/store-details/flash-sale2.png'),
  flashSale3: require('@/assets/images/store-details/flash-sale3.png'),
} as const;

/** Figma 517:3901 — Shop Detail (428×926). */
export const SHOP_DETAIL_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.35,
  contentWidth: 385,
  heroHeight: 285.944,
  heroOverlayHeight: 239.764,
  headerButtonSize: 35,
  headerButtonRadius: 10,
  headerOffsetTop: 16,
  headerSide: 21.21,
  heroHeartWidth: 28.192,
  heroHeartHeight: 25.761,
  carouselDotsTop: 258.53,
  carouselDotsWidth: 62,
  carouselDotsHeight: 8,
  /** Figma: dispenser y=313.63, hero bottom ~286 → ~14px gap. */
  categorySize: 14,
  categoryColor: '#808080',
  categoryLineHeight: 14,
  categoryMarginTop: 16,
  categoryToTitleGap: 8,
  titleSize: 26,
  titleLineHeight: 30,
  titleColor: '#141414',
  titleMarginTop: 8,
  addressSize: 16,
  addressLineHeight: 19,
  addressColor: '#333333',
  addressMarginTop: 8,
  addressIconGap: 6,
  openBadgeMinWidth: 64.34,
  openBadgeHeight: 30,
  openBadgeRadius: 3,
  openBadgeBg: '#d8f2e3',
  openBadgeTextColor: '#04c129',
  openBadgeTextSize: 12,
  openBadgeTextLineHeight: 14,
  openBadgePadY: 2,
  openDotSize: 6,
  openBadgeGap: 6,
  statsMarginTop: 18,
  statsHeight: 71.833,
  statsLabelSize: 12,
  statsLabelLineHeight: 14,
  statsLabelValueGap: 4,
  statsValueSize: 18,
  statsValueLineHeight: 17,
  statsDividerColor: '#eeeeee',
  actionsMarginTop: 19.61,
  directionsWidth: 310,
  directionsHeight: 60,
  directionsRadius: 13,
  directionsIconSize: 22,
  shareButtonWidth: 63.441,
  shareButtonHeight: 60,
  shareButtonRadius: 10,
  shareButtonBorder: '#ffe6d5',
  shareIconWidth: 22.58,
  shareIconHeight: 18.9,
  rewardsMarginTop: 19.6,
  rewardsWidth: 385,
  rewardsHeight: 152.236,
  rewardsRadius: 15,
  rewardsBorderColor: 'rgba(254,82,0,0.25)',
  rewardsInnerLeft: 7.76,
  rewardsInnerTop: 7.71,
  rewardsInnerWidth: 369.49,
  rewardsInnerHeight: 136.86,
  rewardsInnerRadius: 10,
  rewardsInnerBorderColor: 'rgba(255,255,255,0.23)',
  rewardsCoffeeLeft: 21.12,
  rewardsCoffeeTop: 21.55,
  rewardsCoffeeWidth: 122,
  rewardsCoffeeHeight: 110,
  rewardsTextLeft: 161.26,
  rewardsEyebrowTop: 21.55,
  rewardsEyebrowLineHeight: 23,
  rewardsTitleTop: 44.21,
  rewardsTitleWidth: 192.77,
  rewardsBodyTop: 67.86,
  rewardsBodyWidth: 160.88,
  rewardsCtaTop: 112.11,
  rewardsCtaWidth: 160.88,
  rewardsBeansLeft: 333.15,
  rewardsBeansTop: 101.89,
  rewardsBeansWidth: 29.65,
  rewardsBeansHeight: 29.66,
  productsSheetRadius: 20,
  productsSheetMarginTop: 20,
  productsTitleSize: 20,
  productsHeaderMarginTop: 24,
  searchMarginTop: 18.53,
  searchMarginBottom: 0,
  filterMarginTop: 20.77,
  gridMarginTop: 20.77,
  gridPadX: 23.22,
  listPadX: 20.25,
  listCardGap: 10,
  columnGap: SHOP_PRODUCT_CARD_LAYOUT.columnGap,
  rowGap: SHOP_PRODUCT_CARD_LAYOUT.rowGap,
  flashSaleHeight: 160,
  flashSaleWidth: 315,
  flashSaleRadius: 18,
  flashSaleMarginTop: 11.38,
  flashSaleGap: 12.52,
  flashSalePadLeft: 22.12,
  homeIndicatorMarginTop: 24,
} as const;

export { HOME_CARD_SHADOW as SHOP_DETAIL_CARD_SHADOW };

export const SHOP_DETAIL_ICONS = {
  backBg: BackBgIcon,
  backArrow: BackArrowIcon,
  heroHeart: HeroHeartIcon,
  heartFilled: HeartFilledIcon,
  heartOutline: HeartOutlineIcon,
  carouselDots: CarouselDotsIcon,
  locationPin: LocationPinIcon,
  star: RatingStarIcon,
  directions: DirectionsIcon,
  share: ShareIcon,
  viewGrid: ViewGridIcon,
  viewList: ViewListIcon,
  openDot: OpenDotIcon,
  rewardsBeans: RewardsBeansIcon,
} as const;

export const SHOP_DETAIL_IMAGES = STORE_IMAGES;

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

export const SHOP_DETAIL_FILTERS = ['All', 'Limited Deal', 'Cigar', 'Bakery'] as const;
export type ShopDetailFilter = (typeof SHOP_DETAIL_FILTERS)[number];

export const SHOP_DETAIL_FLASH_SALE_AFTER_INDEX = 4;

export const SHOP_DETAIL_FLASH_SALE_BANNERS = [
  STORE_IMAGES.flashSale1,
  STORE_IMAGES.flashSale2,
  STORE_IMAGES.flashSale3,
] as const;

/** Figma 758:2868 — horizontal list row via shared TrendingProductCard. */
export function toShopDetailListCard(
  item: ShopProductCardData,
  storeName: string,
): TrendingProductCardData {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? item.category,
    storeName,
    image: item.image,
    discountBadge: item.discountLabel || undefined,
    price: item.price || undefined,
    originalPrice: item.originalPrice || undefined,
    favorited: item.favorited,
  };
}

export function filterShopProducts(
  products: ShopProductCardData[],
  query: string,
  filter: ShopDetailFilter,
): ShopProductCardData[] {
  const q = query.trim().toLowerCase();
  return products.filter((item) => {
    const matchesQuery = !q || item.title.toLowerCase().includes(q);
    const matchesFilter =
      filter === 'All' ||
      (filter === 'Bakery' && item.category === 'Bakery') ||
      (filter === 'Limited Deal' && Boolean(item.discountLabel)) ||
      (filter === 'Cigar' && item.title.toLowerCase().includes('cigar'));
    return matchesQuery && matchesFilter;
  });
}
