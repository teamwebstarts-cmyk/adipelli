/**
 * PermissionsIntroScreen
 * ──────────────────────
 * Industry-standard pre-home permissions screen, shown once after the user
 * logs in (and again on demand if they skip). Walks the user through
 * Location, Camera, and Photo Library one-by-one, each card driving the
 * native system dialog. No custom pre-prompts — the OS dialog IS the
 * explanation, just like the standard Zomato / Swiggy onboarding.
 *
 * Behaviour:
 *   - If the user has already completed this screen (per AsyncStorage),
 *     the screen auto-skips to home on mount.
 *   - Each card has a single "Allow" CTA that triggers the system
 *     permission prompt. The card flips to ✓ or ✕ based on the result.
 *   - A "Continue to Fyngo" button at the bottom is enabled once all
 *     three permissions have been resolved (granted OR denied). Tap it
 *     to mark the screen as done and navigate to home.
 *   - "Skip" closes the screen without granting anything; it can be
 *     triggered again from Settings (TODO: not wired here).
 *
 * Why not just call request*PermissionsAsync() in one batch?
 *   Because iOS shows one dialog per permission. The user wants a
 *   deliberate, single-purpose flow. Showing three OS dialogs in
 *   quick succession is bad UX. We show three cards, each card waits
 *   for the user to tap "Allow", then we show the system dialog.
 *
 * The on-demand fallbacks (per-screen permission requests) live in the
 * individual screens that need them — see SelectLocation and ScanMain.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Camera,
  Check,
  ChevronRight,
  Image as ImageIcon,
  MapPin,
  X,
} from "lucide-react-native";

import { FIGMA_FONT } from "@/theme/fonts";
import { useFigmaScale } from "@/hooks/useFigmaScale";

const DONE_KEY = "@fyngo/permissions/introDone";

type Status = "pending" | "in_flight" | "granted" | "denied" | "blocked";

type Perm = {
  key: "location" | "camera" | "media";
  icon: "pin" | "camera" | "image";
  title: string;
  reason: string;
  need: string;
};

const PERMS: Perm[] = [
  {
    key: "location",
    icon: "pin",
    title: "Location",
    reason: "Show nearby stores and accurate delivery times",
    need: "Required for the best local deals",
  },
  {
    key: "camera",
    icon: "camera",
    title: "Camera",
    reason: "Scan barcodes and receipts in one tap",
    need: "Used when you open the scanner",
  },
  {
    key: "media",
    icon: "image",
    title: "Photos",
    reason: "Pick a receipt from your gallery when scanning",
    need: "Used only when you choose a photo",
  },
];

function IconFor({
  name,
  color,
  size,
}: {
  name: "pin" | "camera" | "image";
  color: string;
  size: number;
}) {
  if (name === "pin") return <MapPin size={size} color={color} strokeWidth={2.2} />;
  if (name === "camera")
    return <Camera size={size} color={color} strokeWidth={2.2} />;
  return <ImageIcon size={size} color={color} strokeWidth={2.2} />;
}

async function requestOne(key: Perm["key"]): Promise<{
  status: Status;
  canAskAgain: boolean;
}> {
  if (key === "location") {
    const cur = await Location.getForegroundPermissionsAsync();
    if (cur.status === "granted") return { status: "granted", canAskAgain: cur.canAskAgain };
    const res = await Location.requestForegroundPermissionsAsync();
    if (res.status === "granted") return { status: "granted", canAskAgain: res.canAskAgain };
    if (!res.canAskAgain) return { status: "blocked", canAskAgain: false };
    return { status: "denied", canAskAgain: res.canAskAgain };
  }

  if (key === "camera") {
    const cur = await ImagePicker.getCameraPermissionsAsync();
    if (cur.status === "granted") return { status: "granted", canAskAgain: cur.canAskAgain };
    const res = await ImagePicker.requestCameraPermissionsAsync();
    if (res.status === "granted") return { status: "granted", canAskAgain: res.canAskAgain };
    if (!res.canAskAgain) return { status: "blocked", canAskAgain: false };
    return { status: "denied", canAskAgain: res.canAskAgain };
  }

  // media library
  const cur = await ImagePicker.getMediaLibraryPermissionsAsync();
  if (cur.status === "granted") return { status: "granted", canAskAgain: cur.canAskAgain };
  const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (res.status === "granted") return { status: "granted", canAskAgain: res.canAskAgain };
  if (!res.canAskAgain) return { status: "blocked", canAskAgain: false };
  return { status: "denied", canAskAgain: res.canAskAgain };
}

export function PermissionsIntroScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { sx, u } = useFigmaScale();

  const [statuses, setStatuses] = useState<Record<Perm["key"], Status>>({
    location: "pending",
    camera: "pending",
    media: "pending",
  });
  const [busy, setBusy] = useState(false);
  const [autoSkipped, setAutoSkipped] = useState(false);

  /* Check if we've already shown this screen on a previous login. */
  const checkDone = useCallback(async () => {
    try {
      const v = await AsyncStorage.getItem(DONE_KEY);
      if (v === "1") {
        setAutoSkipped(true);
        // Pre-warm the current permission states so the home screen
        // hydration logic stays accurate.
        try {
          const loc = await Location.getForegroundPermissionsAsync();
          const cam = await ImagePicker.getCameraPermissionsAsync();
          const med = await ImagePicker.getMediaLibraryPermissionsAsync();
          setStatuses({
            location: loc.status === "granted" ? "granted" : "pending",
            camera: cam.status === "granted" ? "granted" : "pending",
            media: med.status === "granted" ? "granted" : "pending",
          });
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void checkDone();
  }, [checkDone]);

  /* If already done on a previous login, skip the screen after a beat. */
  useEffect(() => {
    if (!autoSkipped) return;
    const t = setTimeout(() => finish(true), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSkipped]);

  const allResolved = useMemo(
    () => PERMS.every((p) => statuses[p.key] !== "pending"),
    [statuses],
  );

  const handleRequest = useCallback(async (key: Perm["key"]) => {
    setBusy(true);
    setStatuses((s) => ({ ...s, [key]: "in_flight" }));
    try {
      const { status, canAskAgain } = await requestOne(key);
      setStatuses((s) => ({ ...s, [key]: status }));
      // For "blocked" we let the user open settings manually
      if (status === "blocked") {
        // small delay so the user can see the ✕ state, then they
        // can tap the "Open Settings" link that appears
      }
      return { status, canAskAgain };
    } finally {
      setBusy(false);
    }
  }, []);

  const finish = useCallback(
    async (markDone = true) => {
      if (markDone) {
        try {
          await AsyncStorage.setItem(DONE_KEY, "1");
        } catch {
          /* ignore */
        }
      }
      // Always go to AppTabs; the home screen will pick the right
      // sub-route from there.
      navigation.reset({
        index: 0,
        routes: [{ name: "AppTabs", params: { screen: "home" } }],
      });
    },
    [navigation],
  );

  const openSettings = useCallback(() => {
    if (Platform.OS === "ios") {
      Linking.openURL("app-settings:").catch(() => {});
    } else {
      Linking.openSettings().catch(() => {});
    }
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFBF7" />

      {/* Soft top gradient */}
      <View
        style={[
          StyleSheet.absoluteFillObject,
          { backgroundColor: "#FFFBF7" },
        ]}
        pointerEvents="none"
      />

      <SafeAreaView
        style={styles.safe}
        edges={["top", "bottom"]}
      >
        {/* Header */}
        <View style={[styles.header, { paddingHorizontal: u(20) }]}>
          <View style={styles.brandRow}>
            <View
              style={[
                styles.brandDot,
                { width: u(10), height: u(10), borderRadius: u(5) },
              ]}
            />
            <Text style={[styles.brandText, { fontSize: u(12) }]}>
              FYNGO
            </Text>
          </View>
          <Pressable
            onPress={() => finish(false)}
            accessibilityRole="button"
            accessibilityLabel="Skip"
            hitSlop={10}
            style={({ pressed }) => [
              styles.skipBtn,
              pressed && { opacity: 0.5 },
            ]}
          >
            <Text style={[styles.skipText, { fontSize: u(13) }]}>Skip</Text>
          </Pressable>
        </View>

        {/* Title block */}
        <View style={[styles.titleBlock, { paddingHorizontal: u(20), marginTop: u(8) }]}>
          <Text style={[styles.title, { fontSize: u(26), lineHeight: u(32) }]}>
            Let Fyngo access your device
          </Text>
          <Text
            style={[
              styles.subtitle,
              { fontSize: u(13), lineHeight: u(19), marginTop: u(8) },
            ]}
          >
            We need a few permissions to give you the best experience. You can
            change any of these later in Settings.
          </Text>
        </View>

        {/* Permission cards */}
        <View
          style={[
            styles.cardsWrap,
            { paddingHorizontal: u(20), marginTop: u(24), gap: u(12) },
          ]}
        >
          {PERMS.map((p) => (
            <PermissionCard
              key={p.key}
              perm={p}
              status={statuses[p.key]}
              disabled={busy}
              onRequest={() => handleRequest(p.key)}
              onOpenSettings={openSettings}
              u={u}
            />
          ))}
        </View>

        {/* Footer CTA */}
        <View
          style={[
            styles.footer,
            {
              paddingHorizontal: u(20),
              paddingBottom: insets.bottom + u(16),
              paddingTop: u(12),
            },
          ]}
        >
          <Pressable
            onPress={() => finish(true)}
            disabled={!allResolved}
            accessibilityRole="button"
            accessibilityLabel="Continue to Fyngo"
            style={({ pressed }) => [
              styles.cta,
              {
                paddingVertical: u(15),
                borderRadius: u(14),
                backgroundColor: allResolved ? "#FE5200" : "#FED7AA",
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.ctaText,
                { fontSize: u(15), color: allResolved ? "#FFFFFF" : "#9A3412" },
              ]}
            >
              {allResolved ? "Continue to Fyngo" : "Waiting for your choice…"}
            </Text>
            {allResolved ? (
              <ChevronRight size={18} color="#FFFFFF" strokeWidth={2.6} />
            ) : null}
          </Pressable>

          <Text
            style={[
              styles.fineprint,
              { fontSize: u(11), lineHeight: u(15), marginTop: u(10) },
            ]}
          >
            Your privacy matters. We never sell your data and only use these
            permissions to power the features you actually use.
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

/* ── single permission card ──────────────────────────────────────── */

function PermissionCard({
  perm,
  status,
  disabled,
  onRequest,
  onOpenSettings,
  u,
}: {
  perm: Perm;
  status: Status;
  disabled: boolean;
  onRequest: () => void;
  onOpenSettings: () => void;
  u: (n: number) => number;
}) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (status !== "in_flight") {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [status, pulse]);

  const accent =
    status === "granted"
      ? "#16A34A"
      : status === "denied" || status === "blocked"
        ? "#DC2626"
        : "#FE5200";

  const iconBg =
    status === "granted"
      ? "rgba(22, 163, 74, 0.10)"
      : status === "denied" || status === "blocked"
        ? "rgba(220, 38, 38, 0.10)"
        : "rgba(254, 82, 0, 0.10)";

  const iconBorder =
    status === "granted"
      ? "rgba(22, 163, 74, 0.30)"
      : status === "denied" || status === "blocked"
        ? "rgba(220, 38, 38, 0.30)"
        : "rgba(254, 82, 0, 0.30)";

  const cardBg =
    status === "granted"
      ? "#F0FDF4"
      : status === "denied" || status === "blocked"
        ? "#FEF2F2"
        : "#FFFFFF";

  const cardBorder =
    status === "granted"
      ? "rgba(22, 163, 74, 0.30)"
      : status === "denied" || status === "blocked"
        ? "rgba(220, 38, 38, 0.30)"
        : "#FFE6D5";

  const pulseScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: cardBg,
          borderColor: cardBorder,
          borderRadius: u(16),
          padding: u(14),
        },
      ]}
    >
      <View style={styles.cardRow}>
        <Animated.View
          style={[
            styles.cardIconWrap,
            {
              width: u(44),
              height: u(44),
              borderRadius: u(12),
              backgroundColor: iconBg,
              borderColor: iconBorder,
              transform: status === "in_flight" ? [{ scale: pulseScale }] : undefined,
            },
          ]}
        >
          {status === "in_flight" ? (
            <ActivityIndicator size="small" color={accent} />
          ) : status === "granted" ? (
            <Check size={20} color={accent} strokeWidth={2.6} />
          ) : status === "denied" || status === "blocked" ? (
            <X size={20} color={accent} strokeWidth={2.6} />
          ) : (
            <IconFor name={perm.icon} color={accent} size={20} />
          )}
        </Animated.View>

        <View style={[styles.cardText, { marginLeft: u(12) }]}>
          <Text style={[styles.cardTitle, { fontSize: u(15) }]}>
            {perm.title}
          </Text>
          <Text
            style={[
              styles.cardReason,
              { fontSize: u(12), lineHeight: u(17), marginTop: u(2) },
            ]}
          >
            {perm.reason}
          </Text>
        </View>

        {status === "pending" ? (
          <Pressable
            disabled={disabled}
            onPress={onRequest}
            accessibilityRole="button"
            accessibilityLabel={`Allow ${perm.title}`}
            style={({ pressed }) => [
              styles.allowBtn,
              {
                paddingHorizontal: u(12),
                paddingVertical: u(7),
                borderRadius: u(10),
                marginLeft: u(8),
              },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.allowBtnText, { fontSize: u(12) }]}>Allow</Text>
          </Pressable>
        ) : status === "blocked" ? (
          <Pressable
            onPress={onOpenSettings}
            accessibilityRole="button"
            accessibilityLabel={`Open Settings for ${perm.title}`}
            style={({ pressed }) => [
              styles.settingsBtn,
              {
                paddingHorizontal: u(10),
                paddingVertical: u(7),
                borderRadius: u(10),
                marginLeft: u(8),
                borderColor: "#FECACA",
              },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.settingsBtnText, { fontSize: u(11) }]}>
              Open Settings
            </Text>
          </Pressable>
        ) : (
          <View style={[styles.statusBadge, { marginLeft: u(8) }]}>
            <Text
              style={[
                styles.statusText,
                { color: accent, fontSize: u(11) },
              ]}
            >
              {status === "granted"
                ? "Allowed"
                : status === "in_flight"
                  ? "Asking…"
                  : "Not now"}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFFBF7" },
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  brandDot: {
    backgroundColor: "#FE5200",
    marginRight: 8,
  },
  brandText: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: 1.4,
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  skipText: {
    fontFamily: FIGMA_FONT.medium,
    fontWeight: "600",
    color: "#94A3B8",
  },
  titleBlock: {},
  title: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FIGMA_FONT.regular,
    fontWeight: "500",
    color: "#64748B",
  },
  cardsWrap: {},
  card: {
    borderWidth: 1,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardIconWrap: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "700",
    color: "#0F172A",
  },
  cardReason: {
    fontFamily: FIGMA_FONT.regular,
    fontWeight: "500",
    color: "#475569",
  },
  allowBtn: {
    backgroundColor: "#FE5200",
  },
  allowBtnText: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  settingsBtn: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
  },
  settingsBtnText: {
    fontFamily: FIGMA_FONT.medium,
    fontWeight: "600",
    color: "#B91C1C",
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  statusText: {
    fontFamily: FIGMA_FONT.medium,
    fontWeight: "600",
  },
  footer: {},
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ctaText: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "700",
  },
  fineprint: {
    fontFamily: FIGMA_FONT.regular,
    fontWeight: "400",
    color: "#94A3B8",
    textAlign: "center",
  },
});

export default PermissionsIntroScreen;
