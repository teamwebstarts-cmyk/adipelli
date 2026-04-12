import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
  Platform,
  UIManager,
  Easing,
  Pressable,
} from "react-native";
import Barcode from "react-native-barcode-svg";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Header } from "../../components/Header";
import {
  Coffee,
  Flame,
  Gift,
  MapPin,
  Receipt,
  Star,
  Timer,
  TrendingUp,
  Trophy,
  Zap,
  CheckCircle,
  Circle,
  AlertCircle,
  Info,
  Calendar,
  Award,
  Sparkles,
} from "lucide-react-native";

import {
  streakService,
  type StreakHistoryItem,
  type StreakStatusResponse,
} from "../../services";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DAY_CIRCLE_SIZE = Math.floor((SCREEN_WIDTH - 28 - 56) / 7);

function formatDate(value?: string | null) {
  if (!value) return "Not yet";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-");
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

type TabKey = "overview" | "history" | "guide";

/* ─── Animated Flame Icon ─── */
function AnimatedFlame({
  size,
  active,
  tone = "default",
}: {
  size: number;
  active: boolean;
  /** `header`: high-contrast for frosted pill on green nav bar */
  tone?: "default" | "header";
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const flameColors =
    tone === "header"
      ? active
        ? {
            stroke: "#FFFFFF",
            fill: "#FDBA74",
            strokeWidth: 2.5,
          }
        : {
            stroke: "#FFFBEB",
            fill: "rgba(255, 255, 255, 0.35)",
            strokeWidth: 2.5,
          }
      : active
        ? {
            stroke: "#F97316",
            fill: "#FED7AA",
            strokeWidth: 2,
          }
        : {
            stroke: "#94A3B8",
            fill: "none",
            strokeWidth: 2,
          };

  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1.18,
            duration: 700,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.8,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 700,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active]);

  return (
    <Animated.View
      style={{ transform: [{ scale: scaleAnim }], opacity: opacityAnim }}
    >
      <Flame
        size={size}
        color={flameColors.stroke}
        strokeWidth={flameColors.strokeWidth}
        fill={flameColors.fill}
      />
    </Animated.View>
  );
}

/* ─── Day Circle ─── */
function DayCircle({
  day,
  isDone,
  isToday,
  isReward,
  isRewardReady,
  index,
}: {
  day: number;
  isDone: boolean;
  isToday: boolean;
  isReward: boolean;
  /** Reward day unlocked (barcode ready) — pulse like “today”. */
  isRewardReady?: boolean;
  index: number;
}) {
  const entryAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entryAnim, {
      toValue: 1,
      duration: 350,
      delay: index * 55,
      easing: Easing.out(Easing.back(1.2)),
      useNativeDriver: true,
    }).start();
  }, []);

  const shouldPulse = isToday || !!isRewardReady;

  useEffect(() => {
    if (!shouldPulse) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.3,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    glow.start();
    return () => {
      pulse.stop();
      glow.stop();
    };
  }, [shouldPulse]);

  const circleStyle = [
    styles.dayCircle,
    isDone && styles.dayCircleDone,
    (isToday || isRewardReady) && styles.dayCircleToday,
    isReward && !isDone && styles.dayCircleReward,
    isReward && isDone && styles.dayCircleRewardDone,
  ];

  return (
    <View style={styles.dayItem}>
      {shouldPulse && (
        <Animated.View style={[styles.todayGlow, { opacity: glowAnim }]} />
      )}
      <Animated.View
        style={[
          ...circleStyle,
          {
            transform: [
              {
                scale: shouldPulse
                  ? Animated.multiply(entryAnim, pulseAnim)
                  : entryAnim,
              },
            ],
            opacity: entryAnim,
          },
        ]}
      >
        {isReward ? (
          <Gift
            size={DAY_CIRCLE_SIZE * 0.38}
            color={isDone ? "#FFF" : "#F97316"}
            strokeWidth={2.5}
          />
        ) : isDone ? (
          <Coffee
            size={DAY_CIRCLE_SIZE * 0.36}
            color="#FFF"
            strokeWidth={2.5}
            fill="rgba(255, 255, 255, 0.95)"
          />
        ) : (
          <Text
            style={[
              styles.dayNumber,
              (isToday || isRewardReady) && styles.dayNumberToday,
            ]}
          >
            {day}
          </Text>
        )}
      </Animated.View>
      {shouldPulse && <View style={styles.todayPip} />}
    </View>
  );
}

/* ─── Animated Progress Bar ─── */
function ProgressBar({
  progress,
  total,
}: {
  progress: number;
  total: number;
}) {
  const fillAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fillAnim, {
      toValue: progress / total,
      duration: 900,
      delay: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, total]);

  const width = fillAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.progressTrack}>
      <Animated.View style={[styles.progressFill, { width }]} />
    </View>
  );
}

/* ─── Stat Box ─── */
function StatBox({
  icon,
  value,
  label,
  accent,
  delay = 0,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  accent?: boolean;
  delay?: number;
}) {
  const slideAnim = useRef(new Animated.Value(16)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.statBox,
        accent && styles.statBoxAccent,
        { transform: [{ translateY: slideAnim }], opacity: opacityAnim },
      ]}
    >
      <View style={[styles.statIconWrap, accent && styles.statIconWrapAccent]}>
        {icon}
      </View>
      <Text style={[styles.statValue, accent && styles.statValueAccent]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, accent && styles.statLabelAccent]}>
        {label}
      </Text>
    </Animated.View>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN SCREEN
═══════════════════════════════════════════════════════════ */
export default function CoffeeStreakScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const storeId = route?.params?.storeId;
  const fallbackStoreName = route?.params?.storeName;

  const [statusData, setStatusData] = useState<StreakStatusResponse | null>(null);
  const [history, setHistory] = useState<StreakHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [barcodeModalVisible, setBarcodeModalVisible] = useState(false);

  const cardEntryAnim = useRef(new Animated.Value(30)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    {
      key: "overview",
      label: "Overview",
      icon: <TrendingUp size={13} color="currentColor" strokeWidth={2.5} />,
    },
    {
      key: "history",
      label: "History",
      icon: <Calendar size={13} color="currentColor" strokeWidth={2.5} />,
    },
    {
      key: "guide",
      label: "Guide",
      icon: <Info size={13} color="currentColor" strokeWidth={2.5} />,
    },
  ];

  const tabIndex = tabs.findIndex((t) => t.key === activeTab);
  const TAB_WIDTH = (SCREEN_WIDTH - 28 - 6) / tabs.length;

  useEffect(() => {
    Animated.timing(tabIndicatorAnim, {
      toValue: tabIndex * TAB_WIDTH,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [activeTab, tabIndex]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const runEntryAnimation = () => {
    Animated.parallel([
      Animated.timing(cardEntryAnim, {
        toValue: 0,
        duration: 500,
        delay: 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 500,
        delay: 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const loadData = async (showSpinner = true) => {
    if (!storeId) {
      setError("Store not found.");
      setLoading(false);
      return;
    }
    if (showSpinner) setLoading(true);
    try {
      const timezone = getTimezone();
      const [statusResponse, historyResponse] = await Promise.all([
        streakService.getStatus(storeId, timezone),
        streakService.getHistory(storeId),
      ]);
      setStatusData(statusResponse);
      setHistory(historyResponse?.history || []);
      setError(null);
    } catch {
      setStatusData({
        store: {
          _id: storeId,
          name: fallbackStoreName || "Store",
          photos: [],
          location: { type: "Point", coordinates: [0, 0] } as any,
          isStreakPartner: true,
        },
        streak: {
          currentStreak: 0,
          longestStreak: 0,
          totalCompletedCycles: 0,
          status: "active",
          lastScanDate: null,
          rewardIssuedAt: null,
          rewardCode: null,
          canScanToday: true,
          daysRemaining: 6,
          maxDays: 7,
          requiredScans: 6,
          completedDays: [],
          today: new Date().toISOString().slice(0, 10),
        },
      });
      setHistory([]);
      setError(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
      runEntryAnimation();
    }
  };

  useEffect(() => {
    loadData();
  }, [storeId]);

  useEffect(() => {
    const unsub = navigation.addListener("focus", () => loadData(false));
    return unsub;
  }, [navigation, storeId]);

  useEffect(() => {
    if (route?.params?.refreshToken) loadData(false);
  }, [route?.params?.refreshToken]);

  const streak = statusData?.streak;
  const store = statusData?.store;
  const maxDays = streak?.maxDays || 7;
  const requiredScans = streak?.requiredScans ?? 6;
  const currentStreak = streak?.currentStreak || 0;
  const scanProgress = Math.min(currentStreak, requiredScans);
  const isHot = currentStreak >= 3;

  const progressDays = useMemo(
    () => Array.from({ length: maxDays }, (_, i) => i + 1),
    [maxDays]
  );

  const banner = (() => {
    if (!streak)
      return {
        title: "Daily coffee rewards",
        sub: "Scan 6 days in a row, then claim your free coffee on day 7 with the barcode.",
        label: "Scan Receipt",
        disabled: false,
      };
    if (store && !store.isStreakPartner)
      return {
        title: "Program not active",
        sub: "This store does not have Coffee Streak enabled.",
        label: "Unavailable",
        disabled: true,
      };
    if (streak.status === "completed")
      return {
        title: "Reward ready! ☕",
        sub: "Show the barcode below to the store owner to claim your free coffee.",
        label: "Reward Barcode Below",
        disabled: true,
      };
    if (streak.status === "redeemed" && !streak.canScanToday)
      return {
        title: "Reward confirmed",
        sub: "You already scanned a receipt for this store today. Come back tomorrow for your next streak day.",
        label: "Next scan tomorrow",
        disabled: true,
      };
    if (streak.status === "redeemed" && streak.canScanToday)
      return {
        title: "Start your next streak",
        sub: "You can scan a new receipt today — your streak reset as soon as your free coffee was confirmed.",
        label: "Scan Today's Receipt",
        disabled: false,
      };
    if (!streak.canScanToday)
      return {
        title: "Already scanned today",
        sub: "Come back tomorrow to keep the streak going.",
        label: "Next scan tomorrow",
        disabled: true,
      };
    return {
      title: `Day ${Math.max(1, currentStreak + 1)} is ready`,
      sub: "Buy coffee or tea, then scan today's receipt.",
      label: "Scan Today's Receipt",
      disabled: false,
    };
  })();

  const getStatusMeta = () => {
    if (!streak) return { text: "Get started", color: "#64748B" };
    if (streak.status === "completed")
      return { text: "Reward unlocked", color: "#16A34A" };
    if (streak.status === "redeemed")
      return { text: "Redeemed", color: "#8B5CF6" };
    if (!streak.canScanToday)
      return { text: "Scanned today", color: "#0EA5E9" };
    return { text: "Ready to scan", color: "#F97316" };
  };

  const statusMeta = getStatusMeta();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <Animated.View
          style={[styles.loadingIcon, { transform: [{ scale: pulseAnim }] }]}
        >
          <Coffee size={28} color="#166534" strokeWidth={2} />
        </Animated.View>
        <ActivityIndicator
          size="large"
          color="#166534"
          style={{ marginTop: 16 }}
        />
        <Text style={styles.loadingText}>Loading your streak...</Text>
      </View>
    );
  }

  /* ─── Tab Content ─── */
  const renderTabContent = () => {
    switch (activeTab) {
      /* ── OVERVIEW ── */
      case "overview":
        return (
          <View style={styles.tabPane}>
            {/* Stats */}
            <View style={styles.statsRow}>
              <StatBox
                icon={
                  <AnimatedFlame size={16} active={isHot} />
                }
                value={currentStreak}
                label="Current"
                accent
                delay={0}
              />
              <StatBox
                icon={<Trophy size={16} color="#8B5CF6" strokeWidth={2} />}
                value={streak?.longestStreak || 0}
                label="Best"
                delay={80}
              />
              <StatBox
                icon={<Award size={16} color="#0EA5E9" strokeWidth={2} />}
                value={streak?.totalCompletedCycles || 0}
                label="Rewards"
                delay={160}
              />
            </View>

            {/* Progress */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeading}>7-Day streak</Text>
                <View style={styles.pill}>
                  <Timer size={10} color="#166534" strokeWidth={2.5} />
                  <Text style={styles.pillText}>
                    {streak?.status === "completed"
                      ? "Reward ready"
                      : `${Math.max(0, streak?.daysRemaining ?? requiredScans)} scan${Math.max(0, streak?.daysRemaining ?? requiredScans) === 1 ? "" : "s"} left`}
                  </Text>
                </View>
              </View>

              <ProgressBar progress={scanProgress} total={requiredScans} />

              <View style={styles.daysRow}>
                {progressDays.map((day, index) => {
                  const completedDaysArray = streak?.completedDays || [];
                  const isRewardNode = day === maxDays;
                  const isDone = isRewardNode
                    ? streak?.status === "completed"
                    : completedDaysArray.includes(day) ||
                      day <= Math.min(currentStreak, requiredScans);
                  const isToday =
                    !isDone &&
                    !isRewardNode &&
                    (streak?.canScanToday ?? false) &&
                    day === currentStreak + 1;
                  const isRewardReady =
                    isRewardNode && streak?.status === "completed";
                  return (
                    <DayCircle
                      key={day}
                      day={day}
                      isDone={isDone}
                      isToday={isToday}
                      isReward={isRewardNode}
                      isRewardReady={isRewardReady}
                      index={index}
                    />
                  );
                })}
              </View>

              <View style={styles.dayLegendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: "#166534" }]} />
                  <Text style={styles.legendText}>Completed</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: "#F59E0B" }]} />
                  <Text style={styles.legendText}>Today</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: "#E2E8F0" }]} />
                  <Text style={styles.legendText}>Upcoming</Text>
                </View>
              </View>
            </View>

            {/* Last scan */}
            {streak?.lastScanDate && (
              <View style={styles.infoRow}>
                <Calendar size={13} color="#64748B" strokeWidth={2} />
                <Text style={styles.infoText}>
                  Last scan:{" "}
                  <Text style={styles.infoTextBold}>
                    {formatDate(streak.lastScanDate)}
                  </Text>
                </Text>
              </View>
            )}
          </View>
        );

      /* ── HISTORY ── */
      case "history":
        return (
          <View style={styles.tabPane}>
            {history.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconWrap}>
                  <Receipt size={24} color="#94A3B8" strokeWidth={1.5} />
                </View>
                <Text style={styles.emptyTitle}>No scans yet</Text>
                <Text style={styles.emptyText}>
                  Scan your first receipt to begin your streak.
                </Text>
              </View>
            ) : (
              <View style={styles.historyList}>
                {history.map((item, index) => {
                  const isValid = item.validationStatus === "valid";
                  const isSuperseded = item.validationStatus === "superseded";
                  return (
                    <View
                      key={item._id || `${item.receiptDate}-${index}`}
                      style={[
                        styles.historyRow,
                        index === history.length - 1 && { borderBottomWidth: 0 },
                      ]}
                    >
                      <View
                        style={[
                          styles.historyIconBox,
                          isValid
                            ? styles.historyIconBoxValid
                            : isSuperseded
                              ? styles.historyIconBoxSuperseded
                              : styles.historyIconBoxInvalid,
                        ]}
                      >
                        {isValid ? (
                          <CheckCircle size={14} color="#16A34A" strokeWidth={2.5} />
                        ) : isSuperseded ? (
                          <Info size={14} color="#64748B" strokeWidth={2.5} />
                        ) : (
                          <AlertCircle size={14} color="#DC2626" strokeWidth={2.5} />
                        )}
                      </View>
                      <View style={styles.historyMid}>
                        <Text style={styles.historyDate}>
                          {formatDate(item.receiptDate || item.createdAt)}
                        </Text>
                        <Text
                          style={[
                            styles.historyBadge,
                            isValid
                              ? styles.historyBadgeValid
                              : isSuperseded
                                ? styles.historyBadgeSuperseded
                                : styles.historyBadgeInvalid,
                          ]}
                        >
                          {isValid
                            ? `Day ${item.dayNumber || 1} counted`
                            : isSuperseded
                              ? "Previous cycle"
                              : "Rejected"}
                        </Text>
                      </View>
                      <Text style={styles.historyAmount}>
                        {item.totalAmount != null
                          ? `$${Number(item.totalAmount).toFixed(2)}`
                          : "—"}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        );

      /* ── GUIDE ── */
      case "guide":
        return (
          <View style={styles.tabPane}>
            <View style={styles.guideList}>
              {[
                {
                  icon: <Coffee size={15} color="#166534" strokeWidth={2.5} />,
                  title: "Buy coffee or tea",
                  desc: "Any drink qualifies at a partner store.",
                },
                {
                  icon: <Receipt size={15} color="#166534" strokeWidth={2.5} />,
                  title: "Scan the same day",
                  desc: "Receipt must be scanned on the day of purchase.",
                },
                {
                  icon: <Flame size={15} color="#F97316" strokeWidth={2.5} />,
                  title: "Keep your streak alive",
                  desc: "Scan every day. Missing a day resets to zero.",
                },
                {
                  icon: <Gift size={15} color="#8B5CF6" strokeWidth={2.5} />,
                  title: "Claim on day 7",
                  desc: "After 6 valid daily scans, show your barcode at the counter. It stays valid until the shop scans it.",
                },
              ].map((step, i) => (
                <View key={i} style={styles.guideStep}>
                  <View style={styles.guideStepLeft}>
                    <View style={styles.guideIconWrap}>{step.icon}</View>
                    {i < 3 && <View style={styles.guideConnector} />}
                  </View>
                  <View style={styles.guideStepBody}>
                    <Text style={styles.guideStepTitle}>{step.title}</Text>
                    <Text style={styles.guideStepDesc}>{step.desc}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.tipsGrid}>
              {[
                { icon: <Zap size={12} color="#D97706" strokeWidth={2.5} />, text: "Any drink counts" },
                { icon: <Timer size={12} color="#D97706" strokeWidth={2.5} />, text: "Same-day only" },
                { icon: <MapPin size={12} color="#D97706" strokeWidth={2.5} />, text: "Partner stores" },
                { icon: <Star size={12} color="#D97706" strokeWidth={2.5} />, text: "Stacks rewards" },
              ].map((tip, i) => (
                <View key={i} style={styles.tipCard}>
                  {tip.icon}
                  <Text style={styles.tipCardText}>{tip.text}</Text>
                </View>
              ))}
            </View>
          </View>
        );
    }
  };

  const storeLine = store?.name || fallbackStoreName || "Partner store";

  return (
    <View style={styles.container}>
      <Header
        title="Coffee Streak"
        icon={Coffee}
        subtitle={storeLine}
        rightElement={
          currentStreak > 0 ? (
            <View style={styles.headerStreakChip}>
              <View style={styles.headerStreakFlameWrap}>
                <AnimatedFlame size={18} active={isHot} tone="header" />
              </View>
              <Text style={styles.headerStreakChipText}>{currentStreak}</Text>
            </View>
          ) : (
            <View style={{ width: 44 }} />
          )
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData(false);
            }}
            tintColor="#166534"
          />
        }
      >
        {error && (
          <View style={styles.errorCard}>
            <AlertCircle size={15} color="#DC2626" strokeWidth={2} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.liveStatusPill}>
          <View
            style={[styles.liveStatusDot, { backgroundColor: statusMeta.color }]}
          />
          <Text style={styles.liveStatusText}>{statusMeta.text}</Text>
          {streak?.status === "completed" ? (
            <Sparkles size={12} color="#F59E0B" strokeWidth={2.2} />
          ) : null}
        </View>

        {/* ── Hero Banner ── */}
        <Animated.View
          style={[
            {
              transform: [{ translateY: cardEntryAnim }],
              opacity: cardOpacity,
            },
          ]}
        >
          <LinearGradient
            colors={
              isHot
                ? ["#FFF7ED", "#FFFBF5", "#FFFFFF"]
                : ["#ECFDF5", "#F8FFFC", "#FFFFFF"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroBanner}
          >
            <View style={styles.heroBannerLeft}>
              <View style={styles.heroBadgeRow}>
                <View style={[styles.chip, isHot && styles.chipHot]}>
                  {isHot ? (
                    <Zap size={10} color="#D97706" strokeWidth={2.5} />
                  ) : (
                    <Coffee size={10} color="#166534" strokeWidth={2.5} />
                  )}
                  <Text style={[styles.chipText, isHot && styles.chipTextHot]}>
                    {isHot ? "Hot streak" : "Partner reward"}
                  </Text>
                </View>
              </View>
              <Text style={styles.heroTitle}>{banner.title}</Text>
              <Text style={styles.heroSub}>{banner.sub}</Text>
            </View>
            <View style={styles.heroBannerRight}>
              <LinearGradient
                colors={["#DCFCE7", "#BBF7D0"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroCircle}
              >
                <Text style={styles.heroCircleNum}>{scanProgress}</Text>
                <Text style={styles.heroCircleLabel}>/ {requiredScans}</Text>
              </LinearGradient>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* ── CTA ── */}
        <Animated.View
          style={{
            transform: [{ translateY: cardEntryAnim }],
            opacity: cardOpacity,
          }}
        >
          <TouchableOpacity
            style={[styles.ctaBtn, banner.disabled && styles.ctaBtnDisabled]}
            disabled={banner.disabled || !storeId}
            activeOpacity={0.82}
            onPress={() =>
              navigation.navigate("scan-receipt", {
                storeId,
                storeName: store?.name || fallbackStoreName,
              })
            }
          >
            <Receipt size={15} color="#FFF" strokeWidth={2.5} />
            <Text style={styles.ctaBtnText}>{banner.label}</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Reward Barcode (only when streak is completed) ── */}
        {streak?.status === "completed" && streak?.rewardCode && (
          <>
            <Animated.View
              style={[
                styles.barcodeCard,
                {
                  transform: [{ translateY: cardEntryAnim }],
                  opacity: cardOpacity,
                },
              ]}
            >
              <View style={styles.barcodeCardTopRow}>
                <View style={styles.barcodeIconBadge}>
                  <Gift size={18} color="#166534" strokeWidth={2.2} />
                </View>
                <View style={styles.barcodeTitleCol}>
                  <Text style={styles.barcodeCardTitle}>Your free coffee barcode</Text>
                  <Text style={styles.barcodeCardKicker}>Ready to redeem · CODE128</Text>
                </View>
              </View>
              <Text style={styles.barcodeCardSub}>
                Show this at the counter. The owner scans it in Coffee Streak → Scan Reward. Your
                streak stays complete until they scan it.
              </Text>
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => setBarcodeModalVisible(true)}
                style={styles.barcodeTapArea}
              >
                <View style={styles.barcodeWrap}>
                  <Barcode
                    value={streak.rewardCode}
                    format="CODE128"
                    singleBarWidth={2}
                    height={76}
                    lineColor="#0f172a"
                    backgroundColor="#FFFFFF"
                  />
                </View>
                <View style={styles.barcodeTapHintRow}>
                  <Sparkles size={13} color="#15803d" strokeWidth={2.2} />
                  <Text style={styles.barcodeTapHint}>Tap for full-screen</Text>
                </View>
              </TouchableOpacity>
              <View style={styles.barcodeCodePill}>
                <Text style={styles.barcodeCodeLabel}>Reward code</Text>
                <Text style={styles.barcodeCodeValue} selectable>
                  {streak.rewardCode}
                </Text>
              </View>
              <Text style={styles.barcodeCardNote}>
                One-time use · {store?.name || "This store"} only
              </Text>
            </Animated.View>

            <Modal
              visible={barcodeModalVisible}
              animationType="fade"
              transparent
              onRequestClose={() => setBarcodeModalVisible(false)}
            >
              <Pressable
                style={styles.barcodeModalBackdrop}
                onPress={() => setBarcodeModalVisible(false)}
              >
                <View style={styles.barcodeModalCard}>
                  <View style={styles.barcodeModalAccent} />
                  <Text style={styles.barcodeModalTitle}>Show this to the cashier</Text>
                  <Text style={styles.barcodeModalSub}>
                    {store?.name || "Partner store"} · CODE128 barcode
                  </Text>
                  <View style={styles.barcodeModalBarcodeWrap}>
                    <Barcode
                      value={streak.rewardCode}
                      format="CODE128"
                      singleBarWidth={2}
                      height={112}
                      lineColor="#0f172a"
                      backgroundColor="#FFFFFF"
                    />
                  </View>
                  <Text style={styles.barcodeModalCode} selectable>
                    {streak.rewardCode}
                  </Text>
                  <TouchableOpacity
                    style={styles.barcodeModalClose}
                    onPress={() => setBarcodeModalVisible(false)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.barcodeModalCloseText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </Pressable>
            </Modal>
          </>
        )}

        {/* ── Tab Bar ── */}
        <Animated.View
          style={[
            styles.tabBarWrap,
            {
              transform: [{ translateY: cardEntryAnim }],
              opacity: cardOpacity,
            },
          ]}
        >
          <View style={styles.tabBar}>
            <Animated.View
              style={[
                styles.tabIndicator,
                {
                  width: TAB_WIDTH - 4,
                  transform: [
                    {
                      translateX: Animated.add(
                        tabIndicatorAnim,
                        new Animated.Value(2)
                      ),
                    },
                  ],
                },
              ]}
            />
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.tabItem, { width: TAB_WIDTH }]}
                  onPress={() => setActiveTab(tab.key)}
                  activeOpacity={0.7}
                >
                  <View style={styles.tabItemInner}>
                    <View
                      style={{ color: isActive ? "#166534" : "#94A3B8" } as any}
                    >
                      {React.cloneElement(tab.icon as React.ReactElement, {
                        color: isActive ? "#166534" : "#94A3B8",
                      })}
                    </View>
                    <Text
                      style={[
                        styles.tabLabel,
                        isActive && styles.tabLabelActive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* ── Tab Content Card ── */}
        <Animated.View
          style={[
            styles.contentCard,
            {
              transform: [{ translateY: cardEntryAnim }],
              opacity: cardOpacity,
            },
          ]}
        >
          {renderTabContent()}
        </Animated.View>

        {/* ── Store Button ── */}
        <TouchableOpacity
          style={styles.storeBtn}
          onPress={() =>
            navigation.navigate("station-profile", { stationId: storeId })
          }
          disabled={!storeId}
          activeOpacity={0.75}
        >
          <MapPin size={13} color="#166534" strokeWidth={2.5} />
          <Text style={styles.storeBtnText}>View Store</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════
   STYLES
═══════════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F1F5F9" },

  /* Loading */
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
  },
  loadingIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#BBF7D0",
    shadowColor: "#166534",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
    letterSpacing: 0.1,
  },

  headerStreakChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderRadius: 999,
    paddingLeft: 8,
    paddingRight: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.42)",
  },
  headerStreakFlameWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(0, 0, 0, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerStreakChipText: {
    color: "#FFFBEB",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  liveStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
    }),
  },
  liveStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  liveStatusText: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: -0.1,
  },

  /* Scroll */
  scrollContent: {
    padding: 14,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 10,
  },

  /* Error */
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorText: {
    flex: 1,
    color: "#B91C1C",
    fontSize: 12,
    fontWeight: "600",
  },

  /* Hero Banner */
  heroBanner: {
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(22, 101, 52, 0.12)",
    overflow: "hidden",
    shadowColor: "#166534",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  heroBannerLeft: { flex: 1, paddingRight: 12 },
  heroBadgeRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F0FDF4",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  chipHot: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  chipText: {
    color: "#166534",
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  chipTextHot: {
    color: "#D97706",
  },
  heroTitle: {
    color: "#0F172A",
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  heroSub: {
    color: "#64748B",
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
  heroBannerRight: {
    alignItems: "center",
    justifyContent: "center",
  },
  heroCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: "rgba(22, 101, 52, 0.35)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#166534",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  heroCircleNum: {
    color: "#166534",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.5,
    lineHeight: 26,
  },
  heroCircleLabel: {
    color: "#166534",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.15,
    opacity: 0.75,
  },

  /* CTA */
  ctaBtn: {
    backgroundColor: "#166534",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#166534",
    shadowOpacity: 0.32,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  ctaBtnDisabled: {
    backgroundColor: "#CBD5E1",
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.2,
  },

  /* Tab Bar */
  tabBarWrap: {},
  tabBar: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    padding: 3,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    position: "relative",
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tabIndicator: {
    position: "absolute",
    height: "100%",
    top: 3,
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  tabItem: {
    alignItems: "center",
    paddingVertical: 8,
    zIndex: 1,
  },
  tabItemInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  tabLabel: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
  },
  tabLabelActive: {
    color: "#166534",
    fontWeight: "800",
  },

  /* Content Card */
  contentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  tabPane: {
    padding: 14,
    gap: 12,
  },

  /* Stats */
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 3,
  },
  statBoxAccent: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  statIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 2,
  },
  statIconWrapAccent: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  statValue: {
    color: "#334155",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  statValueAccent: {
    color: "#166534",
  },
  statLabel: {
    color: "#94A3B8",
    fontSize: 9,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  statLabelAccent: {
    color: "#4ADE80",
  },

  /* Progress Section */
  sectionBlock: { gap: 8 },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionHeading: {
    color: "#0F172A",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F0FDF4",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  pillText: {
    color: "#166534",
    fontSize: 10,
    fontWeight: "700",
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  progressFill: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "#166534",
  },
  daysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  dayItem: { alignItems: "center", position: "relative" },
  todayGlow: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 999,
    backgroundColor: "#FEF3C7",
  },
  dayCircle: {
    width: DAY_CIRCLE_SIZE,
    height: DAY_CIRCLE_SIZE,
    borderRadius: DAY_CIRCLE_SIZE / 2,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircleDone: {
    backgroundColor: "#166534",
    borderColor: "#166534",
    shadowColor: "#166534",
    shadowOpacity: 0.25,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  dayCircleToday: {
    backgroundColor: "#FFFBEB",
    borderColor: "#F59E0B",
    borderWidth: 2,
  },
  dayCircleReward: {
    backgroundColor: "#FFF7ED",
    borderColor: "#FB923C",
    borderWidth: 1.5,
  },
  dayCircleRewardDone: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  dayNumber: {
    color: "#CBD5E1",
    fontSize: DAY_CIRCLE_SIZE * 0.34,
    fontWeight: "800",
  },
  dayNumberToday: { color: "#D97706" },
  todayPip: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#F59E0B",
    marginTop: 4,
  },
  dayLegendRow: {
    flexDirection: "row",
    gap: 14,
    justifyContent: "center",
    marginTop: 2,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 6, height: 6, borderRadius: 3 },
  legendText: { color: "#94A3B8", fontSize: 10, fontWeight: "600" },

  /* Info Row */
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F8FAFC",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  infoText: { color: "#64748B", fontSize: 11, fontWeight: "500" },
  infoTextBold: { color: "#334155", fontWeight: "700" },

  /* History */
  emptyState: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 8,
  },
  emptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  emptyTitle: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 4,
  },
  emptyText: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  },
  historyList: { gap: 0 },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 10,
  },
  historyIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  historyIconBoxValid: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  historyIconBoxSuperseded: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
  },
  historyIconBoxInvalid: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  historyMid: { flex: 1, gap: 2 },
  historyDate: { color: "#0F172A", fontSize: 12, fontWeight: "700" },
  historyBadge: { fontSize: 10, fontWeight: "700" },
  historyBadgeValid: { color: "#16A34A" },
  historyBadgeSuperseded: { color: "#64748B" },
  historyBadgeInvalid: { color: "#DC2626" },
  historyAmount: {
    color: "#334155",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: -0.2,
  },

  /* Guide */
  guideList: { gap: 0 },
  guideStep: {
    flexDirection: "row",
    gap: 10,
  },
  guideStepLeft: { alignItems: "center" },
  guideIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  guideConnector: {
    width: 1.5,
    flex: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 3,
    minHeight: 16,
  },
  guideStepBody: { flex: 1, paddingBottom: 14 },
  guideStepTitle: {
    color: "#0F172A",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 2,
  },
  guideStepDesc: {
    color: "#64748B",
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
  tipsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFBEB",
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  tipCardText: {
    color: "#92400E",
    fontSize: 11,
    fontWeight: "700",
  },

  /* Reward Barcode Card — green tokens aligned with Coffee Streak / #166534 */
  barcodeCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: "#BBF7D0",
    shadowColor: "#166534",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
    gap: 12,
    alignItems: "stretch",
  },
  barcodeCardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  barcodeIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    alignItems: "center",
    justifyContent: "center",
  },
  barcodeTitleCol: {
    flex: 1,
    gap: 2,
  },
  barcodeCardTitle: {
    color: "#166534",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  barcodeCardKicker: {
    color: "#15803d",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  barcodeCardSub: {
    color: "#64748B",
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "500",
    textAlign: "left",
  },
  barcodeWrap: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: "#D1FAE5",
    alignItems: "center",
    width: "100%",
    shadowColor: "#166534",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  barcodeCodePill: {
    width: "100%",
    backgroundColor: "#F0FDF4",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#D1FAE5",
    alignItems: "center",
    gap: 4,
  },
  barcodeCodeLabel: {
    color: "#15803d",
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  barcodeCodeValue: {
    color: "#14532d",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 2.5,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  barcodeCardNote: {
    color: "#166534",
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
    opacity: 0.85,
  },
  barcodeTapArea: {
    width: "100%",
    alignItems: "center",
    gap: 10,
  },
  barcodeTapHintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  barcodeTapHint: {
    color: "#15803d",
    fontSize: 12,
    fontWeight: "700",
  },
  barcodeModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  barcodeModalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 22,
    alignItems: "center",
    gap: 12,
    maxWidth: 400,
    alignSelf: "center",
    width: "100%",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  barcodeModalAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: "#166534",
  },
  barcodeModalTitle: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 4,
  },
  barcodeModalSub: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  barcodeModalBarcodeWrap: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#D1FAE5",
    width: "100%",
    alignItems: "center",
  },
  barcodeModalCode: {
    color: "#111827",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 3,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  barcodeModalClose: {
    marginTop: 4,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 12,
    backgroundColor: "#166534",
  },
  barcodeModalCloseText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  /* Store Button */
  storeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  storeBtnText: {
    color: "#166534",
    fontSize: 13,
    fontWeight: "700",
  },
});