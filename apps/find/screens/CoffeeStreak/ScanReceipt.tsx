import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Rect, Stop } from "react-native-svg";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Coffee,
  ImageOff,
  RotateCcw,
  ScanLine,
  Send,
  Sparkles,
  Store,
  X,
  XCircle,
  Flame,
  Info,
  FileImage,
  Loader2,
  Camera,
} from "lucide-react-native";

import { streakService } from "../../services";
import { FIGMA_FONT } from "@/theme/fonts";
import Toast from "@/components/Toast";
import { invalidateCoinCaches } from "@/hooks/useDisplayCoinBalance";
import { buildPromoEarningsToastMessage } from "@/utils/promoEarningsToast";
import {
  getFriendlyScanError,
  getScanErrorAccent,
  shouldPrimaryCTARetry,
  type ScanErrorType,
} from "./scanReceiptErrors";

const { width: SW, height: SH } = Dimensions.get("window");

/* ─── Brand palette (Fyngo orange) ─── */
const BRAND = {
  orange: "#FE5200",
  orangeAlt: "#FF6B00",
  orangeSoft: "#FFEDD5",
  orangeSoftBorder: "#FFE6D5",
  orangePeach: "#FFF5F0",
  text: "#0F172A",
  textMuted: "#64748B",
  textSubtle: "#94A3B8",
  surface: "#F1F5F9",
  surfaceMuted: "#E2E8F0",
  white: "#FFFFFF",
  black: "#000000",
} as const;

/* ─── Types ─── */
type ScanResultState = {
  kind: "success" | "error";
  title: string;
  message: string;
  helperText?: string;
  errorType?: string;
  dayNumber?: number;
  /** Server-extracted data so the user can verify the right receipt was read. */
  extractedData?: {
    storeName?: string;
    receiptDate?: string;
    itemsCount?: number;
    totalAmount?: number;
  };
};

type ProcessingPhase =
  | "idle"
  | "uploading"
  | "reading"
  | "finalising";

type Step = "pick" | "preview" | "processing" | "done";

type PickedAsset = {
  uri: string;
  base64?: string;
  mimeType: string;
};

function getTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/* ─── Error resolver (delegates to shared utility) ─── */
// Re-exported for any external imports; the implementation lives in
// `scanReceiptErrors.ts` so it can be unit-tested in isolation.
function getFriendlyError(
  rejectionReason?: string,
  fallbackMessage?: string
): Omit<ScanResultState, "kind"> {
  const e = getFriendlyScanError(rejectionReason, fallbackMessage);
  return {
    errorType: e.errorType,
    title: e.title,
    message: e.message,
    helperText: e.helperText,
  };
}

function getErrorAccent(type?: string) {
  return getScanErrorAccent(type as ScanErrorType);
}

/* ─── Processing steps config (3 steps, orange-themed) ─── */
const PROCESSING_STEPS: { phase: ProcessingPhase; label: string; sublabel: string }[] = [
  { phase: "uploading", label: "Uploading receipt", sublabel: "Sending your photo…" },
  { phase: "reading", label: "Reading receipt", sublabel: "Looking for items & date…" },
  { phase: "finalising", label: "Confirming details", sublabel: "Almost done…" },
];

/* ─── Shared status bar pill (Fyngo orange) ─── */
function StatusBarPill({ active, storeName }: { active: boolean; storeName?: string }) {
  return (
    <View
      style={[
        statusPillStyles.shell,
        active ? statusPillStyles.active : statusPillStyles.idle,
      ]}
    >
      <View style={statusPillStyles.dot} />
      <Text style={statusPillStyles.text} numberOfLines={1}>
        {active
          ? "Receipt captured — ready to process"
          : storeName
            ? `Align receipt · ${storeName}`
            : "Align receipt · Store · Date · Total"}
      </Text>
    </View>
  );
}

const statusPillStyles = StyleSheet.create({
  shell: {
    position: "absolute",
    left: (SW - 234) / 2,
    bottom: 46,
    width: 234,
    height: 40,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 8,
    zIndex: 3,
  },
  idle: { backgroundColor: "rgba(0,0,0,0.7)" },
  active: { backgroundColor: "rgba(254, 82, 0, 0.9)" },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: BRAND.white,
  },
  text: {
    flex: 1,
    color: BRAND.white,
    fontSize: 11,
    fontWeight: "600",
  },
});

/* ─── Capture button (Fyngo orange ring + inner white) ─── */
function CaptureButton({ onPress }: { onPress: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  const onIn = () =>
    Animated.spring(scale, { toValue: 0.92, useNativeDriver: true, friction: 8, tension: 100 }).start();
  const onOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 200 }).start();

  return (
    <Pressable
      onPressIn={onIn}
      onPressOut={onOut}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Capture receipt"
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Svg width={94} height={94} viewBox="0 0 94 94" fill="none">
          <Circle
            cx={46.5796}
            cy={46.5796}
            r={44.5796}
            fill={BRAND.black}
            fillOpacity={0.17}
            stroke={BRAND.orange}
            strokeWidth={4}
          />
          <Path
            d="M59.4131 34.1511H54.5572L53.9917 32.4548C53.7192 31.6312 53.1938 30.9145 52.4902 30.4069C51.7866 29.8993 50.9409 29.6266 50.0733 29.6277H43.0869C42.2195 29.627 41.3741 29.8999 40.6708 30.4075C39.9675 30.915 39.4422 31.6315 39.1696 32.4548L38.603 34.1511H33.7471C32.6521 34.1523 31.6024 34.5878 30.8281 35.3621C30.0539 36.1363 29.6184 37.1861 29.6172 38.281V54.9047C29.6196 55.9988 30.0556 57.0474 30.8297 57.8207C31.6038 58.594 32.6529 59.0288 33.7471 59.03H59.4176C60.5118 59.0276 61.5604 58.5916 62.3336 57.8175C63.1069 57.0434 63.5418 55.9943 63.543 54.9001V38.2765C63.5406 37.1823 63.1045 36.1337 62.3336 35.3605C61.5563 34.5872 60.5072 34.1523 59.4131 34.1511ZM61.2812 54.9001C61.2807 55.3954 61.0836 55.8703 60.7334 56.2205C60.3832 56.5707 59.9084 56.7677 59.4131 56.7683H33.7471C33.2518 56.7677 32.777 56.5707 32.4267 56.2205C32.0765 55.8703 31.8795 55.3954 31.8789 54.9001V38.2765C31.8807 37.782 32.0782 37.3083 32.4283 36.9591C32.7784 36.6098 33.2526 36.4134 33.7471 36.4128H39.4183C39.6556 36.4127 39.8868 36.3379 40.0792 36.1991C40.2716 36.0602 40.4154 35.8644 40.4904 35.6393L41.3148 33.1661C41.4386 32.7942 41.6764 32.4706 41.9945 32.2414C42.3126 32.0122 42.6948 31.8891 43.0869 31.8894H50.0733C50.4655 31.889 50.8479 32.0122 51.1661 32.2417C51.4842 32.4711 51.7219 32.795 51.8454 33.1673L52.6698 35.6393C52.7447 35.8644 52.8886 36.0602 53.081 36.1991C53.2734 36.3379 53.5046 36.4127 53.7418 36.4128H59.4131C59.9084 36.4134 60.3832 36.6105 60.7334 36.9607C61.0836 37.3109 61.2807 37.7857 61.2812 38.281V54.9001ZM46.5801 37.5437C44.9026 37.5437 43.2628 38.0411 41.868 38.9731C40.4733 39.905 39.3862 41.2297 38.7442 42.7794C38.1023 44.3292 37.9343 46.0346 38.2616 47.6798C38.5889 49.325 39.3966 50.8363 40.5828 52.0224C41.7689 53.2086 43.2802 54.0164 44.9254 54.3436C46.5707 54.6709 48.276 54.5029 49.8258 53.861C51.3756 53.219 52.7002 52.132 53.6321 50.7372C54.5641 49.3424 55.0615 47.7026 55.0615 46.0251C55.0591 43.7765 54.1648 41.6206 52.5747 40.0305C50.9847 38.4404 48.8288 37.5461 46.5801 37.5437ZM46.5801 52.2449C45.3499 52.2449 44.1474 51.8801 43.1246 51.1967C42.1018 50.5132 41.3046 49.5418 40.8338 48.4053C40.363 47.2688 40.2399 46.0182 40.4799 44.8117C40.7199 43.6052 41.3122 42.497 42.1821 41.6271C43.0519 40.7573 44.1602 40.1649 45.3667 39.9249C46.5732 39.6849 47.8238 39.8081 48.9603 40.2789C50.0968 40.7496 51.0682 41.5468 51.7516 42.5697C52.435 43.5925 52.7998 44.795 52.7998 46.0251C52.798 47.6742 52.1421 49.2551 50.9761 50.4212C49.8101 51.5872 48.2291 52.2431 46.5801 52.2449Z"
            fill={BRAND.white}
          />
          <Path
            d="M57.8887 40.9363C58.5132 40.9363 59.0195 40.43 59.0195 39.8054C59.0195 39.1809 58.5132 38.6746 57.8887 38.6746C57.2641 38.6746 56.7578 39.1809 56.7578 39.8054C56.7578 40.43 57.2641 40.9363 57.8887 40.9363Z"
            fill={BRAND.white}
          />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

/* ─── Round top-control button (close / flash / help) ─── */
function RoundTopButton({
  onPress,
  accessibilityLabel,
  backgroundColor = BRAND.white,
  borderColor = BRAND.white,
  children,
}: {
  onPress: () => void;
  accessibilityLabel: string;
  backgroundColor?: string;
  borderColor?: string;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={{
        width: 35,
        height: 35,
        borderRadius: 20,
        backgroundColor,
        borderWidth: 1,
        borderColor,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </Pressable>
  );
}

/* ─── Flash icon (inline SVG so we don't depend on a missing icon) ─── */
function FlashIcon({ color = BRAND.black }: { color?: string }) {
  return (
    <Svg width={11} height={16} viewBox="0 0 11 16" fill="none">
      <Path
        d="M1.6706 15.6236C1.58148 15.6275 1.49273 15.6099 1.4118 15.5724C1.33087 15.5349 1.26011 15.4785 1.20546 15.408C1.15081 15.3375 1.11386 15.2549 1.0977 15.1672C1.08155 15.0795 1.08666 14.9892 1.11261 14.9038L3.14926 8.3698H0.554624C0.45779 8.36978 0.362627 8.34456 0.27849 8.29663C0.194354 8.24869 0.124142 8.17968 0.074756 8.09639C0.0257825 8.01156 0 7.91534 0 7.81739C0 7.71944 0.0257825 7.62322 0.074756 7.5384L3.98066 0.284573C4.02864 0.199201 4.09824 0.12796 4.18248 0.0780075C4.26671 0.0280553 4.36261 0.00115179 4.46053 0H8.36644C8.46327 1.68889e-05 8.55843 0.0252339 8.64257 0.073172C8.72671 0.12111 8.79692 0.190119 8.8463 0.273413C8.89528 0.358238 8.92106 0.45446 8.92106 0.552407C8.92106 0.650354 8.89528 0.746575 8.8463 0.8314L6.52508 5.02188H9.48241C9.58758 5.02218 9.69053 5.05219 9.77938 5.10847C9.86823 5.16474 9.93937 5.24498 9.9846 5.33993C10.0308 5.43598 10.0485 5.54326 10.0357 5.64906C10.0228 5.75487 9.97991 5.85478 9.91206 5.93698L2.10025 15.4227C2.04778 15.4857 1.98209 15.5364 1.90783 15.5711C1.83357 15.6058 1.75257 15.6238 1.6706 15.6236ZM1.48646 7.25383H3.90254C3.98964 7.25447 4.07538 7.2755 4.15289 7.31523C4.23041 7.35495 4.29755 7.41227 4.34893 7.4826C4.40091 7.5519 4.43603 7.63235 4.45153 7.71758C4.46703 7.8028 4.46247 7.89047 4.43821 7.97363L3.03208 12.5324L8.29948 6.13785H5.5765C5.47967 6.13784 5.38451 6.11262 5.30037 6.06468C5.21623 6.01674 5.14602 5.94773 5.09663 5.86444C5.04766 5.77961 5.02188 5.68339 5.02188 5.58545C5.02188 5.4875 5.04766 5.39128 5.09663 5.30645L7.41786 1.11597H4.79532L1.48646 7.25383Z"
        fill={color}
      />
    </Svg>
  );
}

/* ─── Close icon (X) inline ─── */
function CloseIcon() {
  return (
    <Svg width={35} height={35} viewBox="0 0 35 35" fill="none">
      <Rect x={0.5} y={0.5} width={34} height={34} rx={17} fill={BRAND.white} stroke="#FFAF89" />
      <Path
        d="M18.8425 17.4996L22.9171 21.5742C23.2878 21.9449 23.2878 22.5455 22.9171 22.9163C22.5463 23.287 21.9457 23.287 21.5749 22.9163L17.5004 18.8417L13.4258 22.9163C13.0551 23.287 12.4545 23.287 12.0837 22.9163C11.713 22.5455 11.713 21.9449 12.0837 21.5742L16.1583 17.4996L12.0837 13.4251C11.713 13.0543 11.713 12.4537 12.0837 12.0829C12.2691 11.8976 12.5119 11.8049 12.7548 11.8049C12.9976 11.8049 13.2405 11.8976 13.4258 12.0829L17.5004 16.1575L21.5749 12.0829C21.7603 11.8976 22.0032 11.8049 22.246 11.8049C22.4888 11.8049 22.7317 11.8976 22.9171 12.0829C23.2878 12.4537 23.2878 13.0543 22.9171 13.4251L18.8425 17.4996Z"
        fill={BRAND.black}
      />
    </Svg>
  );
}

/* ─── Processing step pill (horizontal variant for bottom sheet) ─── */
function ProcessingStepPill({
  label,
  status,
}: {
  label: string;
  status: "pending" | "active" | "done";
}) {
  /* Subtle background opacity pulse for the active pill so the user
     sees the loop without us fighting the StyleSheet types. */
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (status !== "active") return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.78,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [status, pulse]);

  const isDone = status === "done";
  const isActive = status === "active";

  return (
    <Animated.View
      style={[
        stepPillStyles.pill,
        {
          backgroundColor: isDone
            ? BRAND.orange
            : isActive
              ? "#FFEDD5"
              : "#FFFFFF",
          borderColor: isActive || isDone ? BRAND.orange : "#FFE0CC",
          opacity: isActive ? pulse : 1,
        },
      ]}
    >
      {isDone ? (
        <CheckCircle2 size={12} color={BRAND.white} strokeWidth={3} />
      ) : isActive ? (
        <Loader2 size={12} color={BRAND.orange} strokeWidth={2.5} />
      ) : (
        <View style={stepPillStyles.dot} />
      )}
      <Text
        style={[
          stepPillStyles.label,
          isDone && stepPillStyles.labelDone,
          isActive && stepPillStyles.labelActive,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Animated.View>
  );
}

const stepPillStyles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#CBD5E1",
  },
  label: {
    color: "#94A3B8",
    fontFamily: FIGMA_FONT.medium,
    fontSize: 12,
    fontWeight: "500",
  },
  labelActive: {
    color: BRAND.orange,
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "700",
  },
  labelDone: {
    color: BRAND.white,
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "700",
  },
});

/* ─── Processing bottom sheet (Fyngo peach gradient) ─── */
function ProcessingScreen({
  phase,
  onCancel,
  elapsedSeconds = 0,
}: {
  phase: ProcessingPhase;
  onCancel?: () => void;
  elapsedSeconds?: number;
}) {
  const sheetY = useRef(new Animated.Value(SH)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const ringRotate = useRef(new Animated.Value(0)).current;
  const sheetEnteredRef = useRef(false);

  useEffect(() => {
    sheetEnteredRef.current = true;
    Animated.parallel([
      Animated.spring(sheetY, {
        toValue: 0,
        friction: 10,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 220,
        delay: 80,
        useNativeDriver: true,
      }),
    ]).start();

    /* Continuous slow spin on the ring */
    const spin = Animated.loop(
      Animated.timing(ringRotate, {
        toValue: 1,
        duration: 2200,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    spin.start();
    return () => spin.stop();
  }, [sheetY, cardOpacity, ringRotate]);

  const currentIndex = PROCESSING_STEPS.findIndex((s) => s.phase === phase);
  const currentStep = PROCESSING_STEPS[currentIndex] ?? PROCESSING_STEPS[0];
  const cancelAvailable = elapsedSeconds >= 4;

  const spinInterpolate = ringRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={processingStyles.overlay} pointerEvents="box-none">
      <Animated.View
        style={[
          processingStyles.sheet,
          { transform: [{ translateY: sheetY }] },
        ]}
        pointerEvents="box-none"
      >
        {/* Drag handle */}
        <View style={processingStyles.handleWrap}>
          <View style={processingStyles.handle} />
        </View>

        {/* Header row: spinning ring + title + sublabel */}
        <View style={processingStyles.headerRow}>
          <Animated.View
            style={[
              processingStyles.iconRing,
              { transform: [{ rotate: spinInterpolate }] },
            ]}
          >
            <LinearGradient
              colors={["#FFE6D5", "#FFEDD5", "#FFE6D5"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={processingStyles.iconRingInner}
            >
              <Loader2 size={22} color={BRAND.orange} strokeWidth={2.4} />
            </LinearGradient>
          </Animated.View>

          <View style={processingStyles.headerText}>
            <Text style={processingStyles.title}>
              {currentStep.label}…
            </Text>
            <Text style={processingStyles.subtitle} numberOfLines={1}>
              {currentStep.sublabel}
            </Text>
          </View>
        </View>

        {/* Step pills — horizontal progress */}
        <View style={processingStyles.pillRow}>
          {PROCESSING_STEPS.map((step, i) => {
            const status =
              i < currentIndex
                ? "done"
                : i === currentIndex
                  ? "active"
                  : "pending";
            return (
              <ProcessingStepPill
                key={step.phase}
                label={step.label}
                status={status}
              />
            );
          })}
        </View>

        {/* Elapsed counter */}
        <View style={processingStyles.elapsedRow}>
          <View style={processingStyles.elapsedDot} />
          <Text style={processingStyles.elapsedText}>
            {elapsedSeconds > 0
              ? `Working for ${elapsedSeconds}s — usually finishes in under 8s`
              : "This will take a few seconds"}
          </Text>
        </View>

        {/* Cancel action — appears after a few seconds of waiting */}
        <Pressable
          style={({ pressed }) => [
            processingStyles.cancelBtn,
            !cancelAvailable && processingStyles.cancelBtnDisabled,
            pressed && cancelAvailable && processingStyles.cancelBtnPressed,
          ]}
          onPress={onCancel}
          disabled={!cancelAvailable}
          accessibilityRole="button"
          accessibilityLabel="Cancel scan"
          accessibilityState={{ disabled: !cancelAvailable }}
        >
          <X
            size={15}
            color={cancelAvailable ? BRAND.orange : "#CBD5E1"}
            strokeWidth={2.4}
          />
          <Text
            style={[
              processingStyles.cancelText,
              !cancelAvailable && processingStyles.cancelTextDisabled,
            ]}
          >
            {cancelAvailable ? "Cancel scan" : "Please wait…"}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const processingStyles = StyleSheet.create({
  /* The ProcessingScreen sheet itself sits on top of the modal
     layer's BlurView + dark tint (see previewModalBackdrop). We only
     need a tiny extra dim over the sheet's own background so the
     sheet edges read clearly; the heavy blur+dim already happens at
     the parent modal layer. */
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    backgroundColor: "rgba(15, 23, 42, 0.05)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFBF7",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderColor: "rgba(254, 82, 0, 0.18)",
    shadowColor: BRAND.orange,
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -6 },
    elevation: 14,
  },
  handleWrap: {
    alignItems: "center",
    paddingVertical: 8,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#FED7AA",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 6,
    marginBottom: 16,
  },
  iconRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(254, 82, 0, 0.18)",
  },
  iconRingInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: { flex: 1, gap: 2 },
  title: {
    color: "#0F172A",
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  subtitle: {
    color: "#64748B",
    fontFamily: FIGMA_FONT.regular,
    fontSize: 12,
    fontWeight: "500",
  },
  pillRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  elapsedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "rgba(254, 82, 0, 0.06)",
    marginBottom: 16,
  },
  elapsedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BRAND.orange,
  },
  elapsedText: {
    color: "#475569",
    fontFamily: FIGMA_FONT.regular,
    fontSize: 11,
    fontWeight: "500",
    flex: 1,
  },
  cancelBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: BRAND.orange,
    backgroundColor: "rgba(254, 82, 0, 0.04)",
  },
  cancelBtnPressed: { backgroundColor: "rgba(254, 82, 0, 0.10)" },
  cancelBtnDisabled: {
    borderColor: "#E2E8F0",
    backgroundColor: "transparent",
  },
  cancelText: {
    color: BRAND.orange,
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 14,
    fontWeight: "700",
  },
  cancelTextDisabled: { color: "#CBD5E1" },
});

/* ─── Success popup (Fyngo peach card + orange gradient icon) ─── */
function SuccessScreen({
  result,
  storeName,
  onViewStreak,
  onScanAnother,
}: {
  result: ScanResultState;
  storeName?: string;
  onViewStreak: () => void;
  onScanAnother: () => void;
}) {
  const cardY = useRef(new Animated.Value(40)).current;
  const cardOp = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  const day = result.dayNumber ?? 0;
  const remaining = Math.max(0, 7 - day);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(cardY, {
        toValue: 0,
        friction: 8,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(cardOp, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.sequence([
      Animated.delay(300),
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 4.5,
        tension: 130,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={successStyles.overlay}>
      <Animated.View
        style={[
          successStyles.card,
          { transform: [{ translateY: cardY }], opacity: cardOp },
        ]}
      >
        {/* Success icon ring (gradient) */}
        <Animated.View
          style={[
            successStyles.iconRing,
            { transform: [{ scale: checkScale }] },
          ]}
        >
          <LinearGradient
            colors={[BRAND.orange, BRAND.orangeAlt]}
            style={successStyles.iconInner}
          >
            <CheckCircle2 size={36} color={BRAND.white} strokeWidth={2.4} />
          </LinearGradient>
        </Animated.View>

        {/* Title + message */}
        <Text style={successStyles.title}>{result.title}</Text>
        <Text style={successStyles.message}>{result.message}</Text>

        {/* Streak progress inline */}
        {result.dayNumber != null ? (
          <View style={successStyles.streakRow}>
            <View style={successStyles.streakHeader}>
              <Flame size={14} color={BRAND.orange} strokeWidth={2.2} fill={BRAND.orange} />
              <Text style={successStyles.streakTitle}>Day {day} of 7</Text>
            </View>
            <View style={successStyles.streakDots}>
              {Array.from({ length: 7 }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    successStyles.streakDot,
                    {
                      backgroundColor:
                        i < day ? BRAND.orange : "rgba(254, 82, 0, 0.15)",
                    },
                  ]}
                />
              ))}
            </View>
            <Text style={successStyles.streakFooter}>
              {remaining > 0
                ? `${remaining} more ${remaining === 1 ? "day" : "days"} to go`
                : "Streak complete! Claim reward"}
            </Text>
          </View>
        ) : null}

        {/* Store chip */}
        {storeName ? (
          <View style={successStyles.storeChip}>
            <Coffee size={12} color={BRAND.orange} strokeWidth={2} />
            <Text style={successStyles.storeChipText}>{storeName}</Text>
          </View>
        ) : null}

        {/* Extracted data chip — confirms to the user what the AI read */}
        {result.extractedData &&
          (result.extractedData.storeName ||
            result.extractedData.receiptDate ||
            result.extractedData.itemsCount) ? (
          <View style={successStyles.extractedRow}>
            <Sparkles size={12} color={BRAND.orange} strokeWidth={2.2} />
            <Text style={successStyles.extractedText} numberOfLines={1}>
              {[
                result.extractedData.storeName,
                result.extractedData.receiptDate,
                typeof result.extractedData.itemsCount === "number" &&
                `${result.extractedData.itemsCount} item${result.extractedData.itemsCount === 1 ? "" : "s"
                }`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
        ) : null}

        {/* Buttons */}
        <View style={successStyles.actions}>
          <TouchableOpacity style={successStyles.primaryBtn} onPress={onViewStreak} activeOpacity={0.9}>
            <LinearGradient
              colors={[BRAND.orange, BRAND.orangeAlt]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={successStyles.primaryBtnInner}
            >
              <Flame size={15} color={BRAND.white} strokeWidth={2.2} fill={BRAND.white} />
              <Text style={successStyles.primaryBtnText}>View My Streak</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={successStyles.secondaryBtn} onPress={onScanAnother} activeOpacity={0.75}>
            <RotateCcw size={14} color={BRAND.textMuted} strokeWidth={2.2} />
            <Text style={successStyles.secondaryBtnText}>Scan another</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const successStyles = StyleSheet.create({
  /* The success/error popup sits on top of the modal layer's
     BlurView + dark tint (see previewModalBackdrop). We only need a
     tiny extra dim so the card reads clearly; the heavy blur+dim
     already happens at the parent modal layer. */
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 200,
    backgroundColor: "rgba(0,0,0,0.05)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: BRAND.white,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BRAND.orangeSoftBorder,
    shadowColor: BRAND.black,
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
    gap: 10,
  },
  iconRing: {
    alignItems: "center",
    marginBottom: 4,
  },
  iconInner: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: BRAND.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    color: BRAND.text,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  message: {
    color: BRAND.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    fontWeight: "500",
    paddingHorizontal: 4,
  },
  streakRow: {
    width: "100%",
    backgroundColor: "#FFFBEB",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#FDE68A",
    alignItems: "center",
    gap: 8,
  },
  streakHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  streakTitle: {
    color: "#92400E",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  streakDots: {
    flexDirection: "row",
    gap: 6,
  },
  streakDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  streakFooter: {
    color: "#B45309",
    fontSize: 11,
    fontWeight: "600",
  },
  storeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: BRAND.orangePeach,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: BRAND.orangeSoftBorder,
  },
  storeChipText: {
    color: BRAND.orange,
    fontSize: 11,
    fontWeight: "700",
  },
  extractedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: -4,
    paddingHorizontal: 4,
  },
  extractedText: {
    color: BRAND.orange,
    fontSize: 11,
    fontWeight: "600",
    opacity: 0.85,
    flexShrink: 1,
  },
  actions: {
    width: "100%",
    gap: 8,
    marginTop: 6,
  },
  primaryBtn: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: BRAND.orange,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  primaryBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  primaryBtnText: {
    color: BRAND.white,
    fontSize: 14,
    fontWeight: "800",
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderWidth: 1.5,
    borderColor: BRAND.surfaceMuted,
    borderRadius: 14,
  },
  secondaryBtnText: {
    color: BRAND.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
});

/* ─── Error popup (mirrors success card, accent ring per error type) ─── */
function ErrorScreen({
  result,
  onRetry,
  onBack,
}: {
  result: ScanResultState;
  onRetry: () => void;
  onBack: () => void;
}) {
  const cardY = useRef(new Animated.Value(40)).current;
  const cardOp = useRef(new Animated.Value(0)).current;
  const shakeX = useRef(new Animated.Value(0)).current;

  const accent = getErrorAccent(result.errorType);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(cardY, {
        toValue: 0,
        friction: 8,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(cardOp, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.sequence([
      Animated.delay(350),
      Animated.timing(shakeX, { toValue: -5, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 5, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -3, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  const ErrorIcon = ({
    type,
    size,
    color,
  }: {
    type?: string;
    size: number;
    color: string;
  }) => {
    const p = { size, color, strokeWidth: 2 };
    switch (type) {
      case "store": return <Store {...p} />;
      case "date": return <Calendar {...p} />;
      case "coffee": return <Coffee {...p} />;
      case "image": return <ImageOff {...p} />;
      case "duplicate": return <XCircle {...p} />;
      default: return <AlertTriangle {...p} />;
    }
  };

  const ctaConfig = shouldPrimaryCTARetry((result.errorType || "generic") as ScanErrorType)
    ? { label: "Retake Photo", icon: "camera" as const }
    : { label: "Back to Streak", icon: "back" as const };

  return (
    <View style={successStyles.overlay}>
      <Animated.View
        style={[
          successStyles.card,
          {
            transform: [{ translateY: cardY }, { translateX: shakeX }],
            opacity: cardOp,
          },
        ]}
      >
        <View
          style={[
            errorStyles.iconCircle,
            { backgroundColor: accent.bg, borderColor: accent.border },
          ]}
        >
          <ErrorIcon type={result.errorType} size={28} color={accent.icon} />
        </View>

        <Text style={successStyles.title}>{result.title}</Text>
        <Text style={successStyles.message}>{result.message}</Text>

        {result.helperText ? (
          <View
            style={[
              errorStyles.hint,
              { backgroundColor: accent.bg, borderColor: accent.border },
            ]}
          >
            <Info size={13} color={accent.label} strokeWidth={2.2} />
            <Text style={[errorStyles.hintText, { color: accent.label }]}>
              {result.helperText}
            </Text>
          </View>
        ) : null}

        <View style={successStyles.actions}>
          <TouchableOpacity
            style={successStyles.primaryBtn}
            onPress={ctaConfig.icon === "camera" ? onRetry : onBack}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={[BRAND.orange, BRAND.orangeAlt]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={successStyles.primaryBtnInner}
            >
              {ctaConfig.icon === "camera" ? (
                <RotateCcw size={15} color={BRAND.white} strokeWidth={2.5} />
              ) : (
                <ArrowLeft size={15} color={BRAND.white} strokeWidth={2.5} />
              )}
              <Text style={successStyles.primaryBtnText}>{ctaConfig.label}</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={successStyles.secondaryBtn}
            onPress={ctaConfig.icon === "camera" ? onBack : onRetry}
            activeOpacity={0.75}
          >
            {ctaConfig.icon === "camera" ? (
              <ArrowLeft size={14} color={BRAND.textMuted} strokeWidth={2.2} />
            ) : (
              <RotateCcw size={14} color={BRAND.textMuted} strokeWidth={2.2} />
            )}
            <Text style={successStyles.secondaryBtnText}>
              {ctaConfig.icon === "camera" ? "Back to Streak" : "Retake Photo"}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const errorStyles = StyleSheet.create({
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  hint: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    width: "100%",
  },
  hintText: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 17,
    flex: 1,
  },
});

/* ═══════════════════════════════════════════════
   MAIN SCREEN
═══════════════════════════════════════════════ */
export default function ScanReceiptScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const storeId = route?.params?.storeId;
  const storeName = route?.params?.storeName;

  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState<Step>("pick");
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [uploading, setUploading] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [phase, setPhase] = useState<ProcessingPhase>("idle");
  const [scanResult, setScanResult] = useState<ScanResultState | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [torchOn, setTorchOn] = useState(false);
  // Phase 6: promo-earning toast. Set by processReceipt() when the
  // backend's `promoEarnings` payload indicates at least one claim
  // completed. The toast is rendered at the bottom of the screen.
  const [promoToast, setPromoToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error" | "warning" | "info";
  }>({ visible: false, message: "", type: "success" });
  const uploadStartedAtRef = useRef<number | null>(null);
  const cancelRequestRef = useRef(false);

  const cameraRef = useRef<CameraView | null>(null);

  /* Auto-request permission when we enter the pick step */
  useEffect(() => {
    if (step !== "pick") return;
    if (permission?.granted) return;
    if (permission?.canAskAgain !== false) {
      void requestPermission();
    }
  }, [step, permission, requestPermission]);

  /* Simulate phase progression while uploading */
  useEffect(() => {
    if (!uploading) {
      setPhase("idle");
      return;
    }
    const phases: ProcessingPhase[] = [
      "uploading",
      "reading",
      "finalising",
    ];
    let idx = 0;
    setPhase(phases[0]);
    const iv = setInterval(() => {
      idx += 1;
      if (idx < phases.length) setPhase(phases[idx]);
      else clearInterval(iv);
    }, 2400);
    return () => clearInterval(iv);
  }, [uploading]);

  /* Tick elapsed seconds so the user knows the request is alive */
  useEffect(() => {
    if (!uploading) {
      setElapsedSeconds(0);
      uploadStartedAtRef.current = null;
      return;
    }
    uploadStartedAtRef.current = Date.now();
    const tick = setInterval(() => {
      if (uploadStartedAtRef.current) {
        setElapsedSeconds(
          Math.floor((Date.now() - uploadStartedAtRef.current) / 1000),
        );
      }
    }, 500);
    return () => clearInterval(tick);
  }, [uploading]);

  const handleCancelScan = useCallback(() => {
    if (cancelled) return;
    cancelRequestRef.current = true;
    setCancelled(true);
    setUploading(false);
    setScanResult(null);
    setPhase("idle");
    setStep("preview");
  }, [cancelled]);

  const goBackToStreak = useCallback(() => {
    navigation.replace("coffee-streak", {
      storeId,
      storeName,
      refreshToken: Date.now(),
    });
  }, [navigation, storeId, storeName]);

  const pickFromCamera = useCallback(async () => {
    setScanResult(null);
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setScanResult({
          kind: "error",
          ...getFriendlyError(undefined, "Camera access needed. Grant permission in Settings."),
        });
        return;
      }
    }
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        base64: true,
        quality: 0.85,
      });
      if (!photo?.uri) {
        setScanResult({
          kind: "error",
          ...getFriendlyError(undefined, "Could not capture image."),
        });
        return;
      }
      setAsset({
        uri: photo.uri,
        base64: photo.base64,
        mimeType: "image/jpeg",
      });
      setStep("preview");
    } catch (err: any) {
      setScanResult({
        kind: "error",
        ...getFriendlyError(undefined, err?.message ?? "Camera failed. Please try again."),
      });
    }
  }, [permission, requestPermission]);

  const pickFromGallery = useCallback(async () => {
    setScanResult(null);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        setScanResult({
          kind: "error",
          ...getFriendlyError(undefined, "Allow gallery access to scan receipts."),
        });
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        base64: true,
        quality: 0.85,
      });
      if (res.canceled || !res.assets?.[0]) {
        return;
      }
      const a = res.assets[0];
      if (!a.uri) {
        setScanResult({
          kind: "error",
          ...getFriendlyError(undefined, "Could not read image data."),
        });
        return;
      }
      setAsset({
        uri: a.uri,
        base64: a.base64 ?? undefined,
        mimeType: a.mimeType ?? "image/jpeg",
      });
      setStep("preview");
    } catch (err: any) {
      setScanResult({
        kind: "error",
        ...getFriendlyError(undefined, err?.message ?? "Could not open gallery."),
      });
    }
  }, []);

  const processReceipt = useCallback(async () => {
    if (!asset || !storeId) {
      setScanResult({
        kind: "error",
        ...getFriendlyError(undefined, "Missing image or store id."),
      });
      return;
    }
    setScanResult(null);
    setUploading(true);
    setCancelled(false);
    cancelRequestRef.current = false;
    setStep("processing");
    try {
      const response = await streakService.scanReceipt(
        storeId,
        { uri: asset.uri, name: `receipt-${Date.now()}.jpg`, type: asset.mimeType },
        getTimezone(),
      );
      if (cancelRequestRef.current) return;
      if (response.success) {
        const isComplete = response.streakCompleted === true;
        // Phase 6: when the backend reports promo earnings on the scan
        // response, surface a toast. The backend only attaches the field
        // when at least one claim completed (so the happy path stays
        // quiet for non-promo receipts).
        const promoEarnings = (response as any)?.promoEarnings as
          | {
            coinsCredited: number;
            claimsCompleted: number;
            perPromo: Array<{ productName: string; coinReward: number }>;
          }
          | undefined;
        if (promoEarnings && promoEarnings.coinsCredited > 0) {
          const toastMessage = buildPromoEarningsToastMessage(promoEarnings);
          if (toastMessage) {
            setPromoToast({
              visible: true,
              message: toastMessage,
              type: "success",
            });
          }
        }
        invalidateCoinCaches();
        const extracted = response.extractedData as
          | {
            storeName?: string;
            receiptDate?: string;
            itemsCount?: number;
            totalAmount?: number;
          }
          | undefined;
        setScanResult({
          kind: "success",
          title: isComplete ? "Reward unlocked!" : "Receipt Counted",
          message: isComplete
            ? "You hit a 7-day streak! Head back to your streak to claim your free coffee."
            : response.message,
          helperText: isComplete
            ? "Show your reward code at the counter on your next visit."
            : "Your streak has been updated.",
          dayNumber: response.dayNumber,
          extractedData: extracted,
        });
        setStep("done");
      } else {
        const f = getFriendlyError(response.rejectionReason, response.message);
        setScanResult({ kind: "error", ...f });
        setStep("preview");
      }
    } catch (err: any) {
      if (cancelRequestRef.current) return;

      // ponytail: server may finish after client timeout — recover if streak updated.
      const isTransportFailure =
        !err?.response ||
        err?.isNetworkError ||
        err?.code === "ECONNABORTED" ||
        err?.code === "ERR_NETWORK" ||
        (err?.message || "").toLowerCase().includes("network error") ||
        (err?.message || "").toLowerCase().includes("timeout");

      if (isTransportFailure && storeId) {
        try {
          const status = await streakService.getStatus(storeId, getTimezone());
          const today = status?.streak?.today;
          const lastScan = status?.streak?.lastScanDate;
          const streakCount = status?.streak?.currentStreak ?? 0;
          if (today && lastScan === today && streakCount > 0) {
            invalidateCoinCaches();
            setScanResult({
              kind: "success",
              title: "Receipt Counted",
              message: "Your scan completed — your streak has been updated.",
              helperText: "The connection dropped, but we confirmed your receipt on the server.",
              dayNumber: streakCount,
            });
            setStep("done");
            return;
          }
        } catch {
          // fall through to normal error UI
        }
      }

      const reason = err?.response?.data?.rejectionReason;
      const message = err?.response?.data?.message || err?.message;
      if (
        err?.code === "ECONNABORTED" ||
        (err?.message || "").toLowerCase().includes("timeout")
      ) {
        setScanResult({
          kind: "error",
          errorType: "image",
          title: "Scan Took Too Long",
          message: "Receipt analysis is still running — this can take up to a minute.",
          helperText:
            "Wait a moment, then check your streak screen. If it updated, you're done. Otherwise retry with a clearer photo.",
        });
      } else {
        const f = getFriendlyError(reason, message);
        setScanResult({ kind: "error", ...f });
      }
      setStep("preview");
    } finally {
      if (!cancelRequestRef.current) {
        setUploading(false);
      }
    }
  }, [asset, storeId]);

  const goClose = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else goBackToStreak();
  }, [navigation, goBackToStreak]);

  const onCapturePress = useCallback(() => {
    void pickFromCamera();
  }, [pickFromCamera]);

  const onRetake = useCallback(() => {
    setAsset(null);
    setScanResult(null);
    setStep("pick");
  }, []);

  /**
   * Back arrow in the preview top bar. Always enabled (even while the
   * processing/done/error modal is open) so the user can dismiss the
   * modal and return to the camera step.
   *  - While uploading: cancel the in-flight scan via cancelRequestRef.
   *  - When done/error: simply drop the result and return to preview.
   *  - Otherwise: behave like onRetake (go back to camera).
   */
  const handlePreviewBack = useCallback(() => {
    if (uploading) {
      handleCancelScan();
      return;
    }
    if (step === "done" || scanResult?.kind === "error") {
      setScanResult(null);
      setStep("preview");
      return;
    }
    onRetake();
  }, [uploading, step, scanResult, handleCancelScan, onRetake]);

  /* ── Permission loading ── */
  if (permission === null) {
    return (
      <View style={styles.centred}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <ActivityIndicator size="large" color={BRAND.orange} />
        <Text style={styles.loadText}>Checking camera permission…</Text>
      </View>
    );
  }

  /* ── Permission denied ── */
  if (!permission.granted) {
    return (
      <View style={styles.permScreen}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={styles.permHeader}>
          <TouchableOpacity
            style={styles.permBackBtn}
            onPress={goClose}
            accessibilityRole="button"
            accessibilityLabel="Close scanner"
          >
            <ArrowLeft size={22} color={BRAND.text} strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.permHeaderTitle}>Scan Receipt</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={styles.permBody}>
          <View style={styles.permIconWrap}>
            <Camera size={32} color={BRAND.orange} strokeWidth={1.8} />
          </View>
          <Text style={styles.permTitle}>Camera access needed</Text>
          <Text style={styles.permText}>
            To scan your receipt for {storeName || "this store"}, we need camera access.
          </Text>
          <TouchableOpacity
            style={styles.permBtn}
            onPress={() => void requestPermission()}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={[BRAND.orange, BRAND.orangeAlt]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.permBtnInner}
            >
              <Text style={styles.permBtnText}>Grant Camera Access</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  /* ── PICK — Camera viewfinder ── */
  if (step === "pick") {
    return (
      <View style={styles.cameraRoot}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torchOn}
        />

        {/* Subtle edge vignettes so the controls read against the camera */}
        <View style={styles.overlayTop} />
        <View style={styles.overlaySideLeft} />
        <View style={styles.overlaySideRight} />

        {/* Top controls: close, flash, help */}
        <View
          style={[
            styles.topControls,
            { top: insets.top + 18 },
          ]}
        >
          <Pressable
            onPress={goClose}
            accessibilityRole="button"
            accessibilityLabel="Close scanner"
          >
            <CloseIcon />
          </Pressable>

          <View style={styles.topRightGroup}>
            <RoundTopButton
              onPress={() => setTorchOn((prev) => !prev)}
              accessibilityLabel={torchOn ? "Turn flash off" : "Turn flash on"}
              backgroundColor={torchOn ? BRAND.orange : BRAND.white}
              borderColor={torchOn ? BRAND.orange : BRAND.white}
            >
              <FlashIcon color={torchOn ? BRAND.white : BRAND.black} />
            </RoundTopButton>
            <RoundTopButton
              onPress={() => {
                /* Help placeholder — same as ReceiptScanModal */
              }}
              accessibilityLabel="Scanner help"
            >
              <Info size={16} color={BRAND.black} strokeWidth={2.2} />
            </RoundTopButton>
          </View>
        </View>

        {/* Bottom controls: gallery + capture */}
        <View
          style={[
            styles.bottomControls,
            { bottom: insets.bottom + 70 },
          ]}
        >
          <TouchableOpacity
            style={styles.galleryButton}
            onPress={() => void pickFromGallery()}
            accessibilityLabel="Choose from gallery"
          >
            <FileImage color={BRAND.white} size={22} />
          </TouchableOpacity>

          <CaptureButton onPress={onCapturePress} />
        </View>

        {/* Hint pill (uses the same idleness bar as ReceiptScanModal) */}
        <StatusBarPill active={false} storeName={storeName} />

        {/* Inline permission error banner (orange-tinted) */}
        {scanResult?.kind === "error" ? (
          <View
            style={[
              styles.errorBanner,
              {
                top: insets.top + 70,
                left: 22,
                right: 22,
              },
            ]}
          >
            <View style={styles.errorBannerIconWrap}>
              <AlertTriangle size={20} color={BRAND.orange} strokeWidth={2.2} />
            </View>
            <Text style={styles.errorBannerText} numberOfLines={3}>
              {scanResult.message || scanResult.title}
            </Text>
          </View>
        ) : null}
        <Toast
          visible={promoToast.visible}
          message={promoToast.message}
          type={promoToast.type}
          onHide={() => setPromoToast((p) => ({ ...p, visible: false }))}
        />
      </View>
    );
  }

  /* ── PREVIEW / PROCESSING / DONE / ERROR — captured image + sticky
       action bar with a modal that floats over the receipt (dimmed
       backdrop) instead of replacing the screen. The modal slot is
       one of: processing sheet, success popup, or error popup. ── */
  if (asset && (step === "preview" || step === "processing" || step === "done")) {
    const isModalOpen =
      step === "processing" ||
      step === "done" ||
      scanResult?.kind === "error";
    const modalKind: "processing" | "success" | "error" | null = isModalOpen
      ? step === "processing"
        ? "processing"
        : step === "done"
          ? "success"
          : "error"
      : null;
    return (
      <View style={styles.previewContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View
          style={[
            styles.previewHeader,
            { paddingTop: insets.top + 8 },
            /* Keep the header above the modal so the back button stays
               visible and tappable even when the processing/done/error
               sheet is open. The header gets a subtle dim (not full
               opacity drop) so the user can still read "Preview Scan"
               and tap back to dismiss the modal. */
            styles.previewHeaderElevated,
            isModalOpen && styles.previewHeaderDimmed,
          ]}
        >
          <TouchableOpacity
            onPress={handlePreviewBack}
            style={styles.previewBackBtn}
            accessibilityRole="button"
            accessibilityLabel="Back to camera"
            hitSlop={8}
          >
            <ArrowLeft size={22} color={BRAND.text} strokeWidth={2.4} />
          </TouchableOpacity>
          <Text style={styles.previewHeaderTitle}>Preview Scan</Text>
          <TouchableOpacity
            onPress={goClose}
            style={styles.previewCloseBtn}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
            disabled={uploading}
          >
            <X size={20} color={uploading ? BRAND.textSubtle : BRAND.textMuted} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        {/* Centered image area — fills available space so the image is visually centered */}
        <View style={styles.previewCenterArea}>
          <View style={[styles.previewFrame, isModalOpen && styles.previewFrameDimmed]}>
            <Image source={{ uri: asset.uri }} style={styles.previewImage} resizeMode="contain" />
          </View>
          {!isModalOpen ? (
            <View style={styles.previewMetaRow}>
              <View style={styles.previewMetaDot} />
              <Text style={styles.previewMetaText}>
                {storeName ? `Looks good, ${storeName}?` : "Looks good?"}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Action bar — only when no modal is open */}
        {!isModalOpen ? (
          <View style={[styles.previewActions, { paddingBottom: insets.bottom + 16 }]}>
            <TouchableOpacity
              style={styles.ghostBtn}
              onPress={onRetake}
              disabled={uploading}
              activeOpacity={0.85}
            >
              <Text style={styles.ghostLabel}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.submitBtnWrap}
              onPress={() => void processReceipt()}
              disabled={uploading}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={[BRAND.orange, BRAND.orangeAlt]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitBtn}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color={BRAND.white} />
                ) : (
                  <>
                    <Send size={15} color={BRAND.white} strokeWidth={2.3} />
                    <Text style={styles.submitLabel}>Submit Receipt</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Floating modal layer — processing sheet, success popup, or
           error popup. The modal brings its own bottom sheet, but we
           also render a blur+dim backdrop inside this layer so the
           captured receipt truly looks "blurred behind glass" while
           the sheet slides up from the bottom. The top bar stays
           visible above the backdrop (see previewHeaderElevated). */}
        {modalKind ? (
          <View style={styles.previewModalLayer} pointerEvents="box-none">
            <View style={styles.previewModalBackdrop} pointerEvents="none">
              <BlurView
                intensity={28}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
              <View
                style={[
                  StyleSheet.absoluteFill,
                  styles.previewModalBackdropTint,
                ]}
                pointerEvents="none"
              />
            </View>
            {modalKind === "processing" ? (
              <ProcessingScreen
                phase={phase}
                elapsedSeconds={elapsedSeconds}
                onCancel={handleCancelScan}
              />
            ) : modalKind === "success" ? (
              <SuccessScreen
                result={scanResult!}
                storeName={storeName}
                onViewStreak={goBackToStreak}
                onScanAnother={onRetake}
              />
            ) : (
              <ErrorScreen
                result={scanResult!}
                onRetry={onRetake}
                onBack={goBackToStreak}
              />
            )}
          </View>
        ) : null}
        <Toast
          visible={promoToast.visible}
          message={promoToast.message}
          type={promoToast.type}
          onHide={() => setPromoToast((p) => ({ ...p, visible: false }))}
        />
      </View>
    );
  }

  /* ── PROCESSING / DONE / ERROR — handled inside the Preview branch
       so the modal floats over the captured receipt (dimmed backdrop).
       No standalone route here. ── */

  /* Fallback — should not normally be reached */
  return (
    <View style={styles.centred}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <ActivityIndicator size="large" color={BRAND.orange} />
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
   STYLES
═══════════════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  /* ── Shared ── */
  centred: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BRAND.white,
  },
  loadText: {
    marginTop: 14,
    color: BRAND.textMuted,
    fontSize: 14,
    fontWeight: "600",
  },

  /* ── Permission ── */
  permScreen: { flex: 1, backgroundColor: BRAND.white },
  permHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 52 : 36,
    paddingBottom: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  permBackBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: BRAND.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  permHeaderTitle: {
    flex: 1,
    textAlign: "center",
    color: BRAND.text,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  permBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  permIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: BRAND.orangeSoft,
    borderWidth: 1.5,
    borderColor: BRAND.orangeSoftBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  permTitle: {
    color: BRAND.text,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  permText: {
    color: BRAND.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    fontWeight: "500",
  },
  permBtn: {
    marginTop: 8,
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: BRAND.orange,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  permBtnInner: {
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  permBtnText: {
    color: BRAND.white,
    fontSize: 15,
    fontWeight: "800",
  },

  /* ── Camera (pick) ── */
  cameraRoot: { flex: 1, backgroundColor: BRAND.black },
  overlayTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 130,
    backgroundColor: "rgba(0,0,0,0.48)",
    zIndex: 2,
  },
  overlaySideLeft: {
    position: "absolute",
    top: 130,
    left: 0,
    width: 14,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.32)",
    zIndex: 2,
  },
  overlaySideRight: {
    position: "absolute",
    top: 130,
    right: 0,
    width: 15,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.32)",
    zIndex: 2,
  },
  topControls: {
    position: "absolute",
    left: 22,
    right: 22,
    zIndex: 3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topRightGroup: {
    flexDirection: "row",
    gap: 10,
  },
  bottomControls: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 40,
    zIndex: 3,
  },
  galleryButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  errorBanner: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#FFFBEB",
    borderRadius: 14,
    padding: 14,
    zIndex: 4,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  errorBannerIconWrap: { marginTop: 1 },
  errorBannerText: {
    flex: 1,
    color: "#92400E",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
  },

  /* ── Preview ── */
  previewContainer: {
    flex: 1,
    backgroundColor: BRAND.white,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  previewHeaderTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 17,
    fontWeight: "700",
    color: BRAND.text,
    letterSpacing: -0.2,
  },
  previewBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  previewCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  previewCenterArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  previewFrame: {
    width: "100%",
    aspectRatio: 3 / 4,
    maxHeight: 520,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: BRAND.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  previewMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
  },
  previewMetaDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BRAND.orange,
  },
  previewMetaText: {
    fontFamily: FIGMA_FONT.medium,
    fontSize: 13,
    color: "#475569",
    fontWeight: "500",
  },
  previewActions: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
    backgroundColor: BRAND.white,
    borderTopWidth: 1,
    borderTopColor: BRAND.surfaceMuted,
  },
  ghostBtn: {
    flex: 1,
    height: 54,
    borderRadius: 13,
    backgroundColor: BRAND.white,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  ghostLabel: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 15,
    fontWeight: "700",
    color: "#475569",
  },
  submitBtnWrap: {
    flex: 1.5,
    borderRadius: 13,
    overflow: "hidden",
    shadowColor: BRAND.orange,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  submitBtn: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  submitLabel: {
    color: BRAND.white,
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 15,
    fontWeight: "800",
  },
  previewErrorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#FFFBEB",
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  previewErrorText: {
    flex: 1,
    color: "#92400E",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
  },

  /* ── Modal layer that floats over the preview when
     processing/done. The dim/blur effect is provided by the
     modal's own overlay (processingStyles.overlay / successStyles.overlay)
     so the captured receipt looks dimmed behind it. ── */
  previewModalLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    elevation: 100,
  },
  /* Backdrop inside the modal layer — real BlurView + dark tint that
     sits BEHIND the sheet so the captured receipt looks "blurred
     behind glass" while the modal sheet animates up from the bottom. */
  previewModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  previewModalBackdropTint: {
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  /* Lift the preview header above the modal so the back button stays
     visible and tappable even while the modal is open (per Issue 2).
     We use a zIndex higher than the modal's own overlay (which is at
     zIndex 200 in successStyles/errorStyles) so the back button
     always sits on top. */
  previewHeaderElevated: {
    zIndex: 300,
    elevation: 300,
  },
  previewHeaderDimmed: {
    opacity: 0.85,
  },
  previewFrameDimmed: {
    opacity: 0.55,
  },

  /* ── Processing + done + error containers ── */
  processingContainer: { flex: 1, backgroundColor: BRAND.white },
  doneContainer: { flex: 1, backgroundColor: BRAND.white },
  errorContainer: { flex: 1, backgroundColor: BRAND.white },
});
