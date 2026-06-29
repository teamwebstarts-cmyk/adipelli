import { displayStepInstruction } from './navigationInstructionUtils';
import type { RouteTravelMode } from './figma/routeOverviewModalAssets';

export type LatLng = { latitude: number; longitude: number };

/**
 * A single turn-by-turn step from Google Routes API. Decoded by the backend
 * (`googleMapsService.getDirections`) and passed through the route quote
 * into the navigation screen. The UI consumes the `instruction` string and
 * `maneuver` enum directly; the `polyline` is the segment of the route
 * that completes this step (used for off-route detection and accurate
 * remaining-distance calculations).
 */
export type RouteStep = {
  distanceMeters: number;
  durationSeconds: number;
  /** Decoded polyline for the step (start → end). */
  polyline: LatLng[];
  startLatLng: LatLng;
  endLatLng: LatLng;
  /**
   * Spoken turn instruction, e.g. "Turn right onto Main St".
   * Falls back to a phrase built from `maneuver` when Google omits it.
   */
  instruction: string;
  /**
   * Google maneuver enum, e.g. 'TURN_RIGHT', 'TURN_LEFT', 'DEPART',
   * 'ARRIVE', 'MERGE', 'FORK_LEFT', 'ROUNDABOUT_LEFT', 'STRAIGHT', etc.
   */
  maneuver: string | null;
  /** Road name from the navigation instruction, if available. */
  roadName: string | null;
};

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
  /**
   * Numeric distance / duration in meters / seconds. When the parent
   * pre-fetches the route quote from the backend it passes these in so
   * the navigation screen can show accurate live metrics without an
   * extra API call.
   */
  routeDistanceMeters?: number;
  routeDurationSeconds?: number;
  /**
   * Per-step instructions, decoded from the backend's `steps[]`. Optional
   * because the older field mask only returned the top-level polyline.
   */
  routeSteps?: RouteStep[];
  /** Map-first preview before live GPS navigation (default true from store detail). */
  preview?: boolean;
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
  /**
   * Real turn-by-turn step data, when the backend supplied it. The UI
   * prefers these over the synthesized `primaryInstruction` fields
   * above (which are kept purely as a fallback).
   */
  currentStep?: RouteStep | null;
  nextStep?: RouteStep | null;
  /**
   * Decoded `currentStep.maneuver` propagated as a top-level field so
   * the primary card can pick the right icon without re-deriving it.
   */
  currentManeuver?: string | null;
};

export function resolveRouteNavigationSession(
  params?: RouteNavigationParams,
): RouteNavigationSession {
  const travelMode = params?.travelMode ?? 'vehicle';
  const firstStep = params?.routeSteps?.[0] ?? null;
  const secondStep = params?.routeSteps?.[1] ?? null;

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
    secondaryAction: secondStep ? displayStepInstruction(secondStep) : 'Follow the route',
    estimatedTime: params?.estimatedTime ?? '—',
    remainingDistance: params?.remainingDistance ?? '—',
    primaryInstruction: firstStep ? displayStepInstruction(firstStep) : undefined,
    primaryInstructionDistance: undefined,
    primaryHeading: undefined,
    currentStep: firstStep,
    nextStep: secondStep,
    currentManeuver: firstStep?.maneuver ?? null,
  };
}
