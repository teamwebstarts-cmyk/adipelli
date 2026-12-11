import type { ImageSourcePropType } from 'react-native';

import NearbyStoreIcon from '@/assets/icons/notifications/icon_nearby_store.svg';
import { HOME_ASSETS } from '../homeScreenAssets';

/** Figma 559:10310 — Notifications screen (428×926). */
export const NOTIFICATIONS_LAYOUT = {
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
  subtitleMarginBottom: 24,
  /** Figma 559:10349 — notification row. */
  rowMinHeight: 65.45,
  rowPadVertical: 10,
  leadIconSize: 45,
  leadIconRadius: 10,
  leadToTextGap: 12.45,
  unreadDotSize: 6,
  unreadDotColor: '#ff0000',
  unreadDotGap: 6,
  itemTitleSize: 14,
  itemTitleColor: '#000000',
  itemTitleLineHeight: 18,
  itemBodySize: 14,
  itemBodyColor: '#3f3f3f',
  itemBodyLineHeight: 18,
  itemBodyMarginTop: 4,
  itemTimeSize: 12,
  itemTimeColor: '#999999',
  itemTimeLineHeight: 14,
  itemTimeMarginTop: 6,
  dividerColor: '#eeeeee',
  dividerHeight: 1,
  dividerLeft: -0.26,
  backButtonSize: 35,
  backButtonRadius: 10,
  backBorderColor: '#ffe6d5',
} as const;

export const NOTIFICATIONS_ICONS = {
  nearbyStore: NearbyStoreIcon,
} as const;

export type NotificationLead =
  | { kind: 'storeIcon' }
  | { kind: 'photo'; source: ImageSourcePropType };

export type NotificationItem = {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
  unread: boolean;
  lead: NotificationLead;
};

/** Figma 559:10349 list — mix of store photos and nearby-store icon tile. */
export const NOTIFICATIONS_MOCK: readonly NotificationItem[] = [
  {
    id: 'n1',
    title: 'Nearby Stores',
    description: 'Discover Stores Near Your Location Instantly.',
    timeAgo: '1 Days Ago',
    unread: true,
    lead: { kind: 'photo', source: HOME_ASSETS.storeZenvista },
  },
  {
    id: 'n2',
    title: 'Nearby Stores',
    description: 'Discover Stores Near Your Location Instantly.',
    timeAgo: '1 Days Ago',
    unread: true,
    lead: { kind: 'storeIcon' },
  },
  {
    id: 'n3',
    title: 'Nearby Stores',
    description: 'Discover Stores Near Your Location Instantly.',
    timeAgo: '1 Days Ago',
    unread: true,
    lead: { kind: 'photo', source: HOME_ASSETS.categoryGrocery },
  },
  {
    id: 'n4',
    title: 'Nearby Stores',
    description: 'Discover Stores Near Your Location Instantly.',
    timeAgo: '1 Days Ago',
    unread: true,
    lead: { kind: 'photo', source: HOME_ASSETS.dealCake },
  },
  {
    id: 'n5',
    title: 'Nearby Stores',
    description: 'Discover Stores Near Your Location Instantly.',
    timeAgo: '1 Days Ago',
    unread: true,
    lead: { kind: 'storeIcon' },
  },
  {
    id: 'n6',
    title: 'Nearby Stores',
    description: 'Discover Stores Near Your Location Instantly.',
    timeAgo: '1 Days Ago',
    unread: true,
    lead: { kind: 'photo', source: HOME_ASSETS.storeTexaco },
  },
] as const;
