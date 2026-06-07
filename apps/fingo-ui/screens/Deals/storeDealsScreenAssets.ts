import type { StoreDealCardData } from '@/components/store-deal-card';
import { TRENDING_PRODUCT_IMAGES } from '@/components/trending-product/trendingProductCardAssets';

const CARD_SEEDS: Omit<StoreDealCardData, 'id'>[] = [
  {
    title: 'Fresh Croissant Combo',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.freshCroissantCombo,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    points: '5000',
    favorited: false,
  },
  {
    title: 'Chocolate Truffle Cake',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.chocolateTruffleCake,
    discountBadge: '25% OFF',
    price: '$12.99',
    originalPrice: '$21.99',
    favorited: true,
  },
  {
    title: 'Donut Box Assorted 6pc',
    storeName: 'Zen Bakery',
    image: TRENDING_PRODUCT_IMAGES.donutBox,
    discountBadge: '15% OFF',
    price: '$9.99',
    originalPrice: '$11.99',
    points: '1200',
    favorited: false,
  },
  {
    title: 'Energy Drink Combo',
    storeName: 'Texaco Mart',
    image: TRENDING_PRODUCT_IMAGES.energyDrinkCombo,
    discountBadge: '20% OFF',
    price: '$7.49',
    originalPrice: '$9.49',
    favorited: false,
  },
  {
    title: 'Morning Coffee Bundle',
    storeName: 'Zenvista Store',
    image: TRENDING_PRODUCT_IMAGES.freshCroissantCombo,
    discountBadge: '25% OFF',
    price: '$11.99',
    originalPrice: '$15.99',
    points: '4200',
    favorited: true,
  },
  {
    title: 'Weekend Pastry Pack',
    storeName: 'Zen Bakery',
    image: TRENDING_PRODUCT_IMAGES.donutBox,
    discountBadge: '10% OFF',
    price: '$8.99',
    originalPrice: '$9.99',
    favorited: false,
  },
];

function buildStoreDeals(prefix: string): StoreDealCardData[] {
  return CARD_SEEDS.map((seed, index) => ({
    ...seed,
    id: `${prefix}-${index + 1}`,
  }));
}

export const STORE_DEALS_SECTION_1 = buildStoreDeals('sd1');
export const STORE_DEALS_SECTION_2 = buildStoreDeals('sd2');
export const STORE_DEALS_SECTION_3 = buildStoreDeals('sd3');

export const STORE_DEALS_ALL = [
  ...STORE_DEALS_SECTION_1,
  ...STORE_DEALS_SECTION_2,
  ...STORE_DEALS_SECTION_3,
] as const;

export const STORE_DEALS_COIN_IMAGE = TRENDING_PRODUCT_IMAGES.goldCoin;
