/**
 * useLocationPermission
 * ─────────────────────
 * Owns the state machine for the GPS permission funnel.
 *
 *   ┌────────────────────────────────────────────────────────────────┐
 *   │  Start: check if returning user (has recents)                 │
 *   │     │                                                          │
 *   │     ├── has recents OR live location ─► done (no prompt)      │
 *   │     │                                                          │
 *   │     └── otherwise ─► show soft ask sheet                      │
 *   │                          │                                     │
 *   │                          ▼                                     │
 *   │                       user taps "Use my location"             │
 *   │                          │                                     │
 *   │                          ▼                                     │
 *   │              requestForegroundPermissionsAsync()               │
 *   │                          │                                     │
 *   │              ┌───────────┼───────────┐                         │
 *   │              ▼           ▼           ▼                         │
 *   │           granted      denied    can't ask again              │
 *   │              │           │           │                         │
 *   │              ▼           ▼           ▼                         │
 *   │         hydrate    bump denial    show "Open Settings"         │
 *   │         from GPS   counter,      sheet, never re-prompt       │
 *   │                     re-prompt                                │
 *   │                     once                                     │
 *   └────────────────────────────────────────────────────────────────┘
 *
 * The hook persists:
 *   - denialCount: how many times the user has denied
 *   - permanentlyDenied: true once system says "can't ask again"
 *   - lastPromptAt: ISO timestamp of the last funnel show
 *
 * This is what lets us be a good citizen — never nag, never loop.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";

import { locationService } from "@/services";
import { hydrateUserLocation } from "@/services/locationHydration";
import type { Address } from "@/services/location";

const STORAGE_KEYS = {
  denialCount: "@fyngo/loc/denialCount",
  permanentlyDenied: "@fyngo/loc/permanentlyDenied",
  lastPromptAt: "@fyngo/loc/lastPromptAt",
} as const;

/* Min interval between funnel shows (ms). 24h feels right for a denied user. */
const PROMPT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export type FunnelVariant = "soft" | "rational" | "blocked";

export type UseLocationPermissionResult = {
  /** True when the home screen should show the funnel. */
  visible: boolean;
  /** Which copy variant to show. */
  variant: FunnelVariant;
  /** True while the system dialog is in flight (disable the CTA). */
  busy: boolean;
  /** True if the system permission is granted. */
  granted: boolean;
  /** True if the user has at least one recent location saved. */
  hasRecents: boolean;
  /** Show the funnel. Called by the home screen after a short delay. */
  show: () => void;
  /** Hide the funnel without doing anything. */
  hide: () => void;
  /** Tap on the CTA — opens the OS permission dialog. */
  request: () => Promise<Location.LocationPermissionResponse>;
  /** Deep-link the user to OS settings for Fyngo. */
  openSettings: () => Promise<void>;
  /** Reset the denial counter (e.g., for a "Try again" link in Settings). */
  reset: () => Promise<void>;
  /** Refresh the "hasRecents" snapshot from storage. */
  refresh: () => Promise<void>;
};

async function readNumber(key: string): Promise<number> {
  try {
    const v = await AsyncStorage.getItem(key);
    return v ? Number(v) || 0 : 0;
  } catch {
    return 0;
  }
}

async function readBool(key: string): Promise<boolean> {
  try {
    const v = await AsyncStorage.getItem(key);
    return v === "1";
  } catch {
    return false;
  }
}

async function readString(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function writeString(key: string, value: string) {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function useLocationPermission(): UseLocationPermissionResult {
  const [visible, setVisible] = useState(false);
  const [variant, setVariant] = useState<FunnelVariant>("soft");
  const [busy, setBusy] = useState(false);
  const [granted, setGranted] = useState(false);
  const [hasRecents, setHasRecents] = useState(false);
  const [snapshot, setSnapshot] = useState<{
    denialCount: number;
    permanentlyDenied: boolean;
    lastPromptAt: string | null;
  }>({ denialCount: 0, permanentlyDenied: false, lastPromptAt: null });
  const mounted = useRef(true);

  /* Hydrate persistent state on mount. */
  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => {
      mounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = useCallback(async () => {
    const [denialCount, permanentlyDenied, lastPromptAt, current, recents] =
      await Promise.all([
        readNumber(STORAGE_KEYS.denialCount),
        readBool(STORAGE_KEYS.permanentlyDenied),
        readString(STORAGE_KEYS.lastPromptAt),
        locationService.getCurrentLocation(),
        locationService.getRecentLocations().catch(() => [] as Address[]),
      ]);
    if (!mounted.current) return;
    setSnapshot({ denialCount, permanentlyDenied, lastPromptAt });
    setHasRecents(Boolean(current) || (recents?.length ?? 0) > 0);
  }, []);

  /* Watch the service for the location being set / cleared. */
  useEffect(() => {
    const unsub = locationService.subscribe((addr) => {
      if (!mounted.current) return;
      setHasRecents(Boolean(addr));
    });
    return unsub;
  }, []);

  /* Show the funnel with the right copy variant for the user's history. */
  const show = useCallback(() => {
    if (snapshot.permanentlyDenied) {
      setVariant("blocked");
    } else if (snapshot.denialCount >= 1) {
      setVariant("rational");
    } else {
      setVariant("soft");
    }
    setVisible(true);
    void writeString(STORAGE_KEYS.lastPromptAt, new Date().toISOString());
  }, [snapshot.denialCount, snapshot.permanentlyDenied]);

  const hide = useCallback(() => setVisible(false), []);

  /** The funnel-CTA handler. Triggers the system permission dialog. */
  const request = useCallback(async () => {
    setBusy(true);
    try {
      const res = await Location.requestForegroundPermissionsAsync();
      if (!mounted.current) {
        return res;
      }
      setGranted(res.status === "granted");

      if (res.status === "granted") {
        // success — clear denial state and hydrate silently
        await Promise.all([
          AsyncStorage.removeItem(STORAGE_KEYS.denialCount),
          AsyncStorage.removeItem(STORAGE_KEYS.permanentlyDenied),
        ]);
        setSnapshot((s) => ({ ...s, denialCount: 0, permanentlyDenied: false }));
        setVisible(false);
        await hydrateUserLocation({ requestPermission: false });
        setHasRecents(Boolean(locationService.getCurrentLocation()));
      } else if (res.canAskAgain === false) {
        // user has permanently denied via the OS
        await Promise.all([
          writeString(STORAGE_KEYS.permanentlyDenied, "1"),
          writeString(STORAGE_KEYS.denialCount, String(snapshot.denialCount + 1)),
        ]);
        setSnapshot((s) => ({
          ...s,
          permanentlyDenied: true,
          denialCount: s.denialCount + 1,
        }));
        setVariant("blocked");
      } else {
        // soft deny — bump counter, show rational copy next time
        const next = snapshot.denialCount + 1;
        await writeString(STORAGE_KEYS.denialCount, String(next));
        setSnapshot((s) => ({ ...s, denialCount: next }));
        if (next >= 1) setVariant("rational");
      }
      return res;
    } finally {
      if (mounted.current) setBusy(false);
    }
  }, [snapshot.denialCount]);

  const openSettings = useCallback(async () => {
    try {
      const { Linking } = await import("react-native");
      const { Platform } = await import("react-native");
      if (Platform.OS === "ios") {
        await Linking.openURL("app-settings:");
      } else {
        await Linking.openSettings();
      }
    } catch {
      /* swallow */
    }
  }, []);

  const reset = useCallback(async () => {
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_KEYS.denialCount),
      AsyncStorage.removeItem(STORAGE_KEYS.permanentlyDenied),
      AsyncStorage.removeItem(STORAGE_KEYS.lastPromptAt),
    ]);
    setSnapshot({ denialCount: 0, permanentlyDenied: false, lastPromptAt: null });
    setVariant("soft");
  }, []);

  return {
    visible,
    variant,
    busy,
    granted,
    hasRecents,
    show,
    hide,
    request,
    openSettings,
    reset,
    refresh,
  };
}

/** Returns true if the funnel should be shown for a first-time / cold-start user. */
export function shouldShowPermissionFunnel(
  hasRecents: boolean,
  permanentlyDenied: boolean,
  lastPromptAt: string | null,
): boolean {
  if (hasRecents) return false;
  if (permanentlyDenied) return false;
  if (!lastPromptAt) return true;
  const elapsed = Date.now() - new Date(lastPromptAt).getTime();
  return elapsed > PROMPT_COOLDOWN_MS;
}
