import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { CameraView, useCameraPermissions } from "expo-camera";
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  ArrowLeft,
  Coffee,
  ImageOff,
  ScanLine,
  Send,
  Sparkles,
  Store,
  X,
  XCircle,
  Flame,
  Info,
  RotateCcw,
} from "lucide-react-native";

import { streakService } from "../../services";

const { width: SW, height: SH } = Dimensions.get("window");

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

/* ─── Error resolver ─── */
function getFriendlyError(
  rejectionReason?: string,
  fallbackMessage?: string
): Omit<ScanResultState, "kind"> {
  switch (rejectionReason) {
    case "STORE_MISMATCH":
      return {
        errorType: "store",
        title: "Wrong Store",
        message: fallbackMessage || "This receipt is from a different store.",
        helperText:
          "Make sure you're scanning a receipt from the store you selected.",
      };
    case "DATE_MISMATCH":
      return {
        errorType: "date",
        title: "Wrong Date",
        message: fallbackMessage || "This receipt is from a different day.",
        helperText: "Only today's receipts count toward your streak.",
      };
    case "DATE_NOT_FOUND":
      return {
        errorType: "date",
        title: "Date Not Found",
        message: "We couldn't read the date on this receipt.",
        helperText:
          "Ensure the full receipt — including the printed date — is visible.",
      };
    case "COFFEE_NOT_FOUND":
      return {
        errorType: "coffee",
        title: "No Coffee Found",
        message: "We couldn't find a coffee or tea item on this receipt.",
        helperText: "Make sure your coffee purchase is clearly visible.",
      };
    case "ALREADY_SCANNED_TODAY":
      return {
        errorType: "duplicate",
        title: "Already Scanned",
        message: "You've already scanned a receipt for this store today.",
        helperText: "Come back tomorrow to continue your streak.",
      };
    case "DUPLICATE_RECEIPT":
      return {
        errorType: "duplicate",
        title: "Receipt Already Used",
        message: "This receipt has already been used for Coffee Streak.",
        helperText: "Each receipt can only be used once.",
      };
    case "STORE_NOT_PARTNER":
      return {
        errorType: "store",
        title: "Not a Partner Store",
        message: "This store isn't part of the Coffee Streak program.",
        helperText: "Look for stores with the Coffee Streak badge in the app.",
      };
    case "LOW_IMAGE_QUALITY":
      return {
        errorType: "image",
        title: "Image Too Blurry",
        message: "We couldn't read the receipt clearly.",
        helperText:
          "Try in better lighting and hold your phone steady.",
      };
    case "AI_FAILED":
      return {
        errorType: "image",
        title: "Receipt Unreadable",
        message: "We couldn't process this receipt image.",
        helperText:
          "Make sure the full receipt is flat, well-lit, and in frame.",
      };
    default:
      return {
        errorType: "generic",
        title: "Scan Failed",
        message: fallbackMessage || "Something went wrong. Please try again.",
        helperText: "A clearer photo usually does the trick.",
      };
  }
}

function getTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/* ─── Error accent colour map ─── */
const ERROR_ACCENTS: Record<string, { bg: string; border: string; icon: string; label: string }> = {
  store: { bg: "#FFF1F2", border: "#FECDD3", icon: "#E11D48", label: "#BE123C" },
  date: { bg: "#FFFBEB", border: "#FDE68A", icon: "#D97706", label: "#B45309" },
  coffee: { bg: "#FFF7ED", border: "#FED7AA", icon: "#EA580C", label: "#C2410C" },
  image: { bg: "#F5F3FF", border: "#DDD6FE", icon: "#7C3AED", label: "#6D28D9" },
  duplicate: { bg: "#EFF6FF", border: "#BFDBFE", icon: "#2563EB", label: "#1D4ED8" },
  generic: { bg: "#F8FAFC", border: "#E2E8F0", icon: "#64748B", label: "#475569" },
};

function getErrorAccent(type?: string) {
  return ERROR_ACCENTS[type || "generic"] || ERROR_ACCENTS.generic;
}

/* ─── Processing steps config (simplified to 3 steps) ─── */
const PROCESSING_STEPS: { phase: ProcessingPhase; label: string; sublabel: string }[] = [
  { phase: "uploading", label: "Uploading receipt", sublabel: "Sending your photo…" },
  { phase: "reading", label: "Analyzing receipt", sublabel: "Reading text & items…" },
  { phase: "finalising", label: "Confirming details", sublabel: "Almost done…" },
];

/* ─── Corner bracket ─── */
function CornerBracket({
  pos,
}: {
  pos: "tl" | "tr" | "bl" | "br";
}) {
  const opacity = useRef(new Animated.Value(0.6)).current;
  const glowOpacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.6, duration: 1000, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowOpacity, { toValue: 0.9, duration: 1400, useNativeDriver: false }),
        Animated.timing(glowOpacity, { toValue: 0.4, duration: 1400, useNativeDriver: false }),
      ]),
      { iterations: -1 }
    ).start();
  }, []);

  const posStyle = {
    tl: { top: -2, left: -2, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 20 },
    tr: { top: -2, right: -2, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 20 },
    bl: { bottom: -2, left: -2, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 20 },
    br: { bottom: -2, right: -2, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 20 },
  }[pos];

  return (
    <>
      {/* Glow layer */}
      <Animated.View
        style={[
          styles.corner,
          posStyle as any,
          { borderColor: "#22C55E", shadowColor: "#22C55E", shadowOpacity: glowOpacity, shadowRadius: 12, opacity: 1 },
        ]}
      />
      {/* Main bracket */}
      <Animated.View
        style={[
          styles.corner,
          posStyle as any,
          { borderColor: "#22C55E", opacity },
        ]}
      />
    </>
  );
}

/* ─── Processing step row ─── */
function ProcessingStepRow({
  label,
  sublabel,
  status,
  index,
}: {
  label: string;
  sublabel: string;
  status: "pending" | "active" | "done";
  index: number;
}) {
  const slideX = useRef(new Animated.Value(12)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideX, {
        toValue: 0,
        duration: 340,
        delay: index * 60,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 340,
        delay: index * 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    if (status === "done") {
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }).start();
    }
  }, [status]);

  const isDone = status === "done";
  const isActive = status === "active";

  return (
    <Animated.View
      style={[
        styles.stepRow,
        { opacity, transform: [{ translateX: slideX }] },
        isActive && styles.stepRowActive,
      ]}
    >
      {/* State indicator */}
      <View
        style={[
          styles.stepDot,
          isDone && styles.stepDotDone,
          isActive && styles.stepDotActive,
        ]}
      >
        {isDone ? (
          <Animated.View style={{ transform: [{ scale: checkScale }] }}>
            <CheckCircle2 size={14} color="#FFF" strokeWidth={2.5} />
          </Animated.View>
        ) : isActive ? (
          <ActivityIndicator size="small" color="#16A34A" />
        ) : null}
      </View>

      {/* Text */}
      <View style={styles.stepText}>
        <Text
          style={[
            styles.stepLabel,
            isDone && styles.stepLabelDone,
            isActive && styles.stepLabelActive,
          ]}
        >
          {label}
        </Text>
        {isActive && (
          <Text style={styles.stepSublabel}>{sublabel}</Text>
        )}
      </View>
    </Animated.View>
  );
}

/* ─── Processing screen ─── */
function ProcessingScreen({
  phase,
  onCancel,
  elapsedSeconds = 0,
}: {
  phase: ProcessingPhase;
  onCancel?: () => void;
  elapsedSeconds?: number;
}) {
  const bgOpacity = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(24)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  const orbScale = useRef(new Animated.Value(1)).current;
  const orbOpacity = useRef(new Animated.Value(0.5)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;
  const iconRotateReverse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(bgOpacity, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.timing(cardY, {
        toValue: 0,
        duration: 420,
        delay: 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 420,
        delay: 80,
        useNativeDriver: true,
      }),
    ]).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(orbScale, {
            toValue: 1.35,
            duration: 1100,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(orbOpacity, {
            toValue: 0.15,
            duration: 1100,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(orbScale, {
            toValue: 1,
            duration: 1100,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(orbOpacity, {
            toValue: 0.5,
            duration: 1100,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    const spin = Animated.loop(
      Animated.timing(iconRotate, {
        toValue: 1,
        duration: 5000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const spinReverse = Animated.loop(
      Animated.timing(iconRotateReverse, {
        toValue: 1,
        duration: 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    pulse.start();
    spin.start();
    spinReverse.start();
    return () => {
      pulse.stop();
      spin.stop();
      spinReverse.stop();
    };
  }, []);

  const currentIndex = PROCESSING_STEPS.findIndex((s) => s.phase === phase);

  const rotate = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const rotateReverse = iconRotateReverse.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "-360deg"],
  });

  return (
    <Animated.View style={[styles.processingOverlay, { opacity: bgOpacity }]}>
      <Animated.View
        style={[
          styles.processingCard,
          { transform: [{ translateY: cardY }], opacity: cardOpacity },
        ]}
      >
        {/* Spinner icon */}
        <View style={styles.processingIconArea}>
          <Animated.View
            style={[
              styles.processingOrb,
              { transform: [{ scale: orbScale }], opacity: orbOpacity },
            ]}
          />

          {/* Single rotating ring */}
          <Animated.View
            style={[
              styles.processingIconRing,
              { transform: [{ rotate }] },
            ]}
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <View
                key={`dot-${i}`}
                style={[
                  styles.ringDot,
                  {
                    transform: [
                      { rotate: `${i * 45}deg` },
                      { translateY: -38 },
                    ],
                  },
                ]}
              />
            ))}
          </Animated.View>

          <View style={styles.processingIconCenter}>
            <ScanLine size={26} color="#16A34A" strokeWidth={2.2} />
          </View>
        </View>

        <Text style={styles.processingTitle}>Processing…</Text>
        <Text style={styles.processingSubtitle}>
          {elapsedSeconds > 0
            ? `Working for ${elapsedSeconds}s — usually finishes in under 8s`
            : "This will take a few seconds"}
        </Text>

        {/* Simplified 3-step indicator */}
        <View style={styles.processingSteps}>
          {PROCESSING_STEPS.map((step, i) => {
            const status =
              i < currentIndex
                ? "done"
                : i === currentIndex
                  ? "active"
                  : "pending";
            return (
              <ProcessingStepRow
                key={step.phase}
                label={step.label}
                sublabel={step.sublabel}
                status={status}
                index={i}
              />
            );
          })}
        </View>

        {/* Cancel escape hatch — only shown after a few seconds of waiting */}
        {onCancel && elapsedSeconds >= 4 ? (
          <TouchableOpacity
            style={styles.processingCancelBtn}
            onPress={onCancel}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Cancel scan"
          >
            <X size={13} color="#64748B" strokeWidth={2.2} />
            <Text style={styles.processingCancelText}>Cancel scan</Text>
          </TouchableOpacity>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}


/* ─── Success screen (popup overlay) ─── */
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
  const bgOp = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(40)).current;
  const cardOp = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  const day = result.dayNumber ?? 0;
  const remaining = Math.max(0, 7 - day);

  useEffect(() => {
    // Background fade
    Animated.timing(bgOp, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();

    // Card slide up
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

    // Check icon bounce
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
    <Animated.View style={[styles.popupOverlay, { opacity: bgOp }]}>
      <Animated.View
        style={[
          styles.popupCard,
          {
            transform: [{ translateY: cardY }],
            opacity: cardOp,
          },
        ]}
      >
        {/* Check icon */}
        <Animated.View
          style={[
            styles.popupSuccessCircle,
            { transform: [{ scale: checkScale }] },
          ]}
        >
          <CheckCircle2 size={32} color="#166534" strokeWidth={2} />
        </Animated.View>

        {/* Title + message */}
        <Text style={styles.popupTitle}>Receipt Counted</Text>
        <Text style={styles.popupMessage}>{result.message}</Text>

        {/* Streak progress inline */}
        {result.dayNumber != null && (
          <View style={styles.popupStreakRow}>
            <View style={styles.popupStreakHeader}>
              <Flame size={14} color="#EA580C" strokeWidth={2.2} fill="#F97316" />
              <Text style={styles.popupStreakTitle}>Day {day} of 7</Text>
            </View>
            <View style={styles.popupStreakDots}>
              {Array.from({ length: 7 }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.popupStreakDot,
                    { backgroundColor: i < day ? "#F97316" : "rgba(249,115,22,0.15)" },
                  ]}
                />
              ))}
            </View>
            <Text style={styles.popupStreakFooter}>
              {remaining > 0
                ? `${remaining} more ${remaining === 1 ? "day" : "days"} to go`
                : "Streak complete! Claim reward"}
            </Text>
          </View>
        )}

        {/* Store chip */}
        {storeName && (
          <View style={styles.popupStoreChip}>
            <Coffee size={12} color="#166534" strokeWidth={2} />
            <Text style={styles.popupStoreChipText}>{storeName}</Text>
          </View>
        )}

        {/* Extracted data chip — confirms to the user what the AI read */}
        {result.extractedData &&
        (result.extractedData.storeName ||
          result.extractedData.receiptDate ||
          result.extractedData.itemsCount) ? (
          <View style={styles.popupExtractedRow}>
            <Sparkles size={12} color="#15803D" strokeWidth={2.2} />
            <Text style={styles.popupExtractedText} numberOfLines={1}>
              {[
                result.extractedData.storeName && result.extractedData.storeName,
                result.extractedData.receiptDate && result.extractedData.receiptDate,
                typeof result.extractedData.itemsCount === "number" &&
                  `${result.extractedData.itemsCount} item${
                    result.extractedData.itemsCount === 1 ? "" : "s"
                  }`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
        ) : null}

        {/* Buttons */}
        <View style={styles.popupActions}>
          <TouchableOpacity
            style={styles.popupPrimaryBtn}
            onPress={onViewStreak}
            activeOpacity={0.82}
          >
            <Flame size={15} color="#FFF" strokeWidth={2.2} fill="#FFF" />
            <Text style={styles.popupPrimaryBtnText}>View My Streak</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.popupSecondaryBtn}
            onPress={onScanAnother}
            activeOpacity={0.75}
          >
            <RotateCcw size={14} color="#64748B" strokeWidth={2.2} />
            <Text style={styles.popupSecondaryBtnText}>Scan another</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

/* ─── Error Helper Functions ─── */
function getErrorCTALabel(type?: string): { label: string; icon: string } {
  switch (type) {
    case "store":
    case "date":
    case "duplicate":
      return { label: "Back to Streak", icon: "back" };
    case "coffee":
    case "image":
    case "generic":
    default:
      return { label: "Retake Photo", icon: "camera" };
  }
}

/* ─── Error screen (popup overlay) ─── */
function ErrorScreen({
  result,
  onRetry,
  onBack,
}: {
  result: ScanResultState;
  onRetry: () => void;
  onBack: () => void;
}) {
  const bgOp = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(40)).current;
  const cardOp = useRef(new Animated.Value(0)).current;
  const shakeX = useRef(new Animated.Value(0)).current;

  const accent = getErrorAccent(result.errorType);

  useEffect(() => {
    // Background fade
    Animated.timing(bgOp, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();

    // Card slide up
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

    // Subtle shake after entry
    Animated.sequence([
      Animated.delay(350),
      Animated.timing(shakeX, { toValue: -5, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 5, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -3, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  /* Error type → icon */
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
      case "store": return <Store     {...p} />;
      case "date": return <Calendar  {...p} />;
      case "coffee": return <Coffee    {...p} />;
      case "image": return <ImageOff  {...p} />;
      case "duplicate": return <XCircle   {...p} />;
      default: return <AlertTriangle {...p} />;
    }
  };

  const ctaConfig = getErrorCTALabel(result.errorType);

  return (
    <Animated.View style={[styles.popupOverlay, { opacity: bgOp }]}>
      <Animated.View
        style={[
          styles.popupCard,
          {
            transform: [{ translateY: cardY }, { translateX: shakeX }],
            opacity: cardOp,
          },
        ]}
      >
        {/* Icon */}
        <View
          style={[
            styles.popupIconCircle,
            { backgroundColor: accent.bg, borderColor: accent.border },
          ]}
        >
          <ErrorIcon type={result.errorType} size={28} color={accent.icon} />
        </View>

        {/* Title + message */}
        <Text style={styles.popupTitle}>{result.title}</Text>
        <Text style={styles.popupMessage}>{result.message}</Text>

        {/* Helper hint */}
        {result.helperText && (
          <View style={[styles.popupHint, { backgroundColor: accent.bg, borderColor: accent.border }]}>
            <Info size={13} color={accent.label} strokeWidth={2.2} />
            <Text style={[styles.popupHintText, { color: accent.label }]}>{result.helperText}</Text>
          </View>
        )}

        {/* Buttons */}
        <View style={styles.popupActions}>
          <TouchableOpacity
            style={styles.popupPrimaryBtn}
            onPress={ctaConfig.icon === "camera" ? onRetry : onBack}
            activeOpacity={0.82}
          >
            {ctaConfig.icon === "camera" ? (
              <RotateCcw size={15} color="#FFF" strokeWidth={2.5} />
            ) : (
              <ArrowLeft size={15} color="#FFF" strokeWidth={2.5} />
            )}
            <Text style={styles.popupPrimaryBtnText}>{ctaConfig.label}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.popupSecondaryBtn}
            onPress={ctaConfig.icon === "camera" ? onBack : onRetry}
            activeOpacity={0.75}
          >
            {ctaConfig.icon === "camera" ? (
              <ArrowLeft size={14} color="#64748B" strokeWidth={2.2} />
            ) : (
              <RotateCcw size={14} color="#64748B" strokeWidth={2.2} />
            )}
            <Text style={styles.popupSecondaryBtnText}>
              {ctaConfig.icon === "camera" ? "Back to Streak" : "Retake Photo"}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

/* ─── Quality Indicators Component ─── */
function QualityIndicators() {
  const tile0Op = useRef(new Animated.Value(0)).current;
  const tile0Y = useRef(new Animated.Value(8)).current;
  const tile1Op = useRef(new Animated.Value(0)).current;
  const tile1Y = useRef(new Animated.Value(8)).current;
  const tile2Op = useRef(new Animated.Value(0)).current;
  const tile2Y = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    Animated.stagger(80, [
      Animated.parallel([
        Animated.timing(tile0Op, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(tile0Y, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(tile1Op, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(tile1Y, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(tile2Op, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(tile2Y, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const TileComponent = ({
    icon: Icon,
    label,
    opValue,
    yValue
  }: {
    icon: React.ComponentType<any>;
    label: string;
    opValue: Animated.Value;
    yValue: Animated.Value;
  }) => (
    <Animated.View
      style={[
        styles.qualityTile,
        {
          opacity: opValue,
          transform: [{ translateY: yValue }],
        },
      ]}
    >
      <View style={styles.qualityTileIcon}>
        <Icon size={16} color="#4ADE80" strokeWidth={2.2} />
      </View>
      <Text style={styles.qualityTileLabel}>{label}</Text>
      <View style={styles.qualityDot} />
    </Animated.View>
  );

  return (
    <View style={styles.qualityIndicators}>
      <TileComponent icon={Store} label="Store Name" opValue={tile0Op} yValue={tile0Y} />
      <TileComponent icon={Calendar} label="Today's Date" opValue={tile1Op} yValue={tile1Y} />
      <TileComponent icon={Coffee} label="Coffee Item" opValue={tile2Op} yValue={tile2Y} />
    </View>
  );
}

/* ─── Preview screen ─── */
function PreviewScreen({
  uri,
  onRetake,
  onSubmit,
  uploading,
}: {
  uri: string;
  onRetake: () => void;
  onSubmit: () => void;
  uploading: boolean;
}) {
  const entryY = useRef(new Animated.Value(24)).current;
  const entryOp = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(entryY, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(entryOp, { toValue: 1, duration: 380, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.previewScreen,
        { transform: [{ translateY: entryY }], opacity: entryOp },
      ]}
    >
      {/* Full-bleed Image */}
      <View style={styles.previewImageWrap}>
        <Image
          source={{ uri }}
          style={styles.previewImage}
          resizeMode="cover"
        />
        <View style={styles.previewImageOverlay} />
      </View>

      {/* Bottom Sheet Overlay */}
      <View style={styles.previewBottomSheet}>
        <View style={styles.dragIndicator} />

        {/* Quality Indicators */}
        <QualityIndicators />

        {/* Buttons */}
        <View style={styles.previewActions}>
          <TouchableOpacity
            style={styles.retakeBtn}
            onPress={onRetake}
            disabled={uploading}
            activeOpacity={0.75}
          >
            <RotateCcw size={16} color="#FFF" strokeWidth={2.3} />
            <Text style={styles.retakeBtnText}>Retake</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.submitBtn, uploading && styles.btnDisabled]}
            onPress={onSubmit}
            disabled={uploading}
            activeOpacity={0.82}
          >
            {uploading ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <>
                <Send size={15} color="#FFF" strokeWidth={2.3} />
                <Text style={styles.submitBtnText}>Submit</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

/* ═══════════════════════════════════════════════
   MAIN SCREEN
═══════════════════════════════════════════════ */
export default function ScanReceiptScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const storeId = route?.params?.storeId;
  const storeName = route?.params?.storeName;

  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [phase, setPhase] = useState<ProcessingPhase>("idle");
  const [scanResult, setScanResult] = useState<ScanResultState | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const uploadStartedAtRef = useRef<number | null>(null);
  const cancelRequestRef = useRef(false);

  const cameraRef = useRef<any>(null);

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
          Math.floor((Date.now() - uploadStartedAtRef.current) / 1000)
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
  }, [cancelled]);

  const goBackToStreak = useCallback(() => {
    navigation.replace("coffee-streak", {
      storeId,
      storeName,
      refreshToken: Date.now(),
    });
  }, [navigation, storeId, storeName]);

  /* ── Camera state ── */
  const captureBtnScale = useRef(new Animated.Value(1)).current;

  const handleCapture = async () => {
    try {
      setScanResult(null);
      const result = await cameraRef.current?.takePictureAsync({
        quality: 0.82,
        skipProcessing: false,
      });
      if (result?.uri) setPhotoUri(result.uri);
    } catch (err: any) {
      setScanResult({
        kind: "error",
        ...getFriendlyError(undefined, "Camera failed. Please try again."),
      });
    }
  };

  const handleSubmit = async () => {
    if (!photoUri || !storeId) return;
    setUploading(true);
    setCancelled(false);
    cancelRequestRef.current = false;
    setScanResult(null);
    try {
      const response = await streakService.scanReceipt(
        storeId,
        { uri: photoUri, name: `receipt-${Date.now()}.jpg`, type: "image/jpeg" },
        getTimezone()
      );
      if (cancelRequestRef.current) return;
      if (response.success) {
        const isComplete = response.streakCompleted === true;
        const extracted = (response as any).extractedData as
          | { storeName?: string; receiptDate?: string; itemsCount?: number; totalAmount?: number }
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
      } else {
        const f = getFriendlyError(response.rejectionReason, response.message);
        setScanResult({ kind: "error", ...f });
      }
    } catch (err: any) {
      if (cancelRequestRef.current) return;
      const reason = err?.response?.data?.rejectionReason;
      const message = err?.response?.data?.message || err?.message;
      // Map axios timeout / abort to a friendly retry-able error
      if (
        err?.code === "ECONNABORTED" ||
        err?.message?.toLowerCase().includes("timeout")
      ) {
        setScanResult({
          kind: "error",
          errorType: "image",
          title: "Scan Took Too Long",
          message: "The receipt analysis took longer than expected.",
          helperText:
            "Check your connection and try again. If it keeps failing, try a clearer photo.",
        });
        return;
      }
      const f = getFriendlyError(reason, message);
      setScanResult({ kind: "error", ...f });
    } finally {
      if (!cancelRequestRef.current) {
        setUploading(false);
      }
    }
  };

  /* ── Permission loading ── */
  if (permission === null) {
    return (
      <View style={styles.centred}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <ActivityIndicator size="large" color="#166534" />
        <Text style={styles.loadText}>Checking camera permission…</Text>
      </View>
    );
  }

  /* ── Permission denied ── */
  if (!permission.granted) {
    return (
      <View style={styles.permScreen}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={styles.permHeader}>
          <TouchableOpacity style={styles.headerBack} onPress={() => navigation.goBack()}>
            <ArrowLeft size={22} color="#FFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.permHeaderTitle}>Scan Receipt</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={styles.permBody}>
          <View style={styles.permIconWrap}>
            <Camera size={32} color="#166534" strokeWidth={1.8} />
          </View>
          <Text style={styles.permTitle}>Camera access needed</Text>
          <Text style={styles.permText}>
            To scan your receipt for {storeName || "this store"}, we need camera
            access.
          </Text>
          <TouchableOpacity style={styles.permBtn} onPress={requestPermission} activeOpacity={0.82}>
            <Text style={styles.permBtnText}>Grant Camera Access</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  /* ── Shared header ── */
  const Header = () => (
    <View style={styles.header}>
      <TouchableOpacity style={styles.headerBack} onPress={() => navigation.goBack()} activeOpacity={0.7}>
        <ArrowLeft size={22} color="#FFF" strokeWidth={2.5} />
      </TouchableOpacity>
      <View style={styles.headerMid}>
        <Text style={styles.headerTitle}>Scan Receipt</Text>
        {storeName ? (
          <Text style={styles.headerSub} numberOfLines={1}>{storeName}</Text>
        ) : null}
      </View>
      <View style={{ width: 44 }} />
    </View>
  );

  /* ── Preview / Result state (overlays on preview) ── */
  if (photoUri) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <Header />
        <PreviewScreen
          uri={photoUri}
          onRetake={() => setPhotoUri(null)}
          onSubmit={handleSubmit}
          uploading={uploading}
        />
        {uploading && !scanResult && (
          <ProcessingScreen
            phase={phase}
            elapsedSeconds={elapsedSeconds}
            onCancel={handleCancelScan}
          />
        )}
        {scanResult?.kind === "success" && (
          <SuccessScreen
            result={scanResult}
            storeName={storeName}
            onViewStreak={goBackToStreak}
            onScanAnother={() => {
              setScanResult(null);
              setPhotoUri(null);
            }}
          />
        )}
        {scanResult?.kind === "error" && (
          <ErrorScreen
            result={scanResult}
            onRetry={() => {
              setScanResult(null);
              setPhotoUri(null);
            }}
            onBack={goBackToStreak}
          />
        )}
      </View>
    );
  }

  const onCapturePressIn = () => {
    Animated.spring(captureBtnScale, {
      toValue: 0.92,
      useNativeDriver: true,
      friction: 8,
      tension: 100,
    }).start();
  };

  const onCapturePressOut = () => {
    Animated.spring(captureBtnScale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 6,
      tension: 200,
    }).start();
  };

  return (
    <View style={styles.cameraRoot}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />

      {/* Vignette overlay - 4 directional panels */}
      <View style={styles.vignetteTop} />
      <View style={styles.vignetteBottom} />
      <View style={styles.vignetteLeft} />
      <View style={styles.vignetteRight} />

      {/* Header */}
      <View style={styles.cameraHeader}>
        <TouchableOpacity style={styles.headerBack} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <ArrowLeft size={22} color="#FFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <View style={styles.headerMid}>
          <Text style={styles.headerTitle}>Scan Receipt</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      {/* Store Pill */}
      {storeName && (
        <Animated.View style={[styles.storePill]}>
          <Coffee size={13} color="#4ADE80" strokeWidth={2.5} />
          <Text style={styles.storePillText} numberOfLines={1}>{storeName}</Text>
        </Animated.View>
      )}

      {/* Hint */}
      <View style={styles.cameraHint}>
        <ScanLine size={14} color="rgba(255,255,255,0.75)" strokeWidth={2} />
        <Text style={styles.cameraHintText}>
          Align receipt within the frame
        </Text>
      </View>

      {/* Scan frame */}
      <View style={styles.frameWrap} pointerEvents="none">
        <View style={styles.frame}>
          <CornerBracket pos="tl" />
          <CornerBracket pos="tr" />
          <CornerBracket pos="bl" />
          <CornerBracket pos="br" />
        </View>
      </View>

      {/* Capture bar */}
      <View style={styles.captureBar}>
        <TouchableOpacity
          style={styles.captureBtnContainer}
          onPressIn={onCapturePressIn}
          onPressOut={onCapturePressOut}
          onPress={handleCapture}
          activeOpacity={0.85}
        >
          <Animated.View
            style={[
              styles.captureBtn,
              { transform: [{ scale: captureBtnScale }] },
            ]}
          >
            <View style={styles.captureBtnInner} />
          </Animated.View>
        </TouchableOpacity>

        <Text style={styles.captureLabel}>Tap to capture</Text>
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════
   STYLES
═══════════════════════════════════════════════ */
const FRAME_W = SW - 40;
const FRAME_H = FRAME_W * 1.38;

const styles = StyleSheet.create({
  /* ── Shared ── */
  root: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  centred: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },
  loadText: {
    marginTop: 14,
    color: "#64748B",
    fontSize: 14,
    fontWeight: "600",
  },

  /* ── Header ── */
  header: {
    backgroundColor: "#166534",
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 52 : 36,
    paddingBottom: 14,
    paddingHorizontal: 16,
    gap: 10,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  cameraHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 52 : 36,
    paddingBottom: 14,
    paddingHorizontal: 16,
    gap: 10,
    zIndex: 10,
    backgroundColor: "rgba(22, 101, 52, 0.94)",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerBack: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  headerMid: { flex: 1 },
  headerTitle: {
    color: "#FFF",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
    textAlign: "center",
  },
  headerSub: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
    textAlign: "center",
  },

  /* ── Permission ── */
  permScreen: { flex: 1, backgroundColor: "#F8FAFC" },
  permHeader: {
    backgroundColor: "#166534",
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 52 : 36,
    paddingBottom: 14,
    paddingHorizontal: 16,
    gap: 10,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  permHeaderTitle: {
    flex: 1,
    textAlign: "center",
    color: "#FFF",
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
    backgroundColor: "#F0FDF4",
    borderWidth: 1.5,
    borderColor: "#BBF7D0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  permTitle: {
    color: "#0F172A",
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  permText: {
    color: "#64748B",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    fontWeight: "500",
  },
  permBtn: {
    marginTop: 8,
    backgroundColor: "#166534",
    borderRadius: 14,
    paddingHorizontal: 28,
    paddingVertical: 14,
    shadowColor: "#166534",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  permBtnText: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "800",
  },

  /* ── Camera ── */
  cameraRoot: { flex: 1, backgroundColor: "#000" },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
    // Simulated vignette via dark edges
    borderWidth: 0,
  },
  cameraHint: {
    position: "absolute",
    top: Platform.OS === "ios" ? 118 : 100,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.48)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    zIndex: 5,
  },
  cameraHintText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontWeight: "600",
  },
  frameWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 4,
  },
  frame: {
    width: FRAME_W,
    height: FRAME_H,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
  },
  vignetteTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 160,
    backgroundColor: "rgba(15,46,26,0.62)",
    zIndex: 3,
    pointerEvents: "none",
  },
  vignetteBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 220,
    backgroundColor: "rgba(0,0,0,0.70)",
    zIndex: 3,
    pointerEvents: "none",
  },
  vignetteLeft: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 50,
    backgroundColor: "rgba(0,0,0,0.38)",
    zIndex: 3,
    pointerEvents: "none",
  },
  vignetteRight: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 50,
    backgroundColor: "rgba(0,0,0,0.38)",
    zIndex: 3,
    pointerEvents: "none",
  },
  corner: {
    position: "absolute",
    width: 36,
    height: 36,
  },
  captureBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Platform.OS === "ios" ? 42 : 28,
    paddingTop: 18,
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(0,0,0,0.72)",
    zIndex: 10,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  captureBarTips: {
    flexDirection: "row",
    gap: 16,
  },
  captureTip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  captureTipText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontWeight: "600",
  },
  captureBtnContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  captureBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3.5,
    borderColor: "rgba(255,255,255,0.88)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FFF",
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  captureBtnInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#FFF",
    shadowColor: "#FFF",
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 3,
  },
  captureLabel: {
    color: "#FCD34D",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  storePill: {
    position: "absolute",
    top: 68,
    left: "50%",
    marginLeft: -75,
    backgroundColor: "rgba(15,46,26,0.85)",
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(34,197,94,0.35)",
    zIndex: 15,
  },
  storePillText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "700",
  },
  capturePulsePulse: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3.5,
    borderColor: "rgba(255,255,255,0.88)",
    position: "absolute",
  },

  /* ── Preview ── */
  previewScreen: {
    flex: 1,
    backgroundColor: "#000",
  },
  previewImageWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000",
  },
  previewImage: {
    ...StyleSheet.absoluteFillObject,
  },
  previewImageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
  },
  previewBottomSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(15,22,34,0.88)",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 32 : 20,
    gap: 16,
  },
  dragIndicator: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginBottom: 4,
  },
  qualityIndicators: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  qualityTile: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  qualityTileIcon: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  qualityTileLabel: {
    color: "#E2E8F0",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  qualityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#4ADE80",
  },
  previewActions: {
    flexDirection: "row",
    gap: 10,
  },
  retakeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    flex: 1,
    borderRadius: 14,
    paddingVertical: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  retakeBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "800",
  },
  submitBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 16,
    backgroundColor: "#16A34A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    shadowColor: "#16A34A",
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  submitBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "800",
  },
  btnDisabled: { opacity: 0.65 },

  /* ── Processing overlay ── */
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  processingCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.06)",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  processingIconArea: {
    width: 90,
    height: 90,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    position: "relative",
  },
  processingOrb: {
    position: "absolute",
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(22,163,74,0.06)",
  },
  processingIconRing: {
    position: "absolute",
    width: 90,
    height: 90,
    alignItems: "center",
    justifyContent: "center",
  },
  processingIconRingOuter: {
    position: "absolute",
    width: 90,
    height: 90,
    alignItems: "center",
    justifyContent: "center",
  },
  ringDot: {
    position: "absolute",
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(22,163,74,0.45)",
  },
  ringDotOuter: {
    position: "absolute",
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "rgba(22,163,74,0.2)",
  },
  processingIconCenter: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(22,163,74,0.08)",
    borderWidth: 1.5,
    borderColor: "rgba(22,163,74,0.2)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  processingTitle: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  processingSubtitle: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
    marginBottom: 20,
  },
  processingSteps: {
    width: "100%",
    gap: 4,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  stepRowActive: {
    backgroundColor: "rgba(22,163,74,0.06)",
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotActive: {
    backgroundColor: "rgba(22,163,74,0.1)",
    borderColor: "#16A34A",
  },
  stepDotDone: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  stepText: { flex: 1, gap: 1 },
  stepLabel: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "600",
  },
  stepLabelActive: {
    color: "#16A34A",
    fontWeight: "700",
  },
  stepLabelDone: {
    color: "#64748B",
    fontWeight: "600",
  },
  stepSublabel: {
    color: "#CBD5E1",
    fontSize: 11,
    fontWeight: "500",
  },
  processingCancelBtn: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: "rgba(100,116,139,0.08)",
    borderWidth: 1,
    borderColor: "rgba(100,116,139,0.18)",
  },
  processingCancelText: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
  },

  /* ── Popup overlay (shared by error & success) ── */
  popupOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 200,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  popupCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "rgba(255,255,255,0.97)",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.06)",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
    gap: 10,
  },
  popupIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  popupSuccessCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#F0FDF4",
    borderWidth: 2,
    borderColor: "#86EFAC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  popupTitle: {
    color: "#0F172A",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  popupMessage: {
    color: "#64748B",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    fontWeight: "500",
    paddingHorizontal: 4,
  },
  popupHint: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    width: "100%",
  },
  popupHintText: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 17,
    flex: 1,
  },
  popupActions: {
    width: "100%",
    gap: 8,
    marginTop: 6,
  },
  popupPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#16A34A",
    borderRadius: 14,
    paddingVertical: 14,
    shadowColor: "#16A34A",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  popupPrimaryBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "800",
  },
  popupSecondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 14,
  },
  popupSecondaryBtnText: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },

  /* Popup streak progress (success) */
  popupStreakRow: {
    width: "100%",
    backgroundColor: "#FFFBEB",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#FDE68A",
    alignItems: "center",
    gap: 8,
  },
  popupStreakHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  popupStreakTitle: {
    color: "#92400E",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  popupStreakDots: {
    flexDirection: "row",
    gap: 6,
  },
  popupStreakDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  popupStreakFooter: {
    color: "#B45309",
    fontSize: 11,
    fontWeight: "600",
  },
  popupStoreChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F0FDF4",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  popupStoreChipText: {
    color: "#166534",
    fontSize: 11,
    fontWeight: "600",
  },
  popupExtractedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: -4,
    paddingHorizontal: 4,
  },
  popupExtractedText: {
    color: "#15803D",
    fontSize: 11,
    fontWeight: "600",
    opacity: 0.85,
    flexShrink: 1,
  },
});