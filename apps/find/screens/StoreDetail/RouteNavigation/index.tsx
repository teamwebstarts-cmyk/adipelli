import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Keyboard,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { locationService } from '@/services';
import { UserLocationPulseMapCircles } from '@/screens/Location/figma/userLocationPulseMapCircles';

import {
  NavigationBottomSheet,
  NavigationCompactHeader,
  NavigationDestinationStoreMarker,
  NavigationFallbackBanner,
  NavigationPrimaryInstructionCard,
  NavigationPreviewCompactBar,
  NavigationPreviewSearchPanel,
  type PreviewSheetMode,
  NavigationRecenterButton,
  NavigationSecondaryInstructionCard,
} from '../figma/routeNavigationFigmaUi';
import type { RouteTravelMode } from '../figma/routeOverviewModalAssets';
import {
  ROUTE_NAVIGATION_ASSETS,
  ROUTE_NAVIGATION_DEFAULT_REGION,
  ROUTE_NAVIGATION_LAYOUT,
} from '../figma/routeNavigationScreenAssets';
import { displayStepInstruction } from '../navigationInstructionUtils';
import {
  resolveRouteNavigationSession,
  type LatLng,
  type RouteNavigationParams,
  type RouteNavigationSession,
  type RouteStep,
} from '../routeNavigationData';
import {
  decodePolyline,
  fetchRouteQuote,
  fetchRouteQuotes,
  haversineMeters,
  requestLiveOriginForNavigation,
  offsetByBearing,
  resolveNavHeading,
  resolvePreviewOrigin,
  snapToPolyline,
  splitPolylineAtUser,
  type RouteQuote,
} from '../storeDetailRouteHelpers';
import { useRealtimeNavigation } from '../useRealtimeNavigation';

type NavProp = NativeStackNavigationProp<Record<string, object | undefined>>;

function regionFromCoords(coords: LatLng[]): Region {
  if (coords.length === 0) {
    return {
      latitude: ROUTE_NAVIGATION_DEFAULT_REGION.latitude,
      longitude: ROUTE_NAVIGATION_DEFAULT_REGION.longitude,
      latitudeDelta: ROUTE_NAVIGATION_DEFAULT_REGION.latitudeDelta,
      longitudeDelta: ROUTE_NAVIGATION_DEFAULT_REGION.longitudeDelta,
    };
  }
  const lats = coords.map((c) => c.latitude);
  const lngs = coords.map((c) => c.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latDelta = Math.max(0.018, (maxLat - minLat) * 2.85);
  const lngDelta = Math.max(0.018, (maxLng - minLng) * 2.85);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
  };
}

const POLYLINE_STYLES = {
  driving: { color: '#FE5200', width: 5, dash: undefined as number[] | undefined },
  walking: { color: '#3D7BFE', width: 4, dash: [12, 8] as number[] },
};

const LIVE_NAV_ZOOM = { driving: 18, walking: 17 } as const;
const LIVE_NAV_PITCH = { driving: 55, walking: 0 } as const;
/** Camera center sits ahead of the user so the dot reads in the lower third (Google Maps style). */
const LIVE_NAV_LOOK_AHEAD_M = { driving: 140, walking: 45 } as const;
const EMPTY_ROUTE_STEPS: RouteStep[] = [];

function apiMode(mode: RouteTravelMode): 'driving' | 'walking' {
  return mode === 'walking' ? 'walking' : 'driving';
}

function formatMeters(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 ft';
  if (meters < 1609.344) {
    const feet = Math.round(meters * 3.28084);
    return `${feet.toLocaleString()} ft`;
  }
  const miles = meters / 1609.344;
  return `${miles.toFixed(miles < 10 ? 1 : 0)} mi`;
}

/** Metric distance for route preview header — m under 1 km, else km. */
function formatMetricDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

function formatPreviewDistance(quote: RouteQuote | null): string {
  if (quote?.distanceMeters != null && Number.isFinite(quote.distanceMeters)) {
    return formatMetricDistance(quote.distanceMeters);
  }
  return quote?.distance ?? '—';
}

function formatPreviewDuration(quote: RouteQuote | null): string {
  if (quote?.durationSeconds != null && Number.isFinite(quote.durationSeconds)) {
    return formatEta(quote.durationSeconds);
  }
  return quote?.duration ?? '—';
}

function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return '< 1 min';
  if (minutes >= 60) {
    const hrs = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${hrs} hr ${m} min`;
  }
  return `${minutes} min`;
}

function formatInDistance(meters: number): string {
  return `In ${formatMetricDistance(meters)}`;
}

function quoteForMode(
  quotes: { driving: RouteQuote | null; walking: RouteQuote | null } | null,
  mode: RouteTravelMode,
): RouteQuote | null {
  if (!quotes) return null;
  return mode === 'walking' ? quotes.walking : quotes.driving;
}

function applyQuoteToRoute(
  quote: RouteQuote | null,
  origin: LatLng,
  destination: LatLng,
): { coords: LatLng[]; fallback: boolean } {
  if (quote?.points) {
    const decoded = decodePolyline(quote.points);
    if (decoded.length > 1) {
      return { coords: decoded, fallback: decoded.length < 3 };
    }
  }
  return { coords: [origin, destination], fallback: true };
}

export default function RouteNavigationScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute();
  const params = (route.params ?? {}) as RouteNavigationParams;
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const mapReadyRef = useRef(false);
  const fitDoneRef = useRef(false);
  const cameraFollowRef = useRef(false);
  const userPannedRef = useRef(false);

  const destination = useMemo(
    () => ({ latitude: params.latitude, longitude: params.longitude }),
    [params.latitude, params.longitude],
  );

  const startInPreview = params.preview !== false;

  const [liveNavActive, setLiveNavActive] = useState(!startInPreview);
  const [previewOrigin, setPreviewOrigin] = useState<LatLng | null>(null);
  const [previewOriginLabel, setPreviewOriginLabel] = useState('');
  const [previewTravelMode, setPreviewTravelMode] = useState<RouteTravelMode>(
    params.travelMode ?? 'vehicle',
  );
  const [previewQuotes, setPreviewQuotes] = useState<{
    driving: RouteQuote | null;
    walking: RouteQuote | null;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(startInPreview);
  const [startingLive, setStartingLive] = useState(false);
  const [previewSheetMode, setPreviewSheetMode] = useState<PreviewSheetMode>('compact');

  const [originQuery, setOriginQuery] = useState('');
  const debouncedOriginQuery = useDebouncedValue(originQuery);
  const [originResults, setOriginResults] = useState<
    { id: string; title: string; subtitle: string }[]
  >([]);

  const [liveOrigin, setLiveOrigin] = useState<LatLng | null>(() => {
    if (params.originLat != null && params.originLng != null && !startInPreview) {
      return { latitude: params.originLat, longitude: params.originLng };
    }
    return null;
  });
  const [routeCoords, setRouteCoords] = useState<LatLng[]>([]);
  const [isFallbackRoute, setIsFallbackRoute] = useState(false);
  const [liveSteps, setLiveSteps] = useState<RouteStep[]>(params.routeSteps ?? []);
  const [liveRoutePoints, setLiveRoutePoints] = useState<string | undefined>(params.routePoints);
  const [liveDurationSeconds, setLiveDurationSeconds] = useState(params.routeDurationSeconds ?? 0);
  const [liveDistanceMeters, setLiveDistanceMeters] = useState(params.routeDistanceMeters ?? 0);

  const [userPannedState, setUserPannedState] = useState(false);
  const [cameraFollow, setCameraFollow] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [destMarkerTracks, setDestMarkerTracks] = useState(true);
  const [mapZoomDelta, setMapZoomDelta] = useState(ROUTE_NAVIGATION_DEFAULT_REGION.latitudeDelta);

  const navOrigin = liveNavActive ? liveOrigin : previewOrigin;

  const baseSession = useMemo(() => resolveRouteNavigationSession(params), [params]);

  const realtime = useRealtimeNavigation({
    origin: navOrigin ?? destination,
    destination,
    mode: apiMode(previewTravelMode),
    initialSteps: liveNavActive ? liveSteps : EMPTY_ROUTE_STEPS,
    initialRoutePoints: liveNavActive ? liveRoutePoints : undefined,
    initialDurationSeconds: liveNavActive ? liveDurationSeconds : 0,
    initialDistanceMeters: liveNavActive ? liveDistanceMeters : 0,
    enabled: liveNavActive && navOrigin != null,
    onArrive: () => setArrived(true),
  });

  const [session, setSession] = useState<RouteNavigationSession>(() => ({
    ...baseSession,
    estimatedTime: params.estimatedTime ?? '—',
    remainingDistance: params.remainingDistance ?? '—',
  }));

  const activePreviewQuote = quoteForMode(previewQuotes, previewTravelMode);

  const previewTime = formatPreviewDuration(activePreviewQuote);
  const previewDistance = formatPreviewDistance(activePreviewQuote);
  const vehicleDuration = previewQuotes?.driving?.duration ?? '—';
  const walkingDuration = previewQuotes?.walking?.duration ?? '—';

  const mapRegion = useMemo(
    () =>
      regionFromCoords([
        destination,
        navOrigin ?? {
          latitude: ROUTE_NAVIGATION_DEFAULT_REGION.latitude,
          longitude: ROUTE_NAVIGATION_DEFAULT_REGION.longitude,
        },
      ]),
    [destination, navOrigin],
  );

  useEffect(() => {
    setMapZoomDelta(mapRegion.latitudeDelta);
  }, [mapRegion.latitudeDelta]);

  const loadPreviewRoutes = useCallback(
    async (origin: LatLng) => {
      setLoadingPreview(true);
      try {
        const quotes = await fetchRouteQuotes(origin, destination);
        setPreviewQuotes(quotes);
        const chosen = quoteForMode(quotes, previewTravelMode);
        const { coords, fallback } = applyQuoteToRoute(chosen, origin, destination);
        setRouteCoords(coords);
        setIsFallbackRoute(fallback);
      } catch {
        setPreviewQuotes(null);
        setRouteCoords([origin, destination]);
        setIsFallbackRoute(true);
      } finally {
        setLoadingPreview(false);
      }
    },
    [destination],
  );

  useEffect(() => {
    if (!startInPreview || liveNavActive) return;
    let mounted = true;
    (async () => {
      const { origin, label } = await resolvePreviewOrigin();
      if (!mounted) return;
      if (origin) {
        setPreviewOrigin(origin);
        setPreviewOriginLabel(label);
        await loadPreviewRoutes(origin);
      } else {
        setLoadingPreview(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [liveNavActive, loadPreviewRoutes, startInPreview]);

  useEffect(() => {
    if (liveNavActive || !previewOrigin || !previewQuotes) return;
    const chosen = quoteForMode(previewQuotes, previewTravelMode);
    const { coords, fallback } = applyQuoteToRoute(chosen, previewOrigin, destination);
    setRouteCoords(coords);
    setIsFallbackRoute(fallback);
  }, [previewTravelMode, previewOrigin, previewQuotes, liveNavActive, destination]);

  useEffect(() => {
    const q = debouncedOriginQuery.trim();
    if (q.length <= 2) {
      setOriginResults([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const rows = await locationService.searchOnce(q);
        if (cancelled) return;
        setOriginResults(
          (rows ?? []).slice(0, 4).map((item) => ({
            id: item.placeId,
            title: item.description?.split(',')[0]?.trim() || 'Location',
            subtitle: item.description,
          })),
        );
      } catch {
        if (!cancelled) setOriginResults([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedOriginQuery]);

  const handleSelectOrigin = useCallback(
    async (placeId: string) => {
      setOriginQuery('');
      setOriginResults([]);
      setPreviewSheetMode('compact');
      try {
        const details = await locationService.fetchPlaceDetailsOnce(placeId);
        if (!details) return;
        const origin: LatLng = { latitude: details.lat, longitude: details.lng };
        const label = details.formattedAddress?.split(',')[0]?.trim() || 'Custom start';
        setPreviewOrigin(origin);
        setPreviewOriginLabel(label);
        fitDoneRef.current = false;
        await loadPreviewRoutes(origin);
      } catch {
        /* ignore */
      }
    },
    [loadPreviewRoutes],
  );

  const handleOriginAtCoord = useCallback(
    async (coord: LatLng) => {
      setPreviewOrigin(coord);
      setPreviewOriginLabel('Custom start');
      setPreviewSheetMode('compact');
      fitDoneRef.current = false;
      try {
        const rev = await Location.reverseGeocodeAsync(coord);
        const first = rev?.[0];
        if (first) {
          const name = [first.district, first.city, first.subregion].filter(Boolean).join(', ');
          if (name) setPreviewOriginLabel(name.split(',')[0]?.trim() || 'Custom start');
        }
      } catch {
        /* ignore */
      }
      await loadPreviewRoutes(coord);
    },
    [loadPreviewRoutes],
  );

  useEffect(() => {
    if (liveNavActive && realtime.routePolyline.length > 1) {
      setRouteCoords(realtime.routePolyline);
      setIsFallbackRoute(false);
    }
  }, [liveNavActive, realtime.routePolyline]);

  useEffect(() => {
    if (!liveNavActive && params.routePoints && !startInPreview) {
      const decoded = decodePolyline(params.routePoints);
      if (decoded.length > 1) {
        setRouteCoords(decoded);
        setIsFallbackRoute(decoded.length < 3);
      }
    }
  }, [liveNavActive, params.routePoints, startInPreview]);

  useEffect(() => {
    setSession(baseSession);
  }, [baseSession]);

  useEffect(() => {
    const t = setTimeout(() => setDestMarkerTracks(false), 2500);
    return () => clearTimeout(t);
  }, []);

  const previewEdgePadding = useMemo(() => {
    const L = ROUTE_NAVIGATION_LAYOUT;
    const side = u(56);
    const breathe = u(52);
    const headerBlock =
      insets.top + u(L.headerTopGap) + u(L.compactHeaderMinHeight) + u(32) + breathe;
    const searchTopExtra = previewSheetMode === 'search' ? u(100) : 0;
    const compactBarBlock = insets.bottom + u(8) + u(156) + breathe;
    return {
      top: headerBlock + searchTopExtra,
      right: side + breathe,
      bottom: compactBarBlock,
      left: side + breathe,
    };
  }, [u, insets.top, insets.bottom, previewSheetMode]);

  const fitTargets = useCallback((): LatLng[] => {
    if (liveNavActive) return [];
    const start = navOrigin ?? (routeCoords.length > 0 ? routeCoords[0] : null);
    if (start) return [start, destination];
    return [destination];
  }, [routeCoords, navOrigin, destination, liveNavActive]);

  const animateNavCamera = useCallback(
    (userPoint: LatLng, heading: number, duration = 600) => {
      if (!mapReadyRef.current || !mapRef.current) return;
      const mode = apiMode(previewTravelMode);
      const lookAhead = LIVE_NAV_LOOK_AHEAD_M[mode];
      const center = offsetByBearing(userPoint, heading, lookAhead);
      mapRef.current.animateCamera(
        {
          center,
          zoom: LIVE_NAV_ZOOM[mode],
          pitch: LIVE_NAV_PITCH[mode],
          heading,
        },
        { duration },
      );
    },
    [previewTravelMode],
  );

  const beginLiveCameraFollow = useCallback(
    (center: LatLng, heading: number) => {
      cameraFollowRef.current = true;
      setCameraFollow(true);
      fitDoneRef.current = true;
      animateNavCamera(center, heading, 800);
    },
    [animateNavCamera],
  );

  const fitMapToRoute = useCallback(
    (enableFollow = false) => {
      if (!mapReadyRef.current) return false;

      if (liveNavActive) {
        if (enableFollow && navOrigin) {
          const poly =
            realtime.routePolyline.length > 1 ? realtime.routePolyline : routeCoords;
          const snapped = poly.length > 1 ? snapToPolyline(navOrigin, poly) : navOrigin;
          const heading = resolveNavHeading(
            snapped,
            null,
            poly,
            realtime.currentStep?.endLatLng ?? null,
          );
          beginLiveCameraFollow(snapped, heading);
        }
        return true;
      }

      const coords = fitTargets();
      if (coords.length < 1) return false;

      const previewPadding = previewEdgePadding;

      if (coords.length >= 2) {
        mapRef.current?.fitToCoordinates(coords, {
          edgePadding: previewPadding,
          animated: true,
        });
      } else {
        mapRef.current?.animateToRegion(regionFromCoords(coords), 400);
      }
      fitDoneRef.current = true;
      return true;
    },
    [
      beginLiveCameraFollow,
      fitTargets,
      liveNavActive,
      navOrigin,
      previewEdgePadding,
      realtime.currentStep?.endLatLng,
      realtime.routePolyline,
      routeCoords,
    ],
  );

  useEffect(() => {
    if (liveNavActive) return;
    fitDoneRef.current = false;
    const t = setTimeout(() => fitMapToRoute(false), 80);
    return () => clearTimeout(t);
  }, [previewSheetMode, liveNavActive, fitMapToRoute]);

  useEffect(() => {
    if (liveNavActive) return;
    if (fitMapToRoute(false)) return;
    const t = setTimeout(() => fitMapToRoute(false), 300);
    const t2 = setTimeout(() => fitMapToRoute(false), 900);
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
  }, [fitMapToRoute, liveNavActive, routeCoords.length, previewOrigin?.latitude]);

  useEffect(() => {
    if (!liveNavActive || !mapReadyRef.current) return;
    if (!cameraFollowRef.current) return;
    if (userPannedRef.current) return;

    const poly =
      realtime.routePolyline.length > 1 ? realtime.routePolyline : routeCoords;
    const snapped = poly.length > 1 ? snapToPolyline(realtime.userLocation, poly) : realtime.userLocation;
    const heading = resolveNavHeading(
      snapped,
      realtime.heading,
      poly,
      realtime.currentStep?.endLatLng ?? null,
    );
    animateNavCamera(snapped, heading, 450);
  }, [
    liveNavActive,
    previewTravelMode,
    realtime.userLocation,
    realtime.heading,
    realtime.routePolyline,
    realtime.currentStep?.endLatLng,
    routeCoords,
    animateNavCamera,
  ]);

  useEffect(() => {
    if (!liveNavActive) return;
    const instruction = displayStepInstruction(realtime.currentStep);
    const maneuverMeters = realtime.currentStep
      ? haversineMeters(realtime.userLocation, realtime.currentStep.endLatLng)
      : realtime.remainingMeters;
    const nextMeters = realtime.nextStep?.distanceMeters ?? 0;
    const nextInstruction = realtime.nextStep
      ? `${displayStepInstruction(realtime.nextStep)}${nextMeters > 0 ? ` · ${formatInDistance(nextMeters)}` : ''}`
      : 'Follow the route';

    setSession((prev) => ({
      ...prev,
      currentStep: realtime.currentStep,
      nextStep: realtime.nextStep,
      currentManeuver: realtime.currentStep?.maneuver ?? null,
      primaryInstruction: instruction,
      primaryInstructionDistance: formatInDistance(maneuverMeters),
      secondaryAction: nextInstruction,
      remainingDistance: formatMetricDistance(realtime.remainingMeters),
      estimatedTime: formatEta(realtime.etaSeconds),
    }));
  }, [
    liveNavActive,
    realtime.currentStep,
    realtime.nextStep,
    realtime.userLocation,
    realtime.remainingMeters,
    realtime.etaSeconds,
  ]);

  const handleBack = useCallback(() => {
    if (liveNavActive && !arrived) {
      setLiveNavActive(false);
      userPannedRef.current = false;
      setUserPannedState(false);
      cameraFollowRef.current = false;
      setCameraFollow(false);
      setPreviewSheetMode('compact');
      fitDoneRef.current = false;
      if (previewOrigin && previewQuotes) {
        const chosen = quoteForMode(previewQuotes, previewTravelMode);
        const { coords, fallback } = applyQuoteToRoute(chosen, previewOrigin, destination);
        setRouteCoords(coords);
        setIsFallbackRoute(fallback);
      }
      setTimeout(() => fitMapToRoute(false), 80);
      return;
    }
    if (navigation.canGoBack()) navigation.goBack();
  }, [
    arrived,
    destination,
    fitMapToRoute,
    liveNavActive,
    navigation,
    previewOrigin,
    previewQuotes,
    previewTravelMode,
  ]);

  const handleRecenter = useCallback(() => {
    userPannedRef.current = false;
    setUserPannedState(false);
    if (liveNavActive) {
      const poly =
        realtime.routePolyline.length > 1 ? realtime.routePolyline : routeCoords;
      const snapped =
        poly.length > 1 ? snapToPolyline(realtime.userLocation, poly) : realtime.userLocation;
      const heading = resolveNavHeading(
        snapped,
        realtime.heading,
        poly,
        realtime.currentStep?.endLatLng ?? null,
      );
      beginLiveCameraFollow(snapped, heading);
      return;
    }
    cameraFollowRef.current = false;
    setCameraFollow(false);
    fitMapToRoute(false);
  }, [
    beginLiveCameraFollow,
    fitMapToRoute,
    liveNavActive,
    realtime.currentStep?.endLatLng,
    realtime.heading,
    realtime.routePolyline,
    realtime.userLocation,
    routeCoords,
  ]);

  const handleMapPress = useCallback(() => {
    Keyboard.dismiss();
    setPreviewSheetMode('compact');
  }, []);

  const handlePreviewModePress = useCallback((mode: RouteTravelMode) => {
    setPreviewTravelMode(mode);
  }, []);

  const handleOpenSearch = useCallback(() => {
    setPreviewSheetMode('search');
  }, []);
  const handlePanDrag = useCallback(() => {
    if (liveNavActive) {
      if (!userPannedRef.current) {
        userPannedRef.current = true;
        setUserPannedState(true);
        cameraFollowRef.current = false;
        setCameraFollow(false);
      }
      return;
    }
    if (!userPannedRef.current) {
      userPannedRef.current = true;
      setUserPannedState(true);
      cameraFollowRef.current = false;
      setCameraFollow(false);
    }
    setPreviewSheetMode('compact');
  }, [liveNavActive]);

  const handleStartLiveNav = useCallback(async () => {
    if (!previewOrigin) {
      Alert.alert('Choose a start point', 'Search for your starting area above.');
      return;
    }

    setStartingLive(true);
    try {
      const gps = await requestLiveOriginForNavigation();
      if (!gps) {
        Alert.alert(
          'Location required',
          'Allow location access to start turn-by-turn navigation to this store.',
        );
        return;
      }

      const quote = await fetchRouteQuote(gps, destination, apiMode(previewTravelMode));
      if (!quote) {
        Alert.alert('Route unavailable', 'Could not load a route. Try again.');
        return;
      }

      const { coords, fallback } = applyQuoteToRoute(quote, gps, destination);
      setArrived(false);
      setLiveOrigin(gps);
      setLiveSteps(quote.steps ?? []);
      setLiveRoutePoints(quote.points);
      setLiveDurationSeconds(quote.durationSeconds ?? 0);
      setLiveDistanceMeters(quote.distanceMeters ?? 0);
      setRouteCoords(coords);
      setIsFallbackRoute(fallback);
      userPannedRef.current = false;
      setUserPannedState(false);
      fitDoneRef.current = false;
      setLiveNavActive(true);
      setTimeout(() => {
        if (!mapReadyRef.current) return;
        const heading = resolveNavHeading(gps, null, coords, quote.steps?.[0]?.endLatLng ?? null);
        beginLiveCameraFollow(gps, heading);
      }, 200);
    } finally {
      setStartingLive(false);
    }
  }, [beginLiveCameraFollow, destination, previewOrigin, previewTravelMode]);

  const activePolyline =
    liveNavActive && realtime.routePolyline.length > 1 ? realtime.routePolyline : routeCoords;

  const snappedUserLocation = useMemo(() => {
    if (!liveNavActive) return previewOrigin;
    if (activePolyline.length > 1) {
      return snapToPolyline(realtime.userLocation, activePolyline);
    }
    return realtime.userLocation;
  }, [liveNavActive, previewOrigin, activePolyline, realtime.userLocation]);

  const routeSplit = useMemo(() => {
    if (!liveNavActive || activePolyline.length < 2 || !snappedUserLocation) {
      return { behind: [] as LatLng[], ahead: activePolyline };
    }
    return splitPolylineAtUser(activePolyline, snappedUserLocation);
  }, [liveNavActive, activePolyline, snappedUserLocation]);

  const userMarkerCoord = liveNavActive ? snappedUserLocation : previewOrigin;

  const polylineStyle = POLYLINE_STYLES[apiMode(previewTravelMode)];
  const canUseNativeMap = Platform.OS === 'ios' || Platform.OS === 'android';

  const showSecondary = Boolean(
    liveNavActive &&
      realtime.nextStep &&
      session.secondaryAction !== 'Follow the route',
  );

  const liveMapPadding = useMemo(
    () => ({
      top: u(196),
      right: u(28),
      bottom: u(112) + insets.bottom,
      left: u(28),
    }),
    [u, insets.bottom],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: '#e8e8e8' },
        map: { ...StyleSheet.absoluteFillObject },
        loadingOverlay: {
          ...StyleSheet.absoluteFillObject,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.35)',
          zIndex: 2,
        },
        arrivalBackdrop: {
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'flex-end',
          zIndex: 10,
        },
        arrivalSheet: {
          backgroundColor: '#ffffff',
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          padding: 24,
          paddingBottom: Platform.OS === 'ios' ? 40 : 24,
          alignItems: 'center',
        },
        arrivalHeader: {
          width: '100%',
          backgroundColor: '#FE5200',
          borderRadius: 24,
          paddingTop: 32,
          paddingBottom: 24,
          alignItems: 'center',
          marginBottom: 24,
        },
        arrivalBadge: {
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: 'rgba(255,255,255,0.25)',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: -64,
          marginBottom: 8,
          borderWidth: 4,
          borderColor: '#ffffff',
        },
        arrivalTitle: { fontSize: 24, fontWeight: '900', color: '#ffffff' },
        arrivalDestination: {
          fontSize: 14,
          color: '#ffffff',
          opacity: 0.92,
          marginTop: 4,
          fontWeight: '600',
        },
        arrivalStatsRow: {
          width: '100%',
          flexDirection: 'row',
          justifyContent: 'space-around',
          backgroundColor: '#F8FAFC',
          paddingVertical: 18,
          paddingHorizontal: 12,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          marginBottom: 24,
        },
        arrivalStat: { alignItems: 'center', flex: 1 },
        arrivalStatValue: { fontSize: 22, fontWeight: '900', color: '#0F172A', marginTop: 8 },
        arrivalStatLabel: {
          fontSize: 12,
          fontWeight: '600',
          color: '#64748B',
          marginTop: 4,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        },
        arrivalDoneBtn: {
          width: '100%',
          height: 56,
          borderRadius: 18,
          backgroundColor: '#FE5200',
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 4,
          shadowColor: '#FE5200',
          shadowOpacity: 0.35,
          shadowRadius: 8,
        },
        arrivalDoneText: {
          color: '#ffffff',
          fontWeight: '900',
          fontSize: 17,
          letterSpacing: 0.4,
        },
      }),
    [],
  );

  const a11yMapLabel = liveNavActive
    ? `Navigation map. ${session.primaryInstruction ?? session.primaryTitle}. ${session.estimatedTime} remaining.`
    : `Route preview to ${params.destinationName ?? 'store'}.`;

  const mapLayer = canUseNativeMap ? (
    <MapView
      ref={mapRef}
      style={styles.map}
      provider={PROVIDER_GOOGLE}
      initialRegion={mapRegion}
      showsUserLocation={false}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      rotateEnabled={liveNavActive}
      pitchEnabled={liveNavActive}
      mapPadding={liveNavActive ? liveMapPadding : undefined}
      onMapReady={() => {
        mapReadyRef.current = true;
        if (!fitDoneRef.current && !liveNavActive) fitMapToRoute(false);
      }}
      onPanDrag={handlePanDrag}
      onRegionChange={(r) => setMapZoomDelta(r.latitudeDelta)}
      onRegionChangeComplete={(r) => setMapZoomDelta(r.latitudeDelta)}
      onPress={!liveNavActive ? handleMapPress : undefined}
      onLongPress={
        !liveNavActive
          ? (e) => handleOriginAtCoord(e.nativeEvent.coordinate)
          : undefined
      }
      accessibilityLabel={a11yMapLabel}
    >
      {liveNavActive && routeSplit.behind.length > 1 ? (
        <Polyline
          coordinates={routeSplit.behind}
          strokeColor="rgba(254,82,0,0.35)"
          strokeWidth={polylineStyle.width}
          lineDashPattern={polylineStyle.dash}
          lineCap="round"
          lineJoin="round"
        />
      ) : null}

      {(liveNavActive ? routeSplit.ahead : activePolyline).length > 1 ? (
        <Polyline
          coordinates={liveNavActive ? routeSplit.ahead : activePolyline}
          strokeColor={polylineStyle.color}
          strokeWidth={polylineStyle.width}
          lineDashPattern={polylineStyle.dash}
          lineCap="round"
          lineJoin="round"
        />
      ) : null}

      {userMarkerCoord ? (
        <>
          <UserLocationPulseMapCircles
            center={userMarkerCoord}
            latitudeDelta={mapZoomDelta}
            zIndex={10}
          />
          {!liveNavActive ? (
            <Marker
              coordinate={userMarkerCoord}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
              zIndex={11}
              draggable
              onDragEnd={(e) => handleOriginAtCoord(e.nativeEvent.coordinate)}
            >
              <View style={{ width: u(48), height: u(48) }} collapsable={false} />
            </Marker>
          ) : null}
        </>
      ) : null}

      <Marker
        coordinate={destination}
        anchor={{ x: 0.5, y: 1 }}
        tracksViewChanges={destMarkerTracks}
        zIndex={5}
      >
        <NavigationDestinationStoreMarker u={u} />
      </Marker>
    </MapView>
  ) : (
    <ImageBackground
      source={ROUTE_NAVIGATION_ASSETS.mapFallback}
      style={styles.map}
      resizeMode="cover"
      accessibilityLabel={a11yMapLabel}
    />
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {mapLayer}

      {(loadingPreview && !liveNavActive) || startingLive ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#fe5200" />
        </View>
      ) : null}

      {!liveNavActive ? (
        <NavigationCompactHeader
          u={u}
          screenWidth={screenWidth}
          topInset={insets.top}
          destinationLabel={params.destinationName}
          instruction="Route preview"
          distanceToManeuver={previewDistance}
          tripEta={previewTime}
          onBack={handleBack}
          onSearchPress={handleOpenSearch}
          previewMode
        />
      ) : liveNavActive && !arrived ? (
        <>
          <NavigationPrimaryInstructionCard
            u={u}
            sx={sx}
            screenWidth={screenWidth}
            topInset={insets.top}
            session={session}
            primaryDistanceOverride={session.primaryInstructionDistance}
            onBack={handleBack}
          />
          {showSecondary ? (
            <NavigationSecondaryInstructionCard
              u={u}
              screenWidth={screenWidth}
              topInset={insets.top}
              session={session}
            />
          ) : null}
        </>
      ) : null}

      {isFallbackRoute ? (
        <NavigationFallbackBanner u={u} screenWidth={screenWidth} bottomInset={insets.bottom} />
      ) : null}

      {liveNavActive && !arrived ? (
        <>
          {userPannedState ? (
            <NavigationRecenterButton
              u={u}
              bottomInset={insets.bottom}
              onPress={handleRecenter}
            />
          ) : null}

          <NavigationBottomSheet
            u={u}
            bottomInset={insets.bottom}
            session={session}
            onExit={handleBack}
          />
        </>
      ) : !liveNavActive ? (
        <>
          <NavigationPreviewCompactBar
            u={u}
            screenWidth={screenWidth}
            bottomInset={insets.bottom}
            travelMode={previewTravelMode}
            vehicleDuration={vehicleDuration}
            walkingDuration={walkingDuration}
            startingLive={startingLive}
            canStart={Boolean(previewOrigin)}
            onModePress={handlePreviewModePress}
            onStart={handleStartLiveNav}
          />
          {previewSheetMode === 'search' ? (
            <NavigationPreviewSearchPanel
              u={u}
              screenWidth={screenWidth}
              topInset={insets.top}
              originLabel={previewOriginLabel}
              originQuery={originQuery}
              onOriginQueryChange={setOriginQuery}
              originResults={originResults}
              onSelectOrigin={handleSelectOrigin}
              onClose={() => setPreviewSheetMode('compact')}
            />
          ) : null}
        </>
      ) : null}

      {arrived ? (
        <View style={[StyleSheet.absoluteFillObject, styles.arrivalBackdrop]}>
          <View style={styles.arrivalSheet}>
            <View style={styles.arrivalHeader}>
              <View style={styles.arrivalBadge}>
                <Text style={{ color: '#ffffff', fontSize: 40, fontWeight: '900' }}>✓</Text>
              </View>
              <Text style={styles.arrivalTitle}>You have arrived</Text>
              {session.destinationName ? (
                <Text style={styles.arrivalDestination} numberOfLines={2}>
                  {session.destinationName}
                </Text>
              ) : null}
            </View>

            <View style={styles.arrivalStatsRow}>
              <View style={styles.arrivalStat}>
                <Text style={styles.arrivalStatValue}>{session.remainingDistance}</Text>
                <Text style={styles.arrivalStatLabel}>Distance</Text>
              </View>
              <View style={styles.arrivalStat}>
                <Text style={styles.arrivalStatValue}>{session.estimatedTime}</Text>
                <Text style={styles.arrivalStatLabel}>Time</Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                setArrived(false);
                handleBack();
              }}
              style={styles.arrivalDoneBtn}
              accessibilityRole="button"
              accessibilityLabel="Done"
            >
              <Text style={styles.arrivalDoneText}>Done</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
