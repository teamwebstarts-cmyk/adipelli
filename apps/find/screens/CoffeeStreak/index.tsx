import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, DeviceEventEmitter,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Coffee, ArrowLeft, Camera, Info, MapPin, ChevronRight } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { colors } from "../../theme/colors";
import { streakService } from "../../services/streak";
import { type IStreakRecord } from "@adipeli/shared-types/src/streakRecord";
import { type IReceiptScan } from "@adipeli/shared-types/src/receiptScan";

const TOTAL_DAYS = 7;

export default function CoffeeStreakScreen() {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [streakRecords, setStreakRecords] = useState<IStreakRecord[]>([]);
  const [history, setHistory] = useState<IReceiptScan[]>([]);
  const [partnerStores, setPartnerStores] = useState<any[]>([]);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [statusResult, historyResult] = await Promise.allSettled([
        streakService.getStatus(),
        streakService.getHistory(),
      ]);
      if (statusResult.status === "fulfilled") {
        setStreakRecords(statusResult.value.records);
        setPartnerStores(statusResult.value.partnerStores);
      }
      if (historyResult.status === "fulfilled") {
        setHistory(historyResult.value);
      }
    } catch (err) {
      console.warn("[CoffeeStreak] fetch error:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const sub = DeviceEventEmitter.addListener("streak_updated", fetchData);
    return () => sub.remove();
  }, [fetchData]);

  const onRefresh = () => { setRefreshing(true); fetchData(); };

  // Get the most relevant active/completed streak
  const activeStreak = streakRecords.find(r => r.status === "active" && r.currentStreak > 0)
    || streakRecords.find(r => r.status === "completed");

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <LinearGradient colors={[colors.primary, colors.primaryDark]} style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <ArrowLeft size={22} color="#fff" />
        </TouchableOpacity>
        <Coffee size={22} color="#fff" />
        <Text style={s.headerTitle}> Coffee Streak</Text>
      </LinearGradient>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        contentContainerStyle={s.scrollContent}
      >
        {/* Progress Card */}
        <View style={s.progressCard}>
          <Text style={s.progressTitle}>
            {activeStreak?.status === "completed"
              ? "🎉 Streak Complete!"
              : activeStreak
              ? `Day ${activeStreak.currentStreak} of ${TOTAL_DAYS}`
              : "Start Your Streak"}
          </Text>
          <View style={s.dotsRow}>
            {Array.from({ length: TOTAL_DAYS }).map((_, i) => {
              const day = activeStreak?.currentStreak || 0;
              const isFilled = i < day;
              const isCompleted = activeStreak?.status === "completed";
              return (
                <View key={i} style={s.dotWrapper}>
                  <View style={[
                    s.dot,
                    isFilled ? s.dotFilled : s.dotEmpty,
                    isCompleted && i === TOTAL_DAYS - 1 ? s.dotReward : null,
                  ]} />
                  <Text style={s.dotLabel}>{i < TOTAL_DAYS - 1 ? `Day ${i + 1}` : "FREE"}</Text>
                </View>
              );
            })}
          </View>

          {activeStreak?.status === "completed" ? (
            <View style={s.rewardBanner}>
              <Text style={s.rewardText}>Visit {(activeStreak as any).storeId?.name || "the store"} to claim your free coffee!</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={s.scanButton}
              onPress={() => navigation.navigate("ScanReceipt")}
              activeOpacity={0.8}
            >
              <Camera size={18} color="#fff" />
              <Text style={s.scanButtonText}> Scan Today's Receipt</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* How It Works */}
        <TouchableOpacity style={s.howItWorks} onPress={() => setShowHowItWorks(!showHowItWorks)}>
          <Info size={16} color={colors.primary} />
          <Text style={s.howItWorksText}> How it works</Text>
          <ChevronRight size={14} color={colors.primary} style={showHowItWorks ? { transform: [{ rotate: "90deg" }] } : undefined} />
        </TouchableOpacity>
        {showHowItWorks && (
          <View style={s.howItWorksContent}>
            <Text style={s.step}>1. Buy coffee at a partner store</Text>
            <Text style={s.step}>2. Scan your receipt in this app</Text>
            <Text style={s.step}>3. Do it 7 days in a row at the same store</Text>
            <Text style={s.step}>4. Get a FREE coffee on day 7!</Text>
            <Text style={s.note}>One scan per day. Same store. Receipt must be from today.</Text>
          </View>
        )}

        {/* Partner Stores */}
        {partnerStores.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Partner Stores</Text>
            {partnerStores.map((store: any) => (
              <View key={store._id} style={s.storeRow}>
                <MapPin size={14} color={colors.primary} />
                <Text style={s.storeName}> {store.name}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Scan History */}
        {history.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Recent Scans</Text>
            {history.slice(0, 10).map((scan: any) => (
              <View key={scan._id} style={s.historyRow}>
                <View>
                  <Text style={s.historyStore}>{scan.storeId?.name || "Store"}</Text>
                  <Text style={s.historyDate}>{scan.receiptData?.receiptDate}</Text>
                </View>
                <View style={[s.statusBadge, scan.validationStatus === "valid" ? s.badgeValid : s.badgePending]}>
                  <Text style={s.statusText}>
                    {scan.validationStatus === "valid" ? `Day ${scan.streakDayAwarded}` : "Under Review"}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row", alignItems: "center", paddingTop: 48, paddingBottom: 16, paddingHorizontal: 16,
  },
  backBtn: { marginRight: 12 },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  scrollContent: { paddingBottom: 32 },
  progressCard: {
    margin: 16, backgroundColor: "#fff", borderRadius: 16, padding: 20,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  progressTitle: { fontSize: 20, fontWeight: "700", color: "#111", textAlign: "center", marginBottom: 16 },
  dotsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20, paddingHorizontal: 4 },
  dotWrapper: { alignItems: "center", flex: 1 },
  dot: { width: 28, height: 28, borderRadius: 14, marginBottom: 4 },
  dotFilled: { backgroundColor: colors.accent },
  dotEmpty: { backgroundColor: "#e5e7eb", borderWidth: 1, borderColor: "#d1d5db" },
  dotReward: { backgroundColor: "#16a34a" },
  dotLabel: { fontSize: 9, color: "#6b7280", fontWeight: "600" },
  scanButton: {
    backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 12,
    flexDirection: "row", justifyContent: "center", alignItems: "center",
  },
  scanButtonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  rewardBanner: {
    backgroundColor: colors.primaryTint, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.primaryTintBorder,
  },
  rewardText: { color: colors.primary, fontSize: 14, fontWeight: "600", textAlign: "center" },
  howItWorks: {
    flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginTop: 8, paddingVertical: 10,
  },
  howItWorksText: { color: colors.primary, fontSize: 14, fontWeight: "600", flex: 1 },
  howItWorksContent: {
    marginHorizontal: 16, backgroundColor: "#fff", borderRadius: 12, padding: 14, marginBottom: 8,
  },
  step: { fontSize: 13, color: "#374151", marginBottom: 6, paddingLeft: 4 },
  note: { fontSize: 12, color: "#9ca3af", marginTop: 4, fontStyle: "italic" },
  section: { marginHorizontal: 16, marginTop: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#111", marginBottom: 10 },
  storeRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#f3f4f6" },
  storeName: { fontSize: 14, color: "#374151" },
  historyRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#f3f4f6",
  },
  historyStore: { fontSize: 14, fontWeight: "600", color: "#111" },
  historyDate: { fontSize: 12, color: "#9ca3af", marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeValid: { backgroundColor: colors.primaryTint },
  badgePending: { backgroundColor: "#fef3c7" },
  statusText: { fontSize: 12, fontWeight: "600", color: "#374151" },
});
