import type { ImageSourcePropType } from 'react-native';

import TimeClockIcon from '@/assets/icons/home scree/icon-time-clock.svg';

/** Figma nearby store cards — 800:2500, 848:2728, 710:1223. */
export const HOME_STORE_CARD_LAYOUT = {
  width: 385,
  height: 95,
  radius: 15,
  borderColor: '#ffe6d5',
  background: '#fefefe',
  imageSize: 70,
  imageRadius: 12,
  imageBorderColor: '#f3f3f3',
  padLeft: 10.55,
  imageToContentGap: 10.03,
  nameSize: 16,
  nameColor: '#1c1c1c',
  badgeHeight: 25,
  badgeRadius: 3,
  badgeGap: 5.18,
  openBadgeWidth: 58,
  openBadgeBg: '#d8f2e3',
  openTextColor: '#04c129',
  closedBadgeWidth: 58,
  closedBadgeBg: 'rgba(255,164,173,0.2)',
  closedTextColor: '#333333',
  promoBadgeWidth: 83,
  promoBadgeBg: '#fef1e7',
  promoTextColor: '#333333',
  promoIconWidth: 11,
  promoIconHeight: 9,
  badgeTextSize: 10,
  badgeTextLineHeight: 12,
  openBadgePadY: 1,
  promoBadgePadX: 5,
  statusDotSize: 6,
  metaTextSize: 12,
  metaTextColor: '#999999',
  metaDotSize: 4.317,
  statsPanelWidth: 133.21,
  statsDividerColor: '#eeeeee',
  gasPanelWidth: 124.888,
  gasPanelHeight: 80.628,
  gasPanelRadius: 9,
  gasPanelBg: 'rgba(255,246,239,0.8)',
  gasLabelColor: '#63270b',
  gasLabelSize: 10,
  gasLabelLineHeight: 14,
  gasPriceMainSize: 26,
  gasPriceMainLineHeight: 30,
  gasPriceCentsSize: 15,
  gasPriceColor: '#202020',
  gasUnitSize: 9,
  gasLinkSize: 11,
  gasLinkColor: '#fe5200',
  /** Figma 710:1248 — gas price panel inset + price row offsets. */
  gasPanelPadY: 9,
  gasPanelPadX: 11,
  gasDollarSize: 11,
  gasDollarBottom: 11,
  gasCentsBottom: 3,
  gasUnitBottom: 4,
  gasUnitLeft: 5,
  timeIconSize: 11,
  /** Image vertical inset inside 95px card: (95 - 70) / 2 */
  imageTop: 12.5,
  imageBottom: 12.5,
  /** Vertical gap between name / badges / meta inside image band */
  contentRowGap: 4.5,
  /** Figma 881:2777 — normal retail store card */
  nameTop: 13.5,
  nameToBadgesGap: 5.63,
  metaBelowBadgesGap: 9.58,
  contentGap: 10.03,
  gasPanelMarginRight: 8.32,
  /** Card 3 only — name flush with image top, tighter stack to avoid overlap */
  gasNameTop: 12.5,
  gasNameToBadgesGap: 7,
  gasMetaBelowBadgesGap: 6,
} as const;

export const HOME_STORE_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 4,
} as const;

export const HOME_STORE_CARD_ICONS = {
  timeClock: TimeClockIcon,
} as const;

export type HomeStoreCardVariant = 'retail-time' | 'retail-inline' | 'gas-station';

export type HomeStoreCardData = {
  id: string;
  name: string;
  image?: ImageSourcePropType;
  promo?: string;
  status: 'Open' | 'Closed';
  rating: string;
  reviewLabel: string;
  distance: string;
  variant: HomeStoreCardVariant;
  eta?: string;
  gasPrice?: string;
  category?: string;
};
