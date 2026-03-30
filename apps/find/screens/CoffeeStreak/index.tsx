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
} from "../../services/streak";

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
      setStatusData(statusResponse);
      setHistory(historyResponse?.history || []);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "Failed to load Coffee Streak.");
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

    if (streak.status === "completed") {
      return {
        title: "Reward ready",
        description: "Show this screen at the store. A staff member will confirm your free coffee.",
        buttonLabel: "Awaiting Confirmation",
        disabled: true,
      };
    }

    if (streak.status === "redeemed") {
      return {
        title: "Reward confirmed",
        description: "Your next Coffee Streak can start with tomorrow's receipt.",
        buttonLabel: "Next scan tomorrow",
        disabled: true,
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
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <ActivityIndicator size="large" color="#166534" />
        <Text style={styles.loadingText}>Loading Coffee Streak...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.headerIconButton} onPress={() => navigation.goBack()}>
          <ChevronLeft size={22} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Coffee Streak</Text>
          <Text style={styles.headerSubtitle}>
            {store?.name || fallbackStoreName || "Partner store"}
          </Text>
        </View>
        <View style={styles.headerIconButtonPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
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

        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <Coffee size={16} color="#166534" strokeWidth={2.3} />
            <Text style={styles.heroBadgeText}>Partner Reward</Text>
          </View>
          <Text style={styles.heroTitle}>{banner.title}</Text>
          <Text style={styles.heroDescription}>{banner.description}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{streak?.currentStreak || 0}</Text>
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

          <View style={styles.progressWrap}>
            <View style={styles.progressHeader}>
              <Text style={styles.sectionTitle}>7-day progress</Text>
              <Text style={styles.progressMeta}>
                {Math.max(0, streak?.daysRemaining ?? maxDays)} day
                {(streak?.daysRemaining ?? maxDays) === 1 ? "" : "s"} left
              </Text>
            </View>
            <View style={styles.progressRow}>
              {progressDays.map((day) => {
                const isDone = day <= (streak?.currentStreak || 0);
                return (
                  <View
                    key={day}
                    style={[styles.progressDay, isDone && styles.progressDayDone]}
                  >
                    <Text style={[styles.progressDayText, isDone && styles.progressDayTextDone]}>
                      {day}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, banner.disabled && styles.primaryButtonDisabled]}
            disabled={banner.disabled || !storeId}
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

        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Trophy size={18} color="#166534" strokeWidth={2.3} />
            <Text style={styles.sectionTitle}>How it works</Text>
          </View>
          <Text style={styles.infoLine}>Buy coffee or tea from this partner store once per day.</Text>
          <Text style={styles.infoLine}>Scan the receipt on the same day to count it.</Text>
          <Text style={styles.infoLine}>Complete 7 valid days and claim one free coffee.</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <History size={18} color="#166534" strokeWidth={2.3} />
            <Text style={styles.sectionTitle}>Recent receipt history</Text>
          </View>
          {history.length === 0 ? (
            <Text style={styles.emptyHistoryText}>
              No receipt scans yet. Your next scan will show up here.
            </Text>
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
                      <Text style={styles.historyMetaText}>Needs review</Text>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: "#475569",
    fontWeight: "600",
  },
  header: {
    backgroundColor: "#166534",
    paddingTop: 54,
    paddingBottom: 18,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerIconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  headerIconButtonPlaceholder: {
    width: 42,
    height: 42,
  },
  headerTextWrap: {
    flex: 1,
    marginHorizontal: 14,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  headerSubtitle: {
    marginTop: 4,
    color: "rgba(255,255,255,0.85)",
    fontSize: 14,
    fontWeight: "500",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  errorCard: {
    backgroundColor: "#FEF2F2",
    borderRadius: 18,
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
  heroCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "#DCFCE7",
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  heroBadgeText: {
    marginLeft: 6,
    color: "#166534",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  heroTitle: {
    marginTop: 14,
    color: "#0F172A",
    fontSize: 24,
    fontWeight: "800",
  },
  heroDescription: {
    marginTop: 8,
    color: "#475569",
    fontSize: 15,
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: "row",
    marginTop: 18,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  statValue: {
    color: "#166534",
    fontSize: 22,
    fontWeight: "800",
  },
  statLabel: {
    marginTop: 4,
    color: "#64748B",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  progressWrap: {
    marginTop: 20,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  progressMeta: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "700",
  },
  sectionTitle: {
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "800",
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  progressDay: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  progressDayDone: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  progressDayText: {
    color: "#64748B",
    fontSize: 15,
    fontWeight: "800",
  },
  progressDayTextDone: {
    color: "#FFFFFF",
  },
  primaryButton: {
    marginTop: 22,
    backgroundColor: "#166534",
    borderRadius: 18,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonDisabled: {
    backgroundColor: "#94A3B8",
  },
  primaryButtonText: {
    marginLeft: 8,
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  infoLine: {
    color: "#475569",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 8,
  },
  emptyHistoryText: {
    color: "#64748B",
    fontSize: 14,
    lineHeight: 21,
  },
  historyCard: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 12,
  },
  historyTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  historyStatusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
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
    fontSize: 12,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  historyStatusTextSuccess: {
    color: "#166534",
  },
  historyStatusTextRejected: {
    color: "#B91C1C",
  },
  historyDate: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "700",
  },
  historyMerchant: {
    marginTop: 10,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "700",
  },
  historyMetaRow: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  historyMetaText: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
});
