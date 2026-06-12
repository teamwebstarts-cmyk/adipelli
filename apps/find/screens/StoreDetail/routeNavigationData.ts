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
  /** Epoch ms at which `originLat/Lng` were resolved; 0 if unknown. */
  originResolvedAt?: number;
  /** Encoded polyline (Google polyline algorithm) for the chosen mode. */
  routePoints?: string;
  /** Resolved route distance / duration text for the chosen mode. */
  routeDistance?: string;
  routeDuration?: string;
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
  /** Headline turn instruction (e.g. "Head north-east"). */
  primaryInstruction?: string;
  /** Distance to the next maneuver (e.g. "0.3 mi"). */
  primaryInstructionDistance?: string;
  /** Direction the polyline is heading. */
  primaryHeading?: string;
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
    primaryInstruction: undefined,
    primaryInstructionDistance: undefined,
    primaryHeading: undefined,
  };
}
