import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';

import type { LatLng, RouteStep } from './routeNavigationData';
import {
  distanceFromPolyline,
  fetchRouteQuote,
  stepEndReached,
  type RouteTravelMode,
} from './storeDetailRouteHelpers';

export type RealtimeNavState = {
  userLocation: LatLng;
  /** Compass heading in degrees (0 = north), null until we have a fix. */
  heading: number | null;
  steps: RouteStep[];
  currentStepIndex: number;
  currentStep: RouteStep | null;
  nextStep: RouteStep | null;
  remainingMeters: number;
  etaSeconds: number;
  isOffRoute: boolean;
  isRerouting: boolean;
  /** True when the user is within `arrivalThresholdMeters` of the destination. */
  hasArrived: boolean;
};

type RealtimeNavOptions = {
  origin: LatLng;
  destination: LatLng;
  mode: RouteTravelMode;
  initialSteps: RouteStep[];
  initialDurationSeconds: number;
  initialDistanceMeters: number;
  /** Re-fetch the route at most every N seconds. */
  rerouteDebounceMs?: number;
  /** Off-route if the user is more than this many meters from the polyline. */
  offRouteThresholdMeters?: number;
  /** Step advances when the user is within this many meters of step end. */
  stepEndThresholdMeters?: number;
  /** Trigger arrival sheet when within this many meters of destination. */
  arrivalThresholdMeters?: number;
  /** Optional callback for "user just arrived". */
  onArrive?: () => void;
};

const DEFAULTS = {
  rerouteDebounceMs: 4_000,
  offRouteThresholdMeters: 35,
  stepEndThresholdMeters: 20,
  arrivalThresholdMeters: 25,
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

/**
 * `useRealtimeNavigation` powers the live navigation experience on the
 * route-navigation screen. It:
 *   1. Subscribes to high-accuracy GPS updates (1s / 3m throttle).
 *   2. Maintains `currentStepIndex`, advancing it when the user crosses
 *      each step's `endLocation` (within 20m).
 *   3. Recomputes `remainingMeters` and `etaSeconds` on every update.
 *   4. Detects off-route (>35m from the current step's polyline) and
 *      triggers a debounced re-route via `fetchRouteQuote`.
 *   5. Flips `hasArrived` when the user is within 25m of the destination.
 *
 * The returned state is a pure derivation; the hook has no side-effects
 * beyond starting/stopping the GPS subscription and the debounced
 * re-route. Callers are responsible for moving the camera, rendering the
 * cards, and showing the arrival sheet.
 */
export function useRealtimeNavigation(opts: RealtimeNavOptions): RealtimeNavState {
  const {
    origin,
    destination,
    mode,
    initialSteps,
    initialDurationSeconds,
    initialDistanceMeters,
    onArrive,
  } = opts;

  const rerouteDebounceMs = opts.rerouteDebounceMs ?? DEFAULTS.rerouteDebounceMs;
  const offRouteThresholdMeters = opts.offRouteThresholdMeters ?? DEFAULTS.offRouteThresholdMeters;
  const stepEndThresholdMeters = opts.stepEndThresholdMeters ?? DEFAULTS.stepEndThresholdMeters;
  const arrivalThresholdMeters = opts.arrivalThresholdMeters ?? DEFAULTS.arrivalThresholdMeters;

  const [userLocation, setUserLocation] = useState<LatLng>(() => origin);
  const [heading, setHeading] = useState<number | null>(null);
  const [steps, setSteps] = useState<RouteStep[]>(initialSteps);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isOffRoute, setIsOffRoute] = useState(false);
  const [isRerouting, setIsRerouting] = useState(false);
  const [hasArrived, setHasArrived] = useState(false);

  // Refs for values that change frequently but are only read inside the
  // GPS callback (avoids re-subscribing on every render).
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const idxRef = useRef(currentStepIndex);
  idxRef.current = currentStepIndex;
  const rerouteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onArriveRef = useRef(onArrive);
  onArriveRef.current = onArrive;
  const hasArrivedRef = useRef(false);
  hasArrivedRef.current = hasArrived;

  /**
   * Schedule a debounced re-route. Multiple off-route samples inside
   * `rerouteDebounceMs` collapse into one fetch.
   */
  const scheduleReroute = useCallback(() => {
    if (rerouteTimerRef.current) return;
    rerouteTimerRef.current = setTimeout(async () => {
      rerouteTimerRef.current = null;
      setIsRerouting(true);
      try {
        const freshOrigin: LatLng = { ...stepsRef.current[idxRef.current]?.endLatLng ?? origin };
        // The fresh origin should be the user's current location, not the
        // previous step's endpoint — otherwise the new route would loop
        // back to where we were before going off-route.
        const liveOrigin = latestLocationRef.current ?? freshOrigin;
        const quote = await fetchRouteQuote(liveOrigin, destination, mode);
        if (quote?.steps && quote.steps.length > 0) {
          setSteps(quote.steps);
          setCurrentStepIndex(0);
          setIsOffRoute(false);
        } else if (quote?.points) {
          // Backend returned a route but no steps — reset to the new polyline
          // and let the synthesized "Head …" fallback take over. We keep
          // the off-route banner up until the user crosses into the new
          // polyline.
          setSteps([]);
          setCurrentStepIndex(0);
        }
      } catch {
        /* swallow; the next GPS sample will retry if still off-route */
      } finally {
        setIsRerouting(false);
      }
    }, rerouteDebounceMs);
  }, [destination, mode, origin, rerouteDebounceMs]);

  const latestLocationRef = useRef<LatLng | null>(null);

  // GPS subscription — uses a ref so we can update the latest user
  // location from inside the off-route debounce.
  useEffect(() => {
    let cancelled = false;
    let posSub: Location.LocationSubscription | null = null;
    let headSub: Location.LocationSubscription | null = null;

    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) return;

        posSub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 1000,
            distanceInterval: 3,
          },
          (position) => {
            if (cancelled) return;
            const loc: LatLng = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };
            latestLocationRef.current = loc;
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
          // Some Android devices don't expose a heading stream; the position
          // callback's `coords.heading` is the fallback, so this is fine.
        }
      } catch {
        /* live tracking is best-effort */
      }
    })();

    return () => {
      cancelled = true;
      posSub?.remove();
      headSub?.remove();
    };
  }, []);

  // Derived metrics — recomputed on every user location / step change.
  useEffect(() => {
    const stepsNow = stepsRef.current;
    if (stepsNow.length === 0) return;

    // 1) Step advancement
    let newIdx = idxRef.current;
    while (newIdx < stepsNow.length - 1) {
      const step = stepsNow[newIdx];
      const nextStep = stepsNow[newIdx + 1];
      // Prefer the next step's `startLatLng` as the gate so a long step
      // doesn't get skipped by jumping straight to its end.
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

    // 2) Off-route detection (perpendicular to current step's polyline).
    const currentStep = stepsNow[newIdx];
    const polyline = currentStep?.polyline ?? [];
    const off = distanceFromPolyline(userLocation, polyline);
    if (off > offRouteThresholdMeters) {
      if (!isOffRoute) setIsOffRoute(true);
      scheduleReroute();
    } else if (isOffRoute) {
      setIsOffRoute(false);
    }

    // 3) Arrival — only flips once, and only when we're not still
    // hugging the (freshly recomputed) first step.
    if (newIdx >= stepsNow.length - 1) {
      const distanceToDest = haversineMeters(userLocation, destination);
      if (distanceToDest <= arrivalThresholdMeters && !hasArrivedRef.current) {
        hasArrivedRef.current = true;
        setHasArrived(true);
        onArriveRef.current?.();
      }
    }
  }, [
    userLocation,
    destination,
    isOffRoute,
    offRouteThresholdMeters,
    stepEndThresholdMeters,
    arrivalThresholdMeters,
    scheduleReroute,
  ]);

  // Clean up the debounce timer on unmount.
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

  // Remaining distance = sum of remaining steps + how far the user still
  // has to go on the current step. We approximate the latter with the
  // straight-line distance from the user to the current step's end, but
  // clamp it to the step's own distanceMeters so a stale fix can never
  // make the remaining distance negative.
  const remainingOnCurrent = currentStep
    ? Math.min(
        currentStep.distanceMeters,
        haversineMeters(userLocation, currentStep.endLatLng),
      )
    : 0;
  const remainingAfterCurrent = sumFromIndex(
    steps,
    currentStepIndex + 1,
    (s) => s.distanceMeters,
  );
  const remainingMeters =
    Math.max(0, remainingOnCurrent) + Math.max(0, remainingAfterCurrent);

  // ETA mirrors the distance split: how long the current step will take
  // given remaining distance / step distance, plus the rest of the steps.
  const stepRatio =
    currentStep && currentStep.distanceMeters > 0
      ? Math.min(1, Math.max(0, remainingOnCurrent / currentStep.distanceMeters))
      : 0;
  const remainingEtaCurrent = currentStep ? currentStep.durationSeconds * stepRatio : 0;
  const remainingEtaAfter = sumFromIndex(steps, currentStepIndex + 1, (s) => s.durationSeconds);
  const etaSeconds = Math.max(0, remainingEtaCurrent) + Math.max(0, remainingEtaAfter);

  // The screen will fall back to the seed values while we are still
  // waiting for the very first GPS fix; clamp the lower bound so the
  // UI never shows a negative or zero ETA right after a re-route.
  const safeEtaSeconds = steps.length === 0 ? initialDurationSeconds : etaSeconds;
  const safeRemainingMeters = steps.length === 0 ? initialDistanceMeters : remainingMeters;

  return {
    userLocation,
    heading,
    steps,
    currentStepIndex,
    currentStep,
    nextStep,
    remainingMeters: safeRemainingMeters,
    etaSeconds: safeEtaSeconds,
    isOffRoute,
    isRerouting,
    hasArrived,
  };
}
