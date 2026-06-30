import type { ProductCardData } from '@/components/product';

import CoinIcon from '../../../assets/icons/home scree/coin.svg';
import HeartIcon from '../../../assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '../../../assets/icons/home scree/Group-Outline.svg';
import LocationPinIcon from '../../../assets/icons/home scree/Group-1.svg';
import CoffeeIcon from '../../../assets/icons/home scree/Group-3.svg';
import LocationChevronIcon from '../../../assets/icons/home scree/Group-4.svg';
import GasPumpIcon from '../../../assets/icons/home scree/Group 1171277978.svg';
import NotificationIcon from '../../../assets/icons/home scree/Group 1171277286.svg';
import SearchIcon from '../../../assets/icons/home scree/Vector-1.svg';
import DotSeparatorIcon from '../../../assets/icons/home scree/Ellipse 2327.svg';
import NotificationBgIcon from '../../../assets/images/home screen images/notification bg.svg';
import StarNewIcon from '../../../assets/icons/home scree/star_new.svg';
import PinNewIcon from '../../../assets/icons/home scree/pin_new.svg';
import GreenDotIcon from '../../../assets/icons/home scree/green_dot.svg';
import TimeClockIcon from '../../../assets/icons/home scree/icon-time-clock.svg';
import CoffeePromoIcon from '../../../assets/icons/home scree/icon-coffee-promo.svg';
import ChevronRightIcon from '../../../assets/icons/home scree/chevron-right-black.svg';

import { FYNGO_COIN_IMAGE } from '@/assets/fyngoCoinImage';

export const HOME_ASSETS = {
  headerBg: require('../../../assets/images/home sceen/Rectangle 40084.png'),
  /** Figma 440:1313 — fox mascot above search bar. */
  headerFoxMascot: require('../../../assets/images/home sceens seach inpur up word image righ side.png'),
  flashSaleBanner: require('../../../assets/images/home screen images/ed2d44f58fbc61a5f53498b6baf662ebaa8cfdb1.png'),
  coin: FYNGO_COIN_IMAGE,
  categoryGrocery: require('../../../assets/images/home screen images/5e184d5068e065abe6b6b3189ace8df7f90e0374.png'),
  categorySnacks: require('../../../assets/images/home screen images/bb992050f4f44d1e07b6c8fea0b853e92bc877e8.png'),
  categoryBakery: require('../../../assets/images/home screen images/8a60fea9c12d4f87eff21e6239dcf92cb93e75e5.png'),
  categoryDairy: require('../../../assets/images/home screen images/702e19c7d553265f41d10f7a9d7fc11efc5af816.png'),
  dealBread: require('../../../assets/images/home screen images/702e19c7d553265f41d10f7a9d7fc11efc5af816.png'),
  dealCake: require('../../../assets/images/home screen images/c58889015b9f6cb72a67a0a696a33ffe3ba37227.png'),
  dealYogurt: require('../../../assets/images/home screen images/702e19c7d553265f41d10f7a9d7fc11efc5af816.png'),
  storeZenvista: require('../../../assets/images/home screen images/40c6ced1427954a3da96cbb213f34f83b629149c.png'),
  storeTexaco: require('../../../assets/images/home screen images/0c1d109d996c46a8082d18f549a2ad7979496702.png'),
  storeZenvistaNew: require('../../../assets/images/home screen images/store-zenvista-new.png'),
  storeRetailInline: require('../../../assets/images/home screen images/store-retail-inline.png'),
  storeTexacoNew: require('../../../assets/images/home screen images/store-texaco-new.png'),
} as const;

export const HOME_ICONS = {
  search: SearchIcon,
  locationPin: LocationPinIcon,
  locationChevron: LocationChevronIcon,
  notification: NotificationIcon,
  notificationBg: NotificationBgIcon,
  coin: CoinIcon,
  heart: HeartIcon,
  heartOutline: HeartOutlineIcon,
  coffee: CoffeeIcon,
  gasPump: GasPumpIcon,
  dotSeparator: DotSeparatorIcon,
  starNew: StarNewIcon,
  pinNew: PinNewIcon,
  greenDot: GreenDotIcon,
  timeClock: TimeClockIcon,
  coffeePromo: CoffeePromoIcon,
  chevronRight: ChevronRightIcon,
} as const;

/** Figma home header title — General Sans 30/35, fill + outside stroke. */
export const HOME_HEADLINE = {
  fill: '#FFFFFF',
  stroke: '#FF7F26',
  strokeWidth: 0.5,
  fontSize: 30,
  lineHeight: 35,
  maxWidth: 282.73,
  marginBottom: 16,
} as const;

/** Figma 507:1909 — Home frame layout (428×926). */
export const HOME_LAYOUT = {
  headerBgHeight: 470,
  contentPadX: 21.64,
  contentWidth: 385,
  searchHeight: 60,
  searchRadius: 15,
  /** Figma 440:1313 — fox mascot (113.41×111.54 @ left 284.85, top 139.09). */
  headerFoxWidth: 113.41,
  headerFoxHeight: 111.54,
  /** Nudge down — new mascot PNG has transparent padding above paws. */
  headerFoxTop: 203,
  headerFoxLeft: 306.45,
  /** headerBlock paddingTop uses headerContentTop + safe area inset. */
  headerContentTop: 28,
  bannerHeight: 188.04,
  bannerRadius: 14,
  categoryCardSize: { width: 90, height: 80, radius: 12 },
  /** @see PRODUCT_CARD_LAYOUT in @/components/product */
  dealCardSize: { width: 180, height: 190, radius: 15 },
  storeCardWidth: 385,
  storePromoHeight: 53.354,
  storeBodyHeight: 95,
  filterChipHeight: 40,
} as const;

export const HOME_CATEGORIES = [
  {
    id: 'grocery',
    label: 'Grocery',
    image: HOME_ASSETS.categoryGrocery,
    borderColor: '#ffe6d5',
    gradient: ['#fefefe', '#fff3ea'] as const,
  },
  {
    id: 'snacks',
    label: 'Snacks',
    image: HOME_ASSETS.categorySnacks,
    borderColor: '#d3f3ff',
    gradient: ['#fefefe', '#dff6ff'] as const,
  },
  {
    id: 'bakery',
    label: 'Bakery',
    image: HOME_ASSETS.categoryBakery,
    borderColor: '#ffdcd3',
    gradient: ['#fefefe', '#ffe8e3'] as const,
  },
  {
    id: 'dairy',
    label: 'Dairy',
    image: HOME_ASSETS.categoryDairy,
    borderColor: '#d5ffd3',
    gradient: ['#fefefe', '#ecffea'] as const,
  },
  {
    id: 'drinks',
    label: 'Drinks',
    image: HOME_ASSETS.categoryDairy,
    borderColor: '#ebd3ff',
    gradient: ['#fefefe', '#f5e8ff'] as const,
  },
  {
    id: 'coffee',
    label: 'Coffee',
    image: HOME_ASSETS.categoryBakery,
    borderColor: '#e5dcd3',
    gradient: ['#fefefe', '#ebdcd0'] as const,
  },
  {
    id: 'sweets',
    label: 'Sweets',
    image: HOME_ASSETS.categorySnacks,
    borderColor: '#fff6d3',
    gradient: ['#fefefe', '#fffbeb'] as const,
  },
  {
    id: 'frozen',
    label: 'Frozen',
    image: HOME_ASSETS.categoryGrocery,
    borderColor: '#d3fff0',
    gradient: ['#fefefe', '#e6fff7'] as const,
  },
] as const;

export const HOME_DEALS: readonly ProductCardData[] = [
  {
    id: '1',
    title: 'Wheat bread split top 200Z',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealBread,
    favorited: true,
  },
  {
    id: '2',
    title: 'Red Velvet Cake flavor Top 300z',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealCake,
    favorited: false,
  },
  {
    id: '3',
    title: 'Greek yogurt honey flavor 32oz',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealYogurt,
    favorited: false,
  },
] as const;

export const HOME_STORE_FILTERS = [
  'All',
  'Convenience Store',
  'Dispenser',
  'Gas Station',
  'Liquor Store',
  'Smoke Store',
] as const;

export const HOME_STORES = [
  {
    id: 'zenvista',
    name: 'Zenvista Store',
    image: HOME_ASSETS.storeZenvistaNew,
    promo: 'Free Coffee',
    status: 'Open' as const,
    rating: '4.8',
    distance: '0.3 mi',
    eta: '9min',
    variant: 'retail-time' as const,
  },
  {
    id: 'zenvista-inline',
    name: 'Zenvista Store',
    image: HOME_ASSETS.storeRetailInline,
    promo: 'Free Coffee',
    status: 'Open' as const,
    rating: '4.8',
    distance: '0.3 mi',
    variant: 'retail-inline' as const,
  },
  {
    id: 'texaco',
    name: 'Texaco Gas Station',
    image: HOME_ASSETS.storeTexacoNew,
    promo: 'Free Coffee',
    status: 'Closed' as const,
    rating: '4.8',
    distance: '0.3 mi',
    gasPrice: '2.00',
    variant: 'gas-station' as const,
  },
] as const;
