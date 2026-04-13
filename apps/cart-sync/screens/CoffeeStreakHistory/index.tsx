import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { ChevronLeft, Flame, History, Trophy, TrendingUp } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type {
  OwnerStreakActiveItem,
  OwnerStreakRewardItem,
  OwnerStreakScanTodayItem,
} from "@adipeli/shared-types/src/streakOwner";
import { streakService } from "../../services";
import { isSmallScreen } from "../../utils/responsive";

const BRAND_GREEN = "#166534";
const PAGE_SIZE = 20;

export type CoffeeStreakHistoryTab = "active" | "rewards" | "scans";

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function CoffeeStreakHistoryScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const raw = route.params?.initialTab as string | undefined;
  const initialTab: CoffeeStreakHistoryTab =
    raw === "rewards" || raw === "scans" ? raw : "active";

  const [tab, setTab] = useState<CoffeeStreakHistoryTab>(initialTab);
  const [items, setItems] = useState<
    (OwnerStreakActiveItem | OwnerStreakRewardItem | OwnerStreakScanTodayItem)[]
  >([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(
    async (pageNum: number, append: boolean) => {
      const params = { page: pageNum, limit: PAGE_SIZE };
      if (tab === "active") {
        const res = await streakService.getOwnerActiveStreaks(params);
        setTotal(res.total);
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        return;
      }
      if (tab === "rewards") {
        const res = await streakService.getOwnerRewardsHistory(params);
        setTotal(res.total);
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        return;
      }
      const res = await streakService.getOwnerScansToday(params);
      setTotal(res.total);
      setItems((prev) => (append ? [...prev, ...res.items] : res.items));
    },
    [tab]
  );

  const loadFirstPage = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      await fetchPage(1, false);
      setPage(1);
    } catch (e: any) {
      setError(
        e?.response?.data?.message || e?.message || "Could not load activity."
      );
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchPage]);

  useEffect(() => {
    loadFirstPage();
  }, [tab, loadFirstPage]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadFirstPage();
  }, [loadFirstPage]);

  const onEndReached = useCallback(async () => {
    if (loading || loadingMore || items.length >= total) return;
    setLoadingMore(true);
    setError(null);
    const next = page + 1;
    try {
      await fetchPage(next, true);
      setPage(next);
    } catch (e: any) {
      setError(
        e?.response?.data?.message || e?.message || "Could not load more."
      );
    } finally {
      setLoadingMore(false);
    }
  }, [loading, loadingMore, items.length, total, page, fetchPage]);

  const tabs: { key: CoffeeStreakHistoryTab; label: string; Icon: typeof Flame }[] = [
    { key: "active", label: "Active", Icon: Flame },
    { key: "rewards", label: "Rewards", Icon: Trophy },
    { key: "scans", label: "Today", Icon: TrendingUp },
  ];

  const renderItem = ({
    item,
  }: {
    item: OwnerStreakActiveItem | OwnerStreakRewardItem | OwnerStreakScanTodayItem;
  }) => {
    if (tab === "active") {
      const row = item as OwnerStreakActiveItem;
      return (
        <View style={styles.row}>
          <View style={styles.rowIcon}>
            <Flame size={18} color={BRAND_GREEN} />
          </View>
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle}>{row.customerName}</Text>
            <Text style={styles.rowMeta}>
              Day {row.currentStreak} streak
              {row.lastScanDate ? ` · Last scan ${row.lastScanDate}` : ""}
            </Text>
            {row.storeName ? (
              <Text style={styles.rowStore}>{row.storeName}</Text>
            ) : null}
          </View>
        </View>
      );
    }
    if (tab === "rewards") {
      const row = item as OwnerStreakRewardItem;
      return (
        <View style={styles.row}>
          <View style={[styles.rowIcon, styles.rowIconAmber]}>
            <Trophy size={18} color="#B45309" />
          </View>
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle}>{row.customerName}</Text>
            <Text style={styles.rowMeta}>Claimed {formatDateTime(row.redeemedAt)}</Text>
            {row.storeName ? (
              <Text style={styles.rowStore}>{row.storeName}</Text>
            ) : null}
          </View>
        </View>
      );
    }
    const row = item as OwnerStreakScanTodayItem;
    return (
      <View style={styles.row}>
        <View style={[styles.rowIcon, styles.rowIconTeal]}>
          <TrendingUp size={18} color="#0E7490" />
        </View>
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle}>{row.customerName}</Text>
          <Text style={styles.rowMeta}>
            Scanned {formatDateTime(row.scannedAt)}
            {row.receiptTime ? ` · Receipt ${row.receiptTime}` : ""}
          </Text>
          {row.storeName ? (
            <Text style={styles.rowStore}>{row.storeName}</Text>
          ) : null}
        </View>
      </View>
    );
  };

  const emptyCopy =
    tab === "active"
      ? "No active streaks right now."
      : tab === "rewards"
        ? "No rewards claimed yet."
        : "No valid scans today yet.";

  return (
    <View style={styles.screenRoot}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND_GREEN} />

      <View style={styles.header}>
        <View style={[styles.headerCircle, { top: -40, right: -30 }]} />
        <View style={[styles.headerCircle, { bottom: -50, left: -40, opacity: 0.5 }]} />
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.85}
          >
            <ChevronLeft size={22} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerTitleBlock}>
            <View style={styles.headerTitleRow}>
              <History size={20} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.headerTitle}>Activity</Text>
            </View>
            <Text style={styles.headerSubtitle}>Streaks, rewards, and today&apos;s scans</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
      </View>

      <View style={styles.body}>
        {error && !loading ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={loadFirstPage} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading && items.length === 0 ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={BRAND_GREEN} />
          </View>
        ) : (
          <FlatList
            style={styles.listFlex}
            data={items}
            keyExtractor={(item, index) => {
              const sid = "storeId" in item ? item.storeId : "";
              const t =
                tab === "active"
                  ? (item as OwnerStreakActiveItem).customerName
                  : tab === "rewards"
                    ? (item as OwnerStreakRewardItem).redeemedAt
                    : (item as OwnerStreakScanTodayItem).scannedAt;
              return `${tab}-${sid}-${t}-${index}`;
            }}
            renderItem={renderItem}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: 12 },
              items.length === 0 && styles.listEmpty,
            ]}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={BRAND_GREEN} />
            }
            onEndReached={onEndReached}
            onEndReachedThreshold={0.35}
            ListEmptyComponent={
              !loading ? (
                <Text style={styles.emptyText}>{emptyCopy}</Text>
              ) : null
            }
            ListFooterComponent={
              loadingMore ? (
                <ActivityIndicator style={styles.footerSpinner} color={BRAND_GREEN} />
              ) : null
            }
          />
        )}
      </View>

      <View
        style={[
          styles.bottomTabBar,
          { paddingBottom: Math.max(10, insets.bottom) },
        ]}
      >
        {tabs.map(({ key, label, Icon }) => {
          const active = tab === key;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.bottomTab, active && styles.bottomTabActive]}
              onPress={() => setTab(key)}
              activeOpacity={0.75}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Icon
                size={22}
                color={active ? BRAND_GREEN : "#94A3B8"}
                strokeWidth={active ? 2.4 : 2}
              />
              <Text style={[styles.bottomTabLabel, active && styles.bottomTabLabelActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    backgroundColor: BRAND_GREEN,
    paddingTop: 50,
    paddingBottom: isSmallScreen ? 16 : 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: BRAND_GREEN,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    position: "relative",
    overflow: "hidden",
  },
  headerCircle: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative",
    zIndex: 2,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  headerTitleBlock: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 8,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerTitle: {
    fontSize: isSmallScreen ? 20 : 22,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "rgba(255,255,255,0.88)",
    textAlign: "center",
  },
  headerSpacer: {
    width: 50,
  },
  body: {
    flex: 1,
    minHeight: 0,
  },
  listFlex: {
    flex: 1,
  },
  bottomTabBar: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: "#FFFFFF",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E2E8F0",
    paddingTop: 8,
    paddingHorizontal: 4,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 16,
  },
  bottomTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    borderRadius: 12,
    marginHorizontal: 2,
  },
  bottomTabActive: {
    backgroundColor: "#F0FDF4",
  },
  bottomTabLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    letterSpacing: -0.2,
  },
  bottomTabLabelActive: {
    color: BRAND_GREEN,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  listEmpty: {
    flexGrow: 1,
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  rowIconAmber: {
    backgroundColor: "#FEF3C7",
  },
  rowIconTeal: {
    backgroundColor: "#CFFAFE",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  rowMeta: {
    marginTop: 4,
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
  },
  rowStore: {
    marginTop: 4,
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "500",
  },
  emptyText: {
    textAlign: "center",
    fontSize: 15,
    color: "#64748B",
    paddingHorizontal: 24,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  footerSpinner: {
    paddingVertical: 16,
  },
  errorBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 8,
    padding: 12,
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorText: {
    color: "#B91C1C",
    fontSize: 13,
    marginBottom: 8,
  },
  retryBtn: {
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  retryText: {
    color: "#B91C1C",
    fontWeight: "600",
    fontSize: 13,
  },
});
