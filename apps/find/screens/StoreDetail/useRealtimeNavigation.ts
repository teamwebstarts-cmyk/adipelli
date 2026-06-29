import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Location from 'expo-location';

import { mergeStepPolylines } from './navigationInstructionUtils';
import type { LatLng, RouteStep } from './routeNavigationData';
import {
  decodePolyline,
  distanceFromPolyline,
  fetchRouteQuote,
  stepEndReached,
  type RouteTravelMode,
} from './storeDetailRouteHelpers';

export type RealtimeNavState = {
  userLocation: LatLng;
  heading: number | null;
  steps: RouteStep[];
  currentStepIndex: number;
  currentStep: RouteStep | null;
  nextStep: RouteStep | null;
  /** Merged polyline for map + off-route checks. */
  routePolyline: LatLng[];
  remainingMeters: number;
  etaSeconds: number;
  isOffRoute: boolean;
  isRerouting: boolean;
  hasArrived: boolean;
};

type RealtimeNavOptions = {
  origin: LatLng;
  destination: LatLng;
  mode: RouteTravelMode;
  initialSteps: RouteStep[];
  /** Encoded polyline when steps are empty. */
  initialRoutePoints?: string;
  initialDurationSeconds: number;
  initialDistanceMeters: number;
  rerouteDebounceMs?: number;
  /** Min gap between successful reroute API calls. */
  rerouteCooldownMs?: number;
  offRouteThresholdMeters?: number;
  /** Consecutive GPS samples beyond threshold before off-route. */
  offRouteSamplesRequired?: number;
  stepEndThresholdMeters?: number;
  arrivalThresholdMeters?: number;
  onArrive?: () => void;
  /** When false, no GPS watch / off-route / arrival (route preview). */
  enabled?: boolean;
};

const DEFAULTS = {
  rerouteDebounceMs: 8_000,
  rerouteCooldownMs: 45_000,
  offRouteThresholdMeters: 55,
  offRouteSamplesRequired: 3,
  stepEndThresholdMeters: 25,
  arrivalThresholdMeters: 30,
};

const EARTH_RADIUS_M = 6_371_000;
const toRad = (d: number) => (d * Math.PI) / 180;

function haversineMeters(a: LatLng, b: LatLng): number {
  const dφ = toRad(b.latitude - a.latitude);
  const dλ = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dφ / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dλ / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

function sumFromIndex(steps: RouteStep[], index: number, pick: (s: RouteStep) => number): number {
  let total = 0;
  for (let i = index; i < steps.length; i += 1) total += pick(steps[i]) || 0;
  return total;
}

function buildRoutePolyline(steps: RouteStep[], encodedFallback?: string): LatLng[] {
  const merged = mergeStepPolylines(steps);
  if (merged.length > 1) return merged;
  if (encodedFallback) {
    const decoded = decodePolyline(encodedFallback);
    if (decoded.length > 1) return decoded;
  }
  return merged;
}

const EMPTY_ROUTE_STEPS: RouteStep[] = [];

export function useRealtimeNavigation(opts: RealtimeNavOptions): RealtimeNavState {
  const {
    origin,
    destination,
    mode,
    initialSteps,
    initialRoutePoints,
    initialDurationSeconds,
    initialDistanceMeters,
    onArrive,
    enabled = true,
  } = opts;

  const rerouteDebounceMs = opts.rerouteDebounceMs ?? DEFAULTS.rerouteDebounceMs;
  const rerouteCooldownMs = opts.rerouteCooldownMs ?? DEFAULTS.rerouteCooldownMs;
  const offRouteThresholdMeters =
    opts.offRouteThresholdMeters ??
    (mode === 'walking' ? 40 : DEFAULTS.offRouteThresholdMeters);
  const offRouteSamplesRequired = opts.offRouteSamplesRequired ?? DEFAULTS.offRouteSamplesRequired;
  const stepEndThresholdMeters = opts.stepEndThresholdMeters ?? DEFAULTS.stepEndThresholdMeters;
  const arrivalThresholdMeters = opts.arrivalThresholdMeters ?? DEFAULTS.arrivalThresholdMeters;

  const [userLocation, setUserLocation] = useState<LatLng>(() => origin);
  const [heading, setHeading] = useState<number | null>(null);
  const [steps, setSteps] = useState<RouteStep[]>(initialSteps);
  const [routePolyline, setRoutePolyline] = useState<LatLng[]>(() =>
    buildRoutePolyline(initialSteps, initialRoutePoints),
  );
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isOffRoute, setIsOffRoute] = useState(false);
  const [isRerouting, setIsRerouting] = useState(false);
  const [hasArrived, setHasArrived] = useState(false);

  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const routePolylineRef = useRef(routePolyline);
  routePolylineRef.current = routePolyline;
  const idxRef = useRef(currentStepIndex);
  idxRef.current = currentStepIndex;
  const rerouteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRerouteAtRef = useRef(0);
  const offRouteStreakRef = useRef(0);
  const onArriveRef = useRef(onArrive);
  onArriveRef.current = onArrive;
  const hasArrivedRef = useRef(false);
  hasArrivedRef.current = hasArrived;
  const latestLocationRef = useRef<LatLng | null>(null);
  /** Arrival only after a real GPS watch fix — avoids false arrive on stale origin. */
  const gotLiveFixRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      gotLiveFixRef.current = false;
      return;
    }
    gotLiveFixRef.current = false;
    hasArrivedRef.current = false;
    setHasArrived(false);
    setUserLocation(origin);
  }, [enabled, origin.latitude, origin.longitude]);

  const applyQuote = useCallback((quote: Awaited<ReturnType<typeof fetchRouteQuote>>) => {
    if (quote?.steps && quote.steps.length > 0) {
      setSteps(quote.steps);
      setRoutePolyline(buildRoutePolyline(quote.steps, quote.points));
      setCurrentStepIndex(0);
      idxRef.current = 0;
      offRouteStreakRef.current = 0;
      setIsOffRoute(false);
      return;
    }
    if (quote?.points) {
      setSteps([]);
      setRoutePolyline(decodePolyline(quote.points));
      setCurrentStepIndex(0);
      idxRef.current = 0;
    }
  }, []);

  const scheduleReroute = useCallback(() => {
    if (rerouteTimerRef.current) return;
    const sinceLast = Date.now() - lastRerouteAtRef.current;
    if (sinceLast < rerouteCooldownMs) return;

    rerouteTimerRef.current = setTimeout(async () => {
      rerouteTimerRef.current = null;
      if (Date.now() - lastRerouteAtRef.current < rerouteCooldownMs) return;

      setIsRerouting(true);
      try {
        const liveOrigin = latestLocationRef.current ?? origin;
        const quote = await fetchRouteQuote(liveOrigin, destination, mode);
        if (quote) {
          lastRerouteAtRef.current = Date.now();
          applyQuote(quote);
        }
      } catch {
        /* next off-route streak can retry after cooldown */
      } finally {
        setIsRerouting(false);
      }
    }, rerouteDebounceMs);
  }, [applyQuote, destination, mode, origin, rerouteCooldownMs, rerouteDebounceMs]);

  const initialStepsLen = initialSteps.length;
  useEffect(() => {
    if (!enabled && initialStepsLen === 0) return;
    setSteps(initialSteps);
    setRoutePolyline(buildRoutePolyline(initialSteps, initialRoutePoints));
    setCurrentStepIndex(0);
    idxRef.current = 0;
    hasArrivedRef.current = false;
    setHasArrived(false);
  }, [initialStepsLen, initialRoutePoints, enabled]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let posSub: Location.LocationSubscription | null = null;
    let headSub: Location.LocationSubscription | null = null;

    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) return;

        posSub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1000,
            distanceInterval: mode === 'walking' ? 8 : 5,
          },
          (position) => {
            if (cancelled) return;
            const loc: LatLng = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };
            latestLocationRef.current = loc;
            gotLiveFixRef.current = true;
            if (typeof position.coords.heading === 'number' && position.coords.heading >= 0) {
              setHeading(position.coords.heading);
            }
            setUserLocation(loc);
          },
        );

        try {
          headSub = await Location.watchHeadingAsync((h) => {
            if (cancelled) return;
            if (typeof h?.trueHeading === 'number' && h.trueHeading >= 0) {
              setHeading(h.trueHeading);
            } else if (typeof h?.magHeading === 'number' && h.magHeading >= 0) {
              setHeading(h.magHeading);
            }
          });
        } catch {
          /* heading optional */
        }
      } catch {
        /* best-effort */
      }
    })();

    return () => {
      cancelled = true;
      posSub?.remove();
      headSub?.remove();
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const stepsNow = stepsRef.current;
    const polyline =
      routePolylineRef.current.length > 1
        ? routePolylineRef.current
        : stepsNow[idxRef.current]?.polyline ?? [];

    if (stepsNow.length > 0) {
      let newIdx = idxRef.current;
      while (newIdx < stepsNow.length - 1) {
        const step = stepsNow[newIdx];
        const nextStep = stepsNow[newIdx + 1];
        const gate = nextStep?.startLatLng ?? step.endLatLng;
        if (stepEndReached(userLocation, gate, stepEndThresholdMeters)) {
          newIdx += 1;
        } else {
          break;
        }
      }
      if (newIdx !== idxRef.current) {
        idxRef.current = newIdx;
        setCurrentStepIndex(newIdx);
      }
    }

    if (polyline.length >= 2) {
      const offDist = distanceFromPolyline(userLocation, polyline);
      if (offDist > offRouteThresholdMeters) {
        offRouteStreakRef.current += 1;
        if (offRouteStreakRef.current >= offRouteSamplesRequired) {
          if (!isOffRoute) setIsOffRoute(true);
          scheduleReroute();
        }
      } else {
        offRouteStreakRef.current = 0;
        if (isOffRoute) setIsOffRoute(false);
      }
    }

    const distanceToDest = haversineMeters(userLocation, destination);
    if (
      gotLiveFixRef.current &&
      distanceToDest <= arrivalThresholdMeters &&
      !hasArrivedRef.current
    ) {
      hasArrivedRef.current = true;
      setHasArrived(true);
      onArriveRef.current?.();
    }
  }, [
    userLocation,
    destination,
    isOffRoute,
    offRouteThresholdMeters,
    offRouteSamplesRequired,
    stepEndThresholdMeters,
    arrivalThresholdMeters,
    scheduleReroute,
    enabled,
  ]);

  useEffect(
    () => () => {
      if (rerouteTimerRef.current) {
        clearTimeout(rerouteTimerRef.current);
        rerouteTimerRef.current = null;
      }
    },
    [],
  );

  const currentStep = steps[currentStepIndex] ?? null;
  const nextStep = steps[currentStepIndex + 1] ?? null;

  const remainingOnCurrent = currentStep
    ? Math.min(currentStep.distanceMeters, haversineMeters(userLocation, currentStep.endLatLng))
    : 0;
  const remainingAfterCurrent = sumFromIndex(steps, currentStepIndex + 1, (s) => s.distanceMeters);
  const remainingMeters = Math.max(0, remainingOnCurrent) + Math.max(0, remainingAfterCurrent);

  const stepRatio =
    currentStep && currentStep.distanceMeters > 0
      ? Math.min(1, Math.max(0, remainingOnCurrent / currentStep.distanceMeters))
      : 0;
  const remainingEtaCurrent = currentStep ? currentStep.durationSeconds * stepRatio : 0;
  const remainingEtaAfter = sumFromIndex(steps, currentStepIndex + 1, (s) => s.durationSeconds);
  const etaSeconds = Math.max(0, remainingEtaCurrent) + Math.max(0, remainingEtaAfter);

  const safeEtaSeconds = steps.length === 0 ? initialDurationSeconds : etaSeconds;
  const safeRemainingMeters = steps.length === 0 ? initialDistanceMeters : remainingMeters;

  return useMemo(
    () => ({
      userLocation,
      heading,
      steps,
      currentStepIndex,
      currentStep,
      nextStep,
      routePolyline,
      remainingMeters: safeRemainingMeters,
      etaSeconds: safeEtaSeconds,
      isOffRoute,
      isRerouting,
      hasArrived,
    }),
    [
      userLocation,
      heading,
      steps,
      currentStepIndex,
      currentStep,
      nextStep,
      routePolyline,
      safeRemainingMeters,
      safeEtaSeconds,
      isOffRoute,
      isRerouting,
      hasArrived,
    ],
  );
}
