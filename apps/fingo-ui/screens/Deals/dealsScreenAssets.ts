import type { ImageSourcePropType } from 'react-native';

import { HOME_ASSETS } from '../Home/homeScreenAssets';

import BasketIcon from '../../assets/icons/deals/basket-icon.svg';
import ForYouTabIcon from '../../assets/icons/deals/for-you-icon.svg';
import StoredDealsTabIcon from '../../assets/icons/deals/stored-deals-icon.svg';

/** Figma 527:1774 — Deals main screen layout (428×926). */
export const DEALS_MAIN_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  subtitleSize: 16,
  subtitleColor: '#020202',
  subtitleOpacity: 0.7,
  tabSwitcherHeight: 60,
  tabSwitcherRadius: 10,
  tabSwitcherBorder: '#ebebeb',
  tabActiveHeight: 50,
  tabActiveBg: '#fe5200',
  searchHeight: 60,
  searchRadius: 15,
  searchBorder: '#ffe6d5',
  bannerHeight: 160,
  bannerWidth: 315,
  bannerRadius: 18,
  bannerGap: 12.52,
  sectionMarginBottom: 24,
  sectionGap: 20,
  dealsRowHeight: 190,
  coinAmount: '2000',
} as const;

export const DEALS_ICONS = {
  forYou: ForYouTabIcon,
  stored: StoredDealsTabIcon,
  basket: BasketIcon,
} as const;

export const DEALS_ASSETS = {
  banner1: require('../../assets/images/deals/banner-1.png'),
  banner2: require('../../assets/images/deals/banner-2.png'),
  banner3: require('../../assets/images/deals/banner-3.png'),
} as const;

export const DEALS_BANNERS = [
  DEALS_ASSETS.banner1,
  DEALS_ASSETS.banner2,
  DEALS_ASSETS.banner3,
] as const;

export const DEALS_MAIN_COPY = {
  title: 'Deals',
  subtitle: 'Handpicked Exclusive Deals',
  searchPlaceholder: 'search stores,products...',
  tabStored: 'Stored Deals',
  tabForYou: 'For You',
} as const;

export type DealsTabId = 'stored' | 'forYou';

export type DealsProductItem = {
  id: string;
  title: string;
  points: string;
  badge: string;
  image: ImageSourcePropType;
  borderColor: string;
  favorited: boolean;
  tab: DealsTabId;
};

type DealSeed = Omit<DealsProductItem, 'id' | 'tab'>;

function buildDeals(tab: DealsTabId, prefix: string, seeds: DealSeed[]): DealsProductItem[] {
  return seeds.map((seed, index) => ({
    ...seed,
    id: `${prefix}-${index + 1}`,
    tab,
  }));
}

const FOR_YOU_SEEDS: DealSeed[] = [
  {
    title: 'Red Velvet Cake flavor Top 300z',
    points: '5000',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealCake,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Wheat bread split top 200Z',
    points: '200',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealBread,
    borderColor: '#ffe6d5',
    favorited: true,
  },
  {
    title: 'Greek yogurt honey flavor 32oz',
    points: '5000',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealYogurt,
    borderColor: '#e3e3e5',
    favorited: false,
  },
  {
    title: 'Fresh croissant butter pack 4pc',
    points: '350',
    badge: 'Spend $3',
    image: HOME_ASSETS.dealCake,
    borderColor: '#ffe6d5',
    favorited: true,
  },
  {
    title: 'Organic whole milk 1 gallon',
    points: '1200',
    badge: 'Spend $8',
    image: HOME_ASSETS.dealYogurt,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Premium coffee beans 12oz',
    points: '800',
    badge: 'Spend $10',
    image: HOME_ASSETS.categoryBakery,
    borderColor: '#e3e3e5',
    favorited: false,
  },
  {
    title: 'Chocolate chip cookies 24pk',
    points: '450',
    badge: 'Spend $4',
    image: HOME_ASSETS.categorySnacks,
    borderColor: '#ffe6d5',
    favorited: true,
  },
  {
    title: 'Granola bars mixed berry 12ct',
    points: '600',
    badge: 'Spend $6',
    image: HOME_ASSETS.dealBread,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Sparkling water 12 pack',
    points: '300',
    badge: 'Spend $5',
    image: HOME_ASSETS.categoryGrocery,
    borderColor: '#e3e3e5',
    favorited: false,
  },
  {
    title: 'Frozen pizza pepperoni 14in',
    points: '1500',
    badge: 'Spend $12',
    image: HOME_ASSETS.dealCake,
    borderColor: '#ffe6d5',
    favorited: true,
  },
  {
    title: 'Avocado hass 4 count bag',
    points: '750',
    badge: 'Spend $7',
    image: HOME_ASSETS.categoryGrocery,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Orange juice fresh squeezed 64oz',
    points: '900',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealYogurt,
    borderColor: '#e3e3e5',
    favorited: false,
  },
];

const STORED_SEEDS: DealSeed[] = [
  {
    title: 'Zenvista meal deal sandwich + drink',
    points: '2500',
    badge: 'Spend $8',
    image: HOME_ASSETS.storeZenvista,
    borderColor: '#ffe6d5',
    favorited: true,
  },
  {
    title: 'Texaco fuel bonus 10 gallons',
    points: '5000',
    badge: 'Spend $25',
    image: HOME_ASSETS.storeTexaco,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Store exclusive bread bundle',
    points: '400',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealBread,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Red Velvet Cake flavor Top 300z',
    points: '5000',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealCake,
    borderColor: '#ffe6d5',
    favorited: true,
  },
  {
    title: 'Greek yogurt honey flavor 32oz',
    points: '5000',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealYogurt,
    borderColor: '#e3e3e5',
    favorited: false,
  },
  {
    title: 'Free coffee with any purchase',
    points: '200',
    badge: 'Spend $3',
    image: HOME_ASSETS.storeZenvista,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Snack mix family size 20oz',
    points: '650',
    badge: 'Spend $6',
    image: HOME_ASSETS.categorySnacks,
    borderColor: '#e3e3e5',
    favorited: true,
  },
  {
    title: 'Energy drink 4-pack promo',
    points: '1100',
    badge: 'Spend $9',
    image: HOME_ASSETS.categoryGrocery,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Ice cream pint buy one get one',
    points: '1800',
    badge: 'Spend $7',
    image: HOME_ASSETS.dealCake,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Fresh salad kit caesar 12oz',
    points: '550',
    badge: 'Spend $5',
    image: HOME_ASSETS.categoryDairy,
    borderColor: '#e3e3e5',
    favorited: true,
  },
  {
    title: 'Bottled water 24 case value',
    points: '350',
    badge: 'Spend $10',
    image: HOME_ASSETS.storeTexaco,
    borderColor: '#ffe6d5',
    favorited: false,
  },
  {
    title: 'Wheat bread split top 200Z',
    points: '200',
    badge: 'Spend $5',
    image: HOME_ASSETS.dealBread,
    borderColor: '#ffe6d5',
    favorited: false,
  },
];

/** For You — personalized deal rows (12 cards). */
export const DEALS_FOR_YOU: DealsProductItem[] = buildDeals('forYou', 'fy', FOR_YOU_SEEDS);

/** Stored Deals — store-scoped offers (12 cards). */
export const DEALS_STORED: DealsProductItem[] = buildDeals('stored', 'sd', STORED_SEEDS);

export const DEALS_ALL: DealsProductItem[] = [...DEALS_FOR_YOU, ...DEALS_STORED];
