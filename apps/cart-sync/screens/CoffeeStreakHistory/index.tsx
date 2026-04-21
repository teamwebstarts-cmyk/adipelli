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
import { LinearGradient } from "expo-linear-gradient";
import { Camera, Flame, Trophy, TrendingUp } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SettingsFlowHeader } from "../../components/SettingsFlowHeader";
import { COFFEE_STREAK } from "../../styles/coffeeStreakTheme";
import type {
  OwnerStreakActiveItem,
  OwnerStreakRewardItem,
  OwnerStreakScanTodayItem,
} from "@adipeli/shared-types/src/streakOwner";
import { streakService } from "../../services";
import { isSmallScreen } from "../../utils/responsive";

const BRAND_GREEN = COFFEE_STREAK.green;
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

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
      const initials = initialsFromName(row.customerName || "");
      return (
        <View style={styles.row}>
          <View style={[styles.rowAvatar, styles.rowAvatarGreen]}>
            <Text style={styles.rowAvatarText}>{initials}</Text>
          </View>
          <View style={styles.rowBody}>
            <View style={styles.rowTitleRow}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {row.customerName}
              </Text>
              <View style={styles.badgeGreen}>
                <Text style={styles.badgeGreenText}>Day {row.currentStreak}</Text>
              </View>
            </View>
            <Text style={styles.rowMeta} numberOfLines={2}>
              {row.lastScanDate ? `Last scan ${row.lastScanDate}` : "No scan date"}
            </Text>
            {row.storeName ? (
              <Text style={styles.rowStore} numberOfLines={1}>
                {row.storeName}
              </Text>
            ) : null}
          </View>
          <Flame size={18} color={COFFEE_STREAK.successBorder} strokeWidth={2} style={styles.rowTrailingIcon} />
        </View>
      );
    }
    if (tab === "rewards") {
      const row = item as OwnerStreakRewardItem;
      const initials = initialsFromName(row.customerName || "");
      return (
        <View style={styles.row}>
          <View style={[styles.rowAvatar, styles.rowAvatarAmber]}>
            <Text style={[styles.rowAvatarText, styles.rowAvatarTextAmber]}>{initials}</Text>
          </View>
          <View style={styles.rowBody}>
            <View style={styles.rowTitleRow}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {row.customerName}
              </Text>
              <View style={styles.badgeAmber}>
                <Trophy size={11} color={COFFEE_STREAK.warningIcon} strokeWidth={2.5} />
                <Text style={styles.badgeAmberText}>Reward</Text>
              </View>
            </View>
            <Text style={styles.rowMeta} numberOfLines={2}>
              {formatDateTime(row.redeemedAt)}
            </Text>
            {row.storeName ? (
              <Text style={styles.rowStore} numberOfLines={1}>
                {row.storeName}
              </Text>
            ) : null}
          </View>
        </View>
      );
    }
    const row = item as OwnerStreakScanTodayItem;
    const initials = initialsFromName(row.customerName || "");
    return (
      <View style={styles.row}>
        <View style={[styles.rowAvatar, styles.rowAvatarTeal]}>
          <Text style={[styles.rowAvatarText, styles.rowAvatarTextTeal]}>{initials}</Text>
        </View>
        <View style={styles.rowBody}>
          <View style={styles.rowTitleRow}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              {row.customerName}
            </Text>
            <View style={styles.badgeTeal}>
              <Text style={styles.badgeTealText}>Today</Text>
            </View>
          </View>
          <Text style={styles.rowMeta} numberOfLines={2}>
            {formatDateTime(row.scannedAt)}
            {row.receiptTime ? ` · ${row.receiptTime}` : ""}
          </Text>
          {row.storeName ? (
            <Text style={styles.rowStore} numberOfLines={1}>
              {row.storeName}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  const listContextHeader =
    !loading && items.length > 0 ? (
      <View style={styles.listContextHeader}>
        <Text style={styles.listContextLabel}>
          {tab === "active"
            ? "Active streaks"
            : tab === "rewards"
              ? "Rewards"
              : "Scans today"}
        </Text>
        <Text style={styles.listContextMeta}>
          {total <= items.length
            ? `${total} ${total === 1 ? "entry" : "entries"}`
            : `${items.length} of ${total}`}
        </Text>
      </View>
    ) : null;

  const emptyConfig =
    tab === "active"
      ? {
          Icon: Flame,
          title: "No active streaks",
          sub: "Customers building a streak in Find will appear here.",
          gradient: ["#DCFCE7", "#ECFDF5"] as const,
          iconColor: BRAND_GREEN,
          cta: null as null | "scanner",
        }
      : tab === "rewards"
        ? {
            Icon: Trophy,
            title: "No rewards yet",
            sub: "Scan a customer’s reward barcode when they claim a free drink.",
            gradient: ["#FEF3C7", "#FFFBEB"] as const,
            iconColor: COFFEE_STREAK.warningIcon,
            cta: "scanner" as const,
          }
        : {
            Icon: TrendingUp,
            title: "No scans today",
            sub: "Today’s valid receipt scans from Find show up here.",
            gradient: ["#CFFAFE", "#ECFEFF"] as const,
            iconColor: COFFEE_STREAK.infoIcon,
            cta: null as null | "scanner",
          };
  const EmptyStateIcon = emptyConfig.Icon;

  return (
    <View style={styles.screenRoot}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND_GREEN} />

      <SettingsFlowHeader title="Activity" subtitle="Who’s streaking, rewards & scans" />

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
            <Text style={styles.loadingHint}>Loading activity…</Text>
          </View>
        ) : (
          <FlatList
            style={styles.listFlex}
            data={items}
            ListHeaderComponent={listContextHeader}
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
                <View style={styles.emptyWrap}>
                  <View style={styles.emptyCard}>
                    <LinearGradient
                      colors={[...emptyConfig.gradient]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.emptyIconGradient}
                    >
                      <View style={styles.emptyIconInner}>
                        <EmptyStateIcon size={32} color={emptyConfig.iconColor} strokeWidth={2.2} />
                      </View>
                    </LinearGradient>
                    <Text style={styles.emptyTitle}>{emptyConfig.title}</Text>
                    <Text style={styles.emptySub}>{emptyConfig.sub}</Text>
                    {emptyConfig.cta === "scanner" ? (
                      <TouchableOpacity
                        style={styles.emptyCtaWrap}
                        onPress={() => navigation.navigate("StreakRewardScanner")}
                        activeOpacity={0.92}
                      >
                        <LinearGradient
                          colors={[...COFFEE_STREAK.gradientPrimary]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.emptyCta}
                        >
                          <Camera size={18} color="#FFFFFF" strokeWidth={2.2} />
                          <Text style={styles.emptyCtaText}>Scan reward</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    ) : null}
                    <View style={styles.emptyRefreshHint}>
                      <Text style={styles.emptyRefreshText}>Pull down to refresh</Text>
                    </View>
                  </View>
                </View>
              ) : null
            }
            ListFooterComponent={
              loadingMore ? (
                <View style={styles.footerLoadWrap}>
                  <ActivityIndicator color={BRAND_GREEN} />
                  <Text style={styles.footerLoadText}>Loading more…</Text>
                </View>
              ) : null
            }
          />
        )}
      </View>

      <View
        style={[
          styles.bottomTabOuter,
          { paddingBottom: Math.max(12, insets.bottom) },
        ]}
      >
        <View style={styles.bottomTabBar}>
          {tabs.map(({ key, label, Icon }) => {
            const active = tab === key;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.bottomTab, active && styles.bottomTabActive]}
                onPress={() => setTab(key)}
                activeOpacity={0.85}
                accessibilityRole="tab"
                accessibilityLabel={`${label} tab`}
                accessibilityState={{ selected: active }}
              >
                <Icon
                  size={19}
                  color={active ? "#FFFFFF" : COFFEE_STREAK.textSecondary}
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
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: COFFEE_STREAK.pageBg,
  },
  body: {
    flex: 1,
    minHeight: 0,
  },
  listFlex: {
    flex: 1,
  },
  bottomTabOuter: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    paddingTop: 10,
    backgroundColor: "transparent",
  },
  bottomTabBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COFFEE_STREAK.surfaceMuted,
    borderRadius: 20,
    padding: 4,
    borderWidth: 1,
    borderColor: COFFEE_STREAK.border,
  },
  bottomTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    borderRadius: 16,
  },
  bottomTabActive: {
    backgroundColor: BRAND_GREEN,
  },
  bottomTabLabel: {
    marginTop: 5,
    fontSize: 11,
    fontWeight: "800",
    color: COFFEE_STREAK.textSecondary,
    letterSpacing: 0.15,
  },
  bottomTabLabelActive: {
    color: "#FFFFFF",
  },
  listContent: {
    paddingHorizontal: isSmallScreen ? 16 : 18,
    paddingTop: 8,
    paddingBottom: 16,
  },
  listContextHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingTop: 8,
    paddingBottom: 14,
    marginBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COFFEE_STREAK.border,
  },
  listContextLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COFFEE_STREAK.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  listContextMeta: {
    fontSize: 13,
    fontWeight: "800",
    color: COFFEE_STREAK.text,
    letterSpacing: -0.2,
  },
  listEmpty: {
    flexGrow: 1,
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COFFEE_STREAK.surface,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COFFEE_STREAK.border,
  },
  rowAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  rowAvatarGreen: {
    backgroundColor: COFFEE_STREAK.success,
    borderWidth: 1,
    borderColor: COFFEE_STREAK.successBorder,
  },
  rowAvatarAmber: {
    backgroundColor: COFFEE_STREAK.warning,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  rowAvatarTeal: {
    backgroundColor: COFFEE_STREAK.info,
    borderWidth: 1,
    borderColor: "#A5F3FC",
  },
  rowAvatarText: {
    fontSize: 17,
    fontWeight: "800",
    color: BRAND_GREEN,
    letterSpacing: -0.5,
  },
  rowAvatarTextAmber: {
    color: COFFEE_STREAK.warningIcon,
  },
  rowAvatarTextTeal: {
    color: COFFEE_STREAK.infoIcon,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  rowTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: COFFEE_STREAK.text,
    letterSpacing: -0.25,
  },
  rowMeta: {
    fontSize: 13,
    color: COFFEE_STREAK.textMuted,
    lineHeight: 19,
    fontWeight: "500",
  },
  rowStore: {
    marginTop: 6,
    fontSize: 12,
    color: COFFEE_STREAK.textSubtle,
    fontWeight: "600",
  },
  badgeGreen: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COFFEE_STREAK.success,
    borderWidth: 1,
    borderColor: COFFEE_STREAK.successBorder,
  },
  badgeGreenText: {
    fontSize: 11,
    fontWeight: "800",
    color: COFFEE_STREAK.greenDark,
    letterSpacing: -0.1,
  },
  badgeAmber: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COFFEE_STREAK.warning,
    borderWidth: 1,
    borderColor: "#FCD34D",
  },
  badgeAmberText: {
    fontSize: 11,
    fontWeight: "800",
    color: COFFEE_STREAK.warningIcon,
  },
  badgeTeal: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COFFEE_STREAK.info,
    borderWidth: 1,
    borderColor: "#67E8F9",
  },
  badgeTealText: {
    fontSize: 11,
    fontWeight: "800",
    color: COFFEE_STREAK.infoIcon,
  },
  rowTrailingIcon: {
    marginLeft: 6,
    opacity: 0.85,
  },
  emptyWrap: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: isSmallScreen ? 20 : 24,
    paddingVertical: 32,
  },
  emptyCard: {
    backgroundColor: "transparent",
    borderRadius: 24,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: "center",
    borderWidth: 0,
    maxWidth: 400,
    width: "100%",
    alignSelf: "center",
  },
  emptyIconGradient: {
    width: 88,
    height: 88,
    borderRadius: 28,
    padding: 3,
    marginBottom: 22,
  },
  emptyIconInner: {
    flex: 1,
    borderRadius: 25,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COFFEE_STREAK.text,
    textAlign: "center",
    letterSpacing: -0.4,
    marginBottom: 10,
  },
  emptySub: {
    fontSize: 15,
    color: COFFEE_STREAK.textMuted,
    textAlign: "center",
    lineHeight: 22,
    fontWeight: "500",
    paddingHorizontal: 4,
  },
  emptyCtaWrap: {
    marginTop: 22,
    borderRadius: 16,
    overflow: "hidden",
    minWidth: 212,
    alignSelf: "center",
  },
  emptyCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 15,
    paddingHorizontal: 24,
  },
  emptyCtaText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  emptyRefreshHint: {
    marginTop: 20,
    paddingTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COFFEE_STREAK.border,
    width: "100%",
    alignItems: "center",
  },
  emptyRefreshText: {
    fontSize: 12,
    fontWeight: "600",
    color: COFFEE_STREAK.textSubtle,
    letterSpacing: 0.2,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  loadingHint: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: "600",
    color: COFFEE_STREAK.textMuted,
  },
  footerLoadWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 22,
  },
  footerLoadText: {
    fontSize: 13,
    fontWeight: "600",
    color: COFFEE_STREAK.textMuted,
  },
  errorBanner: {
    marginHorizontal: isSmallScreen ? 16 : 18,
    marginTop: 12,
    marginBottom: 8,
    padding: 14,
    backgroundColor: COFFEE_STREAK.dangerTint,
    borderRadius: 14,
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
