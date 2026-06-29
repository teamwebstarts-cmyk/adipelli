import type { ImageSourcePropType } from 'react-native';

import NearbyStoreIcon from '@/assets/icons/notifications/icon-nearby-store.svg';
import { HOME_ASSETS } from '@/screens/Dashboard/figma/homeScreenAssets';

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
  subtitleMarginBottom: 15,
  /** Figma 559:10349 — notification row. */
  rowMinHeight: 65.45,
  rowPadVertical: 10,
  leadIconSize: 45,
  leadIconRadius: 10,
  leadToTextGap: 12.45,
  unreadDotSize: 6,
  unreadDotColor: '#fe5200',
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
  /** Skeleton shimmer */
  skeletonBg: '#f0f0f0',
  skeletonHighlight: '#e0e0e0',
  skeletonRows: 6,
} as const;

export const NOTIFICATIONS_ICONS = {
  nearbyStore: NearbyStoreIcon,
} as const;

/**
 * The lead can be:
 * - a remote URL string (store/product photo from the API data map)
 * - a local require() source (fallback mock)
 * - 'storeIcon' — renders the Fingo NearbyStore SVG tile
 */
export type NotificationLead =
  | { kind: 'url'; uri: string }
  | { kind: 'photo'; source: ImageSourcePropType }
  | { kind: 'storeIcon' };

export type NotificationItem = {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
  unread: boolean;
  lead: NotificationLead;
  /** Original raw API notification — kept for tap / dismiss handlers. */
  _raw?: unknown;
};

/** Shown only if the API returns an empty list (so the screen is never blank). */
export const NOTIFICATIONS_EMPTY_MOCK: readonly NotificationItem[] = [
  {
    id: 'mock-1',
    title: 'Nearby Stores',
    description: 'Discover stores near your location instantly.',
    timeAgo: '1 Day Ago',
    unread: true,
    lead: { kind: 'photo', source: HOME_ASSETS.storeZenvista },
  },
  {
    id: 'mock-2',
    title: 'Nearby Stores',
    description: 'Discover stores near your location instantly.',
    timeAgo: '1 Day Ago',
    unread: true,
    lead: { kind: 'storeIcon' },
  },
  {
    id: 'mock-3',
    title: 'Nearby Stores',
    description: 'Discover stores near your location instantly.',
    timeAgo: '2 Days Ago',
    unread: false,
    lead: { kind: 'photo', source: HOME_ASSETS.categoryGrocery },
  },
  {
    id: 'mock-4',
    title: 'Nearby Stores',
    description: 'Discover stores near your location instantly.',
    timeAgo: '3 Days Ago',
    unread: false,
    lead: { kind: 'photo', source: HOME_ASSETS.storeTexaco },
  },
] as const;
