import type { RouteTravelMode } from './figma/routeOverviewModalAssets';

export type RouteNavigationParams = {
  storeId?: string;
  destinationName?: string;
  destinationAddress?: string;
  latitude: number;
  longitude: number;
  travelMode?: RouteTravelMode;
  estimatedTime?: string;
  remainingDistance?: string;
  originLat?: number;
  originLng?: number;
};

export type RouteNavigationSession = {
  storeId?: string;
  destinationName: string;
  destinationAddress?: string;
  travelMode: RouteTravelMode;
  latitude: number;
  longitude: number;
  originLat?: number;
  originLng?: number;
  primaryTitle: string;
  primaryDistance: string;
  secondaryPrefix: string;
  secondaryAction: string;
  estimatedTime: string;
  remainingDistance: string;
};

export function resolveRouteNavigationSession(
  params?: RouteNavigationParams,
): RouteNavigationSession {
  const travelMode = params?.travelMode ?? 'vehicle';

  return {
    storeId: params?.storeId,
    destinationName: params?.destinationName ?? 'Destination',
    destinationAddress: params?.destinationAddress,
    travelMode,
    latitude: params?.latitude ?? 0,
    longitude: params?.longitude ?? 0,
    originLat: params?.originLat,
    originLng: params?.originLng,
    primaryTitle: params?.destinationName ?? 'Head to destination',
    primaryDistance: params?.remainingDistance ?? 'Calculating route…',
    secondaryPrefix: 'Then',
    secondaryAction: 'Follow the highlighted route',
    estimatedTime: params?.estimatedTime ?? '—',
    remainingDistance: params?.remainingDistance ?? '—',
  };
}
