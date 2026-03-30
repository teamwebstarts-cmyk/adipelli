import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { ChevronLeft, Coffee, History, Receipt, Trophy } from "lucide-react-native";

import {
  streakService,
  type StreakHistoryItem,
  type StreakStatusResponse,
} from "../../services";

function formatDate(value?: string | null) {
  if (!value) return "Not yet";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString();
}

function getTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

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

  const loadData = async (showSpinner = true) => {
    if (!storeId) {
      setError("Store not found.");
      setLoading(false);
      return;
    }

    if (showSpinner) {
      setLoading(true);
    }

    try {
      const timezone = getTimezone();
      const [statusResponse, historyResponse] = await Promise.all([
        streakService.getStatus(storeId, timezone),
        streakService.getHistory(storeId),
      ]);
      console.log("[CoffeeStreak] Loaded status:", JSON.stringify(statusResponse?.streak, null, 2));
      setStatusData(statusResponse);
      setHistory(historyResponse?.history || []);
      setError(null);
    } catch (_err: any) {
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
          canScanToday: true,
          daysRemaining: 7,
          maxDays: 7,
          completedDays: [],
          today: new Date().toISOString().slice(0, 10),
        },
      });
      setHistory([]);
      setError(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [storeId]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadData(false);
    });
    return unsubscribe;
  }, [navigation, storeId]);

  useEffect(() => {
    if (route?.params?.refreshToken) {
      loadData(false);
    }
  }, [route?.params?.refreshToken]);

  const streak = statusData?.streak;
  const store = statusData?.store;
  const maxDays = streak?.maxDays || 7;
  const progressDays = useMemo(
    () => Array.from({ length: maxDays }, (_, index) => index + 1),
    [maxDays]
  );

  const banner = (() => {
    if (!streak) {
      return {
        title: "Daily coffee rewards",
        description: "Scan one receipt per day for seven days to earn a free coffee.",
        buttonLabel: "Scan Receipt",
        disabled: false,
      };
    }

    if (store && !store.isStreakPartner) {
      return {
        title: "Program not active",
        description: "This store does not have Coffee Streak enabled right now.",
        buttonLabel: "Unavailable",
        disabled: true,
      };
    }

    if (streak.status === "completed") {
      return {
        title: "Reward ready",
        description: "Show this screen at the store. A staff member will confirm your free coffee.",
        buttonLabel: "Awaiting Confirmation",
        disabled: true,
      };
    }

    if (streak.status === "redeemed" && !streak.canScanToday) {
      return {
        title: "Reward confirmed",
        description: "Your next Coffee Streak can start with tomorrow's receipt.",
        buttonLabel: "Next scan tomorrow",
        disabled: true,
      };
    }

    if (streak.status === "redeemed" && streak.canScanToday) {
      return {
        title: "Start your next streak",
        description: "Your last free coffee was confirmed. Scan today's new receipt to begin the next 7-day run.",
        buttonLabel: "Scan Today's Receipt",
        disabled: false,
      };
    }

    if (!streak.canScanToday) {
      return {
        title: "Today's scan already counted",
        description: "Come back tomorrow with a new receipt to keep the streak going.",
        buttonLabel: "Already scanned",
        disabled: true,
      };
    }

    return {
      title: `Day ${Math.max(1, streak.currentStreak + 1)} is ready`,
      description: "Buy coffee or tea, then scan today's receipt to keep the streak alive.",
      buttonLabel: "Scan Today's Receipt",
      disabled: false,
    };
  })();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#14532D" />
        <View style={styles.loadingIconWrap}>
          <Coffee size={28} color="#166534" strokeWidth={2} />
        </View>
        <ActivityIndicator size="large" color="#166534" style={{ marginTop: 20 }} />
        <Text style={styles.loadingText}>Loading Coffee Streak...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#14532D" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <TouchableOpacity style={styles.headerIconButton} onPress={() => navigation.goBack()}>
            <ChevronLeft size={20} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>Coffee Streak</Text>
            <Text style={styles.headerSubtitle}>
              {store?.name || fallbackStoreName || "Partner store"}
            </Text>
          </View>
          <View style={styles.headerIconButtonPlaceholder} />
        </View>
      </View>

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
        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Unable to load streak</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* ── Hero Card ── */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <Coffee size={14} color="#166534" strokeWidth={2.5} />
            <Text style={styles.heroBadgeText}>
              {store?.isStreakPartner ? "Partner Reward" : "Program Paused"}
            </Text>
          </View>

          <Text style={styles.heroTitle}>{banner.title}</Text>
          <Text style={styles.heroDescription}>{banner.description}</Text>

          <View style={styles.heroActions}>
            <TouchableOpacity
              style={styles.secondaryActionButton}
              onPress={() => navigation.navigate("station-profile", { stationId: storeId })}
              disabled={!storeId}
            >
              <Text style={styles.secondaryActionText}>View Store</Text>
            </TouchableOpacity>
          </View>

          {/* ── Stats ── */}
          <View style={styles.statsRow}>
            <View style={[styles.statCard, styles.statCardAccent]}>
              <Text style={[styles.statValue, styles.statValueAccent]}>{streak?.currentStreak || 0}</Text>
              <Text style={styles.statLabel}>Current</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{streak?.longestStreak || 0}</Text>
              <Text style={styles.statLabel}>Best</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{streak?.totalCompletedCycles || 0}</Text>
              <Text style={styles.statLabel}>Rewards</Text>
            </View>
          </View>

          {/* ── Progress ── */}
          <View style={styles.progressWrap}>
            <View style={styles.progressHeader}>
              <Text style={styles.sectionTitle}>7-day progress</Text>
              <Text style={styles.progressMeta}>
                {Math.max(0, streak?.daysRemaining ?? maxDays)} day
                {(streak?.daysRemaining ?? maxDays) === 1 ? "" : "s"} left
              </Text>
            </View>

            {/* Track line behind dots */}
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressTrackFill,
                  { width: `${((streak?.currentStreak || 0) / maxDays) * 100}%` },
                ]}
              />
            </View>

            <View style={styles.progressRow}>
              {progressDays.map((day) => {
                const completedDaysArray = streak?.completedDays || [];
                const isDone =
                  completedDaysArray.includes(day) || day <= (streak?.currentStreak || 0);
                const isRewardNode = day === maxDays;
                const isToday =
                  !isDone &&
                  streak?.canScanToday &&
                  day === (streak?.currentStreak || 0) + 1;
                return (
                  <View key={day} style={styles.progressDayWrap}>
                    <View
                      style={[
                        styles.progressDay,
                        isDone && styles.progressDayDone,
                        isToday && styles.progressDayToday,
                        isRewardNode && !isDone && styles.progressDayReward,
                      ]}
                    >
                      <Text
                        style={[
                          styles.progressDayText,
                          isDone && styles.progressDayTextDone,
                          isToday && styles.progressDayTextToday,
                        ]}
                      >
                        {isRewardNode ? "🎁" : isDone ? "✓" : day}
                      </Text>
                    </View>
                    {isToday && <View style={styles.todayDot} />}
                  </View>
                );
              })}
            </View>
          </View>

          {/* ── CTA ── */}
          <TouchableOpacity
            style={[styles.primaryButton, banner.disabled && styles.primaryButtonDisabled]}
            disabled={banner.disabled || !storeId}
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate("scan-receipt", {
                storeId,
                storeName: store?.name || fallbackStoreName,
              })
            }
          >
            <Receipt size={18} color="#FFFFFF" strokeWidth={2.4} />
            <Text style={styles.primaryButtonText}>{banner.buttonLabel}</Text>
          </TouchableOpacity>
        </View>

        {/* ── How it works ── */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={styles.infoIconWrap}>
              <Trophy size={16} color="#166534" strokeWidth={2.3} />
            </View>
            <Text style={styles.sectionTitle}>How it works</Text>
          </View>
          <View style={styles.stepsWrap}>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.infoLine}>Buy coffee or tea from this partner store once per day.</Text>
            </View>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.infoLine}>Scan the receipt on the same day to count it.</Text>
            </View>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.infoLine}>Complete 7 valid days and claim one free coffee.</Text>
            </View>
          </View>
        </View>

        {/* ── History ── */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={styles.infoIconWrap}>
              <History size={16} color="#166534" strokeWidth={2.3} />
            </View>
            <Text style={styles.sectionTitle}>Recent receipt history</Text>
          </View>
          {history.length === 0 ? (
            <View style={styles.emptyHistoryWrap}>
              <Text style={styles.emptyHistoryText}>
                No receipt scans yet. Your next scan will show up here.
              </Text>
            </View>
          ) : (
            history.map((item, index) => {
              const isValid = item.validationStatus === "valid";
              const statusText = isValid
                ? `Day ${item.dayNumber || 1} counted`
                : item.rejectionReason
                ? item.rejectionReason.replace(/_/g, " ")
                : "Rejected";

              return (
                <View key={item._id || `${item.receiptDate}-${index}`} style={styles.historyCard}>
                  <View style={styles.historyTopRow}>
                    <View
                      style={[
                        styles.historyStatusPill,
                        isValid ? styles.historyStatusPillSuccess : styles.historyStatusPillRejected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.historyStatusText,
                          isValid ? styles.historyStatusTextSuccess : styles.historyStatusTextRejected,
                        ]}
                      >
                        {statusText}
                      </Text>
                    </View>
                    <Text style={styles.historyDate}>{formatDate(item.receiptDate || item.createdAt)}</Text>
                  </View>
                  <Text style={styles.historyMerchant}>
                    {item.merchantName || store?.name || fallbackStoreName || "Store receipt"}
                  </Text>
                  <View style={styles.historyMetaRow}>
                    <Text style={styles.historyMetaText}>
                      {item.totalAmount != null ? `$${Number(item.totalAmount).toFixed(2)}` : "Amount unavailable"}
                    </Text>
                    {item.flaggedForReview ? (
                      <View style={styles.reviewBadge}>
                        <Text style={styles.reviewBadgeText}>Needs review</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/* ═══════════════════════════════════════════════
   STYLES — Premium / Engaging / Same color theme
   ═══════════════════════════════════════════════ */
const styles = StyleSheet.create({
  /* ── Layout ── */
  container: {
    flex: 1,
    backgroundColor: "#F1F5F0",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F0",
    paddingHorizontal: 24,
  },
  loadingIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  loadingText: {
    marginTop: 14,
    fontSize: 15,
    color: "#475569",
    fontWeight: "600",
    letterSpacing: 0.2,
  },

  /* ── Header ── */
  header: {
    backgroundColor: "#14532D",
    paddingTop: 48,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#0F2E1A",
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  headerInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  headerIconButtonPlaceholder: {
    width: 40,
    height: 40,
  },
  headerTextWrap: {
    flex: 1,
    marginHorizontal: 14,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    marginTop: 2,
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    fontWeight: "500",
    letterSpacing: 0.1,
  },

  /* ── Scroll ── */
  scrollContent: {
    padding: 14,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 12,
  },

  /* ── Error ── */
  errorCard: {
    backgroundColor: "#FEF2F2",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FECACA",
    padding: 16,
  },
  errorTitle: {
    color: "#991B1B",
    fontSize: 16,
    fontWeight: "800",
  },
  errorText: {
    marginTop: 6,
    color: "#B91C1C",
    fontSize: 14,
    lineHeight: 20,
  },

  /* ── Hero Card ── */
  heroCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "#D1FAE5",
    shadowColor: "#0F2E1A",
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroBadgeText: {
    marginLeft: 5,
    color: "#166534",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  heroTitle: {
    marginTop: 14,
    color: "#0F172A",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  heroDescription: {
    marginTop: 6,
    color: "#64748B",
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0.1,
  },
  heroActions: {
    marginTop: 12,
    flexDirection: "row",
  },
  secondaryActionButton: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#A7F3D0",
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  secondaryActionText: {
    color: "#166534",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  /* ── Stats ── */
  statsRow: {
    flexDirection: "row",
    marginTop: 16,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  statCardAccent: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  statValue: {
    color: "#166534",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  statValueAccent: {
    color: "#14532D",
  },
  statLabel: {
    marginTop: 2,
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },

  /* ── Progress ── */
  progressWrap: {
    marginTop: 18,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  progressMeta: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  sectionTitle: {
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E8F0",
    marginBottom: 10,
    overflow: "hidden",
  },
  progressTrackFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "#22C55E",
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  progressDayWrap: {
    flex: 1,
    alignItems: "center",
  },
  progressDay: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    maxHeight: 44,
  },
  progressDayDone: {
    backgroundColor: "#166534",
    borderColor: "#166534",
    shadowColor: "#166534",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  progressDayText: {
    color: "#94A3B8",
    fontSize: 14,
    fontWeight: "800",
  },
  progressDayTextDone: {
    color: "#FFFFFF",
  },
  progressDayToday: {
    backgroundColor: "#FFFBEB",
    borderColor: "#F59E0B",
    borderWidth: 2,
    shadowColor: "#F59E0B",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  progressDayTextToday: {
    color: "#B45309",
  },
  progressDayReward: {
    backgroundColor: "#FFF7ED",
    borderColor: "#FDBA74",
    borderWidth: 1.5,
  },
  todayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#F59E0B",
    marginTop: 4,
  },

  /* ── Primary CTA ── */
  primaryButton: {
    marginTop: 18,
    backgroundColor: "#EA580C",
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#EA580C",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  primaryButtonDisabled: {
    backgroundColor: "#94A3B8",
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryButtonText: {
    marginLeft: 8,
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.2,
  },

  /* ── Info Cards ── */
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  infoIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D1FAE5",
  },
  stepsWrap: {
    gap: 10,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberText: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "800",
  },
  infoLine: {
    flex: 1,
    color: "#475569",
    fontSize: 14,
    lineHeight: 21,
  },
  emptyHistoryWrap: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  emptyHistoryText: {
    color: "#94A3B8",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },

  /* ── History Cards ── */
  historyCard: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: "#FAFBFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 10,
  },
  historyTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  historyStatusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  historyStatusPillSuccess: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  historyStatusPillRejected: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  historyStatusText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
    letterSpacing: 0.3,
  },
  historyStatusTextSuccess: {
    color: "#166534",
  },
  historyStatusTextRejected: {
    color: "#B91C1C",
  },
  historyDate: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
  },
  historyMerchant: {
    marginTop: 8,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.1,
  },
  historyMetaRow: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  historyMetaText: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "600",
  },
  reviewBadge: {
    backgroundColor: "#FFFBEB",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  reviewBadgeText: {
    color: "#B45309",
    fontSize: 11,
    fontWeight: "700",
  },
});