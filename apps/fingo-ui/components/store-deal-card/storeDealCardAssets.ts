import type { ImageSourcePropType } from 'react-native';

import StoreIcon from '@/assets/icons/trending-product/store-icon.svg';
import HeartIcon from '@/assets/icons/home scree/Group.svg';
import HeartOutlineIcon from '@/assets/icons/home scree/Group-Outline.svg';

/** Figma 858:1462 — vertical store deal carousel card. */
export const STORE_DEAL_CARD_LAYOUT = {
  width: 180,
  height: 201.422,
  radius: 15,
  background: '#fefefe',
  borderColor: '#ffe6d5',
  padX: 9.93,
  imageWidth: 158.028,
  imageHeight: 101.589,
  imageTop: 10.27,
  imageRadius: 10,
  badgeLeft: 20.77,
  badgeTop: 20.96,
  badgeWidth: 59.196,
  badgeHeight: 20,
  badgeRadius: 3,
  badgeBg: 'rgba(254,82,0,0.83)',
  badgeBorder: 'rgba(254,82,0,0.13)',
  badgeTextSize: 10,
  storeRowTop: 127.85,
  storeRowHeight: 12,
  storeIconWidth: 12,
  storeIconHeight: 10,
  storeIconGap: 2.5,
  storeNameSize: 10,
  storeNameLineHeight: 12,
  storeNameColor: '#3f3f3f',
  titleTop: 146.22,
  titlePadRight: 25.04,
  titleSize: 12,
  titleLineHeight: 18,
  titleColor: '#070606',
  footerTop: 167.1,
  footerHeight: 34.322,
  dividerColor: '#eeeeee',
  /** Figma 858:1484 — vertical divider x=113.83 from card left */
  footerPriceWidth: 113.83,
  footerPointsWidth: 65.17,
  priceSize: 14,
  priceLineHeight: 20,
  strikeSize: 12,
  strikeLineHeight: 20,
  strikeColor: '#808080',
  strikeGap: 6,
  pointsCoinWidth: 10.351,
  pointsCoinHeight: 10.842,
  pointsCoinTextGap: 4,
  pointsSize: 12,
  pointsLineHeight: 12,
  heartWidth: 18,
  heartHeight: 15,
  carouselGap: 12.52,
} as const;

export const STORE_DEAL_CARD_SHADOW = {
  shadowColor: '#22183F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 4,
} as const;

export const STORE_DEAL_CARD_ICONS = {
  store: StoreIcon,
  heart: HeartIcon,
  heartOutline: HeartOutlineIcon,
} as const;

export type StoreDealCardData = {
  id: string;
  title: string;
  storeName: string;
  image: ImageSourcePropType;
  discountBadge?: string;
  price: string;
  originalPrice?: string;
  /** Omit or leave undefined for price-only cards (no coin row). */
  points?: string;
  favorited?: boolean;
};
