/**
 * LocationPermissionSheet
 * ───────────────────────
 * Industry-standard GPS permission funnel, mirroring the Swiggy/Zomato flow:
 *
 *   1. Soft ask  → custom bottom sheet with fox mascot + bullet points
 *   2. System dialog → we hand off to the OS via expo-location
 *   3. Post-permission → either success (silent hydration) or a denial path
 *
 * The sheet itself only owns the "soft ask" UI. The caller wires up the
 * system dialog, denial tracking, and AsyncStorage persistence. This keeps
 * the component pure and testable.
 *
 * Variants:
 *   - "soft"     → first impression, friendly, big fox, 3 bullets
 *   - "rational" → shown after the user dismissed once, more direct
 *   - "blocked"  → system permission is "denied + can't ask again",
 *                  shows an "Open Settings" deep-link
 */

import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MapPin, Navigation, ShieldCheck, Sparkles, X } from "lucide-react-native";

import { PrimaryCta } from "@/screens/Auth/authFigmaUi";
import { FIGMA_FONT } from "@/theme/fonts";
import { useFigmaScale } from "@/hooks/useFigmaScale";

export type LocationPermissionVariant = "soft" | "rational" | "blocked";

export type LocationPermissionSheetProps = {
  visible: boolean;
  /** Switches copy + tone. The caller decides based on denial history. */
  variant: LocationPermissionVariant;
  /** Optional store / brand name to make the copy feel personal. */
  storeName?: string;
  /** Called when the user taps "Continue" / "Allow". The parent should
   *  then call `Location.requestForegroundPermissionsAsync()`. */
  onContinue: () => void;
  /** Called when the user dismisses the sheet (X, "Not now", backdrop tap). */
  onNotNow: () => void;
  /** Only relevant for the "blocked" variant. Deep-links to OS settings. */
  onOpenSettings?: () => void;
  /** "Pick location manually" escape hatch. */
  onChangeManually?: () => void;
  /** Disable CTA while the system dialog is in flight. */
  busy?: boolean;
};

const COPY: Record<
  LocationPermissionVariant,
  {
    title: string;
    subtitle: string;
    bullets: { icon: "pin" | "nav" | "shield" | "spark"; text: string }[];
    cta: string;
    secondary: string;
  }
> = {
  soft: {
    title: "Better deals near you",
    subtitle:
      "We use your location to show stores, offers, and rewards around you — never to track you in the background.",
    bullets: [
      { icon: "pin", text: "See real-time offers from nearby stores" },
      { icon: "nav", text: "Faster delivery & accurate ETAs" },
      { icon: "shield", text: "You're in control — change it any time" },
    ],
    cta: "Use my location",
    secondary: "Not now",
  },
  rational: {
    title: "Allow Fyngo to use your location?",
    subtitle:
      "We can't show you the best local deals without it. Your location is only used while you're using the app.",
    bullets: [
      { icon: "nav", text: "Required to find stores and rewards near you" },
      { icon: "shield", text: "We never share your location with third parties" },
    ],
    cta: "Allow location",
    secondary: "Enter address manually",
  },
  blocked: {
    title: "Location is turned off",
    subtitle:
      "To discover nearby stores, please enable Location for Fyngo in your phone's Settings.",
    bullets: [
      { icon: "pin", text: "Settings → Privacy → Location → Fyngo → While Using" },
      { icon: "shield", text: "You can switch it off again any time" },
    ],
    cta: "Open Settings",
    secondary: "Enter address manually",
  },
};

function BulletIcon({
  name,
  color,
}: {
  name: "pin" | "nav" | "shield" | "spark";
  color: string;
}) {
  const size = 18;
  switch (name) {
    case "pin":
      return <MapPin size={size} color={color} strokeWidth={2.2} />;
    case "nav":
      return <Navigation size={size} color={color} strokeWidth={2.2} />;
    case "shield":
      return <ShieldCheck size={size} color={color} strokeWidth={2.2} />;
    case "spark":
      return <Sparkles size={size} color={color} strokeWidth={2.2} />;
  }
}

export function LocationPermissionSheet({
  visible,
  variant,
  storeName,
  onContinue,
  onNotNow,
  onOpenSettings,
  onChangeManually,
  busy,
}: LocationPermissionSheetProps) {
  const insets = useSafeAreaInsets();
  const { sx, u } = useFigmaScale();

  const sheetY = useRef(new Animated.Value(800)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const mascotBob = useRef(new Animated.Value(0)).current;

  /* Slide-up + backdrop fade when the sheet opens. */
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(sheetY, {
          toValue: 0,
          friction: 10,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(fade, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      sheetY.setValue(800);
      fade.setValue(0);
    }
  }, [visible, sheetY, fade]);

  /* Gentle mascot bob to keep the fox feeling alive. */
  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotBob, {
          toValue: -6,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotBob, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, mascotBob]);

  const copy = COPY[variant];
  const isBlocked = variant === "blocked";
  const onCtaPress = () => {
    if (isBlocked && onOpenSettings) {
      onOpenSettings();
      return;
    }
    onContinue();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onNotNow}
      statusBarTranslucent
    >
      <Animated.View style={[styles.backdrop, { opacity: fade }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onNotNow}
          accessibilityLabel="Dismiss"
          accessibilityRole="button"
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          {
            transform: [{ translateY: sheetY }],
            paddingBottom: insets.bottom + u(18),
            paddingHorizontal: u(22),
          },
        ]}
        pointerEvents="box-none"
      >
        {/* Drag handle */}
        <View style={styles.handleWrap}>
          <View style={[styles.handle, { width: u(44), height: u(4) }]} />
        </View>

        {/* Close button (top-right) */}
        <Pressable
          onPress={onNotNow}
          style={[
            styles.closeBtn,
            { width: u(34), height: u(34), borderRadius: u(17) },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          hitSlop={10}
        >
          <X size={18} color="#0F172A" strokeWidth={2.4} />
        </Pressable>

        {/* Mascot bobbing above the content */}
        <Animated.View
          style={[
            styles.mascotWrap,
            { transform: [{ translateY: mascotBob }] },
          ]}
        >
          <Image
            source={require("@/assets/images/mascot-fox.png")}
            style={styles.mascot}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </Animated.View>

        <Text style={[styles.title, { fontSize: u(22), lineHeight: u(28) }]}>
          {copy.title}
        </Text>
        <Text
          style={[
            styles.subtitle,
            { fontSize: u(13), lineHeight: u(19), marginTop: u(6) },
          ]}
        >
          {storeName && !isBlocked
            ? copy.subtitle
            : copy.subtitle}
        </Text>

        <View style={[styles.bullets, { marginTop: u(18), marginBottom: u(22), gap: u(10) }]}>
          {copy.bullets.map((b, i) => (
            <View key={i} style={styles.bulletRow}>
              <View
                style={[
                  styles.bulletIconWrap,
                  {
                    width: u(32),
                    height: u(32),
                    borderRadius: u(16),
                  },
                ]}
              >
                <BulletIcon name={b.icon} color="#FE5200" />
              </View>
              <Text style={[styles.bulletText, { fontSize: u(13) }]}>{b.text}</Text>
            </View>
          ))}
        </View>

        <PrimaryCta
          sx={sx}
          label={copy.cta}
          marginTop={0}
          onPress={onCtaPress}
          loading={busy}
        />

        <Pressable
          onPress={onChangeManually || onNotNow}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.secondaryBtn,
            { marginTop: u(12), paddingVertical: u(10) },
            pressed && styles.secondaryBtnPressed,
          ]}
        >
          <Text style={[styles.secondaryText, { fontSize: u(13) }]}>
            {onChangeManually ? copy.secondary : "Not now"}
          </Text>
        </Pressable>

        <Text
          style={[
            styles.fineprint,
            { marginTop: u(14), fontSize: u(11), lineHeight: u(15) },
          ]}
        >
          We only use your location while you're using Fyngo. You can change this any time in Settings.
        </Text>
      </Animated.View>
    </Modal>
  );
}

/** Open the OS settings app on Fyngo's permission page. */
export async function openAppLocationSettings() {
  try {
    if (Platform.OS === "ios") {
      await Linking.openURL("app-settings:");
    } else {
      await Linking.openSettings();
    }
  } catch {
    /* swallow — user can navigate manually */
  }
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFBF7",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: "rgba(254, 82, 0, 0.18)",
    shadowColor: "#FE5200",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -6 },
    elevation: 14,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 6,
  },
  handle: {
    borderRadius: 2,
    backgroundColor: "#FED7AA",
  },
  closeBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    backgroundColor: "rgba(15, 23, 42, 0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  mascotWrap: {
    alignSelf: "center",
    width: 96,
    height: 96,
    marginTop: 8,
    marginBottom: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  mascot: {
    width: 96,
    height: 96,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "700",
    letterSpacing: -0.3,
    color: "#0F172A",
    textAlign: "center",
    marginTop: 4,
  },
  subtitle: {
    fontFamily: FIGMA_FONT.regular,
    fontWeight: "500",
    color: "#64748B",
    textAlign: "center",
    paddingHorizontal: 4,
  },
  bullets: {},
  bulletRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bulletIconWrap: {
    backgroundColor: "rgba(254, 82, 0, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(254, 82, 0, 0.20)",
    alignItems: "center",
    justifyContent: "center",
  },
  bulletText: {
    flex: 1,
    fontFamily: FIGMA_FONT.medium,
    fontWeight: "500",
    color: "#0F172A",
  },
  secondaryBtn: {
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  secondaryBtnPressed: { opacity: 0.5 },
  secondaryText: {
    fontFamily: FIGMA_FONT.medium,
    fontWeight: "500",
    color: "#64748B",
    textDecorationLine: "underline",
  },
  fineprint: {
    fontFamily: FIGMA_FONT.regular,
    fontWeight: "400",
    color: "#94A3B8",
    textAlign: "center",
    paddingHorizontal: 8,
  },
});
