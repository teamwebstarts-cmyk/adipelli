import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import {
  CheckCircle2,
  ChevronLeft,
  Coffee,
  Gift,
  Store,
  Users,
} from "lucide-react-native";
import { streakService, OwnerPendingReward } from "../../services/streak";

type DashboardState = Awaited<ReturnType<typeof streakService.getOwnerDashboard>> | null;

const statMeta = [
  { key: "active", label: "Active", icon: Users },
  { key: "today", label: "Today", icon: Coffee },
  { key: "redeemed", label: "Redeemed", icon: CheckCircle2 },
  { key: "pending", label: "Pending", icon: Gift },
] as const;

export default function CoffeeStreakProgramScreen() {
  const navigation = useNavigation<any>();
  const [dashboard, setDashboard] = useState<DashboardState>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toggleLoading, setToggleLoading] = useState<Record<string, boolean>>({});
  const [confirmLoading, setConfirmLoading] = useState<string | null>(null);

  const loadDashboard = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const data = await streakService.getOwnerDashboard();
      setDashboard(data);
    } catch (error: any) {
      Alert.alert(
        "Coffee Streak",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to load Coffee Streak data."
      );
    } finally {
      if (showSpinner) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard(true);
    }, [loadDashboard])
  );

  const stats = dashboard?.stats || {
    active: 0,
    today: 0,
    redeemed: 0,
    pending: 0,
  };

  const stores = dashboard?.stores || [];
  const pendingRewards = dashboard?.pendingRewards || [];

  const howItWorks = useMemo(
    () => [
      "Turn Coffee Streak on for any store you manage.",
      "Customers scan one coffee receipt per day in the FIND app.",
      `When they hit day ${7}, they appear here as a pending reward.`,
      "Confirm the free coffee after you hand it over in-store.",
    ],
    []
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboard(false);
  };

  const handleToggle = async (storeId: string, enabled: boolean) => {
    const previousStores = stores;
    setToggleLoading((current) => ({ ...current, [storeId]: true }));
    setDashboard((current) =>
      current
        ? {
            ...current,
            stores: current.stores.map((store) =>
              store._id?.toString() === storeId
                ? { ...store, isStreakPartner: enabled }
                : store
            ),
          }
        : current
    );

    try {
      await streakService.toggleStore(storeId, enabled);
      await loadDashboard(false);
    } catch (error: any) {
      setDashboard((current) =>
        current ? { ...current, stores: previousStores } : current
      );
      Alert.alert(
        "Coffee Streak",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to update store program status."
      );
    } finally {
      setToggleLoading((current) => ({ ...current, [storeId]: false }));
    }
  };

  const handleConfirmReward = (reward: OwnerPendingReward) => {
    Alert.alert(
      "Confirm Free Coffee",
      `Mark ${reward.user?.name || "this customer"} as redeemed at ${
        reward.store?.name || "this store"
      }?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            try {
              setConfirmLoading(reward._id);
              await streakService.confirmReward(reward._id);
              await loadDashboard(false);
            } catch (error: any) {
              Alert.alert(
                "Coffee Streak",
                error?.response?.data?.message ||
                  error?.message ||
                  "Failed to confirm this reward."
              );
            } finally {
              setConfirmLoading(null);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ChevronLeft size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Coffee Streak Program</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#166534" />
          <Text style={styles.loadingText}>Loading Coffee Streak data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ChevronLeft size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Coffee Streak Program</Text>
          <Text style={styles.headerSubtitle}>
            Manage loyalty rewards for your customers
          </Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.statsGrid}>
          {statMeta.map((item) => {
            const Icon = item.icon;
            return (
              <View key={item.key} style={styles.statCard}>
                <View style={styles.statIconWrap}>
                  <Icon size={18} color="#166534" />
                </View>
                <Text style={styles.statValue}>
                  {stats[item.key] ?? 0}
                </Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionTitleRow}>
            <Coffee size={18} color="#166534" />
            <Text style={styles.sectionTitle}>How It Works</Text>
          </View>
          {howItWorks.map((line, index) => (
            <View key={line} style={styles.howItem}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>{index + 1}</Text>
              </View>
              <Text style={styles.howText}>{line}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionTitleRow}>
            <Store size={18} color="#166534" />
            <Text style={styles.sectionTitle}>Your Stores</Text>
          </View>

          {stores.length === 0 ? (
            <Text style={styles.emptyText}>
              No managed stores found for this account yet.
            </Text>
          ) : (
            stores.map((store) => {
              const storeId = store._id?.toString() || "";
              return (
                <View key={storeId} style={styles.storeRow}>
                  <View style={styles.storeInfo}>
                    <Text style={styles.storeName}>{store.name || "Unnamed Store"}</Text>
                    <Text style={styles.storeStatus}>
                      {store.isStreakPartner
                        ? "Visible in FIND as a Coffee Streak partner"
                        : "Coffee Streak is currently off"}
                    </Text>
                  </View>
                  {toggleLoading[storeId] ? (
                    <ActivityIndicator size="small" color="#166534" />
                  ) : (
                    <Switch
                      value={!!store.isStreakPartner}
                      onValueChange={(enabled) => handleToggle(storeId, enabled)}
                      trackColor={{ false: "#D1D5DB", true: "#86EFAC" }}
                      thumbColor={store.isStreakPartner ? "#166534" : "#F9FAFB"}
                    />
                  )}
                </View>
              );
            })
          )}
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionTitleRow}>
            <Gift size={18} color="#166534" />
            <Text style={styles.sectionTitle}>Pending Rewards</Text>
          </View>

          {pendingRewards.length === 0 ? (
            <Text style={styles.emptyText}>
              No pending rewards. Completed streaks will appear here for you to confirm.
            </Text>
          ) : (
            pendingRewards.map((reward) => (
              <View key={reward._id} style={styles.rewardCard}>
                <View style={styles.rewardInfo}>
                  <Text style={styles.rewardName}>
                    {reward.user?.name || "Customer"}
                  </Text>
                  <Text style={styles.rewardMeta}>
                    {reward.store?.name || "Store"} • Day {reward.currentStreak}
                  </Text>
                  {reward.rewardIssuedAt ? (
                    <Text style={styles.rewardMeta}>
                      Completed {new Date(reward.rewardIssuedAt).toLocaleDateString()}
                    </Text>
                  ) : null}
                </View>
                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={() => handleConfirmReward(reward)}
                  disabled={confirmLoading === reward._id}
                >
                  {confirmLoading === reward._id ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.confirmButtonText}>
                      Confirm - Coffee Given
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    backgroundColor: "#166534",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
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
    color: "rgba(255,255,255,0.88)",
    fontSize: 12,
    marginTop: 2,
  },
  headerSpacer: {
    width: 42,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCard: {
    width: "47%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 0.7,
    fontWeight: "700",
  },
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#111827",
  },
  howItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 1,
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#166534",
  },
  howText: {
    flex: 1,
    color: "#374151",
    fontSize: 14,
    lineHeight: 20,
  },
  storeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  storeInfo: {
    flex: 1,
    marginRight: 14,
  },
  storeName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  storeStatus: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
    lineHeight: 18,
  },
  rewardCard: {
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 14,
    marginTop: 2,
  },
  rewardInfo: {
    marginBottom: 12,
  },
  rewardName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  rewardMeta: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 3,
  },
  confirmButton: {
    backgroundColor: "#166534",
    borderRadius: 14,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  emptyText: {
    color: "#6B7280",
    fontSize: 14,
    lineHeight: 20,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#6B7280",
    fontSize: 14,
  },
});
