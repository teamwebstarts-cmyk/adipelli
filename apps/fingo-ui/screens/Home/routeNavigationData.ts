import type { HomeStackParamList } from '@/navigation/types';

import { ROUTE_OVERVIEW_MODAL_COPY } from './routeOverviewModalAssets';
import { getShopDetailStore } from './shopDetailScreenAssets';
import {
  ROUTE_NAVIGATION_COPY,
  ROUTE_NAVIGATION_DESTINATION,
} from './routeNavigationScreenAssets';
import { VIEW_ON_MAP_STORES } from './viewOnMapScreenAssets';

export type RouteNavigationSession = {
  storeId?: string;
  destinationName: string;
  travelMode: 'vehicle' | 'walking';
  latitude: number;
  longitude: number;
  primaryTitle: string;
  primaryDistance: string;
  secondaryPrefix: string;
  secondaryAction: string;
  estimatedTime: string;
  remainingDistance: string;
};

type RouteParams = HomeStackParamList['RouteNavigation'];

export function normalizeMapStoreId(storeId?: string): string | undefined {
  if (!storeId) return undefined;
  if (storeId.startsWith('texaco')) return 'texaco';
  if (storeId.startsWith('zenvista')) return 'zenvista';
  return storeId;
}

function findStoreCoordinates(storeId?: string) {
  const mapStoreId = normalizeMapStoreId(storeId);
  const match = VIEW_ON_MAP_STORES.find((store) => store.id === mapStoreId);
  if (match) {
    return { latitude: match.latitude, longitude: match.longitude };
  }
  return ROUTE_NAVIGATION_DESTINATION;
}

/** Resolves live navigation UI from route params + store catalog (API-ready shape). */
export function resolveRouteNavigationSession(
  params?: RouteParams,
): RouteNavigationSession {
  const store = getShopDetailStore(params?.storeId);
  const coords = findStoreCoordinates(params?.storeId);
  const travelMode = params?.travelMode ?? 'vehicle';

  return {
    storeId: params?.storeId,
    destinationName: params?.destinationName ?? store.name,
    travelMode,
    latitude: params?.latitude ?? coords.latitude,
    longitude: params?.longitude ?? coords.longitude,
    primaryTitle: params?.primaryTitle ?? ROUTE_NAVIGATION_COPY.primaryTitle,
    primaryDistance: params?.primaryDistance ?? ROUTE_NAVIGATION_COPY.primarySubtitle,
    secondaryPrefix: params?.secondaryPrefix ?? ROUTE_NAVIGATION_COPY.secondaryPrefix,
    secondaryAction: params?.secondaryAction ?? ROUTE_NAVIGATION_COPY.secondaryAction,
    estimatedTime:
      params?.estimatedTime ??
      (travelMode === 'walking' ? ROUTE_OVERVIEW_MODAL_COPY.totalTime : store.driveTime),
    remainingDistance: params?.remainingDistance ?? store.distance,
  };
}
