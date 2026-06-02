import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHardwareBack } from "../../hooks/useHardwareBack";
import {
  CS_FIGMA,
  CS_FIGMA_ASSETS,
  csSharedStyles as shared,
  csU,
} from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import {
  CoffeeStreakFigmaHeader,
  CoffeeStreakStatusBar,
  useCoffeeStreakHeaderMetrics,
} from "../CoffeeStreakProgram/CoffeeStreakFigmaHeader";
import { CoffeeStreakActivityEmptyState } from "./CoffeeStreakActivityEmptyState";
import { CoffeeStreakActivityRow } from "./CoffeeStreakActivityRow";
import { CoffeeStreakActivityTabBar } from "./CoffeeStreakActivityTabBar";
import type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";

export type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";
import type {
  OwnerStreakActiveItem,
  OwnerStreakRewardItem,
  OwnerStreakScanTodayItem,
} from "@adipeli/shared-types/src/streakOwner";
import { streakService } from "../../services";


const PAGE_SIZE = 20;
const androidNoFontPadding = Platform.OS === "android" ? { includeFontPadding: false as const } : {};

function cleanAMPM(str: string): string {
  return str
    .replace(/a\.m\./gi, "AM")
    .replace(/p\.m\./gi, "PM")
    .replace(/am/gi, "AM")
    .replace(/pm/gi, "PM");
}


function formatDateOnly(isoOrDateStr: string): string {
  if (!isoOrDateStr) return "";
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDateStr)) {
      const [y, m, d] = isoOrDateStr.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
    const date = new Date(isoOrDateStr);
    if (Number.isNaN(date.getTime())) return isoOrDateStr;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return isoOrDateStr;
  }
}

function formatTimeOnly(isoStr: string): string {
  if (!isoStr) return "";
  if (/(AM|PM)/i.test(isoStr)) {
    return cleanAMPM(isoStr);
  }

  // Handle HH:mm or HH:mm:ss format
  const match = isoStr.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (match) {
    const h24 = parseInt(match[1], 10);
    const m = match[2];
    const ampm = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    return `${h12}:${m} ${ampm}`;
  }

  try {
    const date = new Date(isoStr);
    if (Number.isNaN(date.getTime())) return isoStr;
    const timePart = date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    return cleanAMPM(timePart);
  } catch {
    return isoStr;
  }
}

function formatDateTime(iso: string): string {
  if (!iso) return "";
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    const datePart = date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const timePart = date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    return cleanAMPM(`${datePart}, ${timePart}`);
  } catch {
    return iso;
  }
}

function listSectionTitle(tab: CoffeeStreakHistoryTab): string {
  if (tab === "active") return "Active Streaks";
  if (tab === "rewards") return "Rewards";
  return "Scans Today";
}

export default function CoffeeStreakHistoryScreen() {


  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const { sx, headerBlockH, headerImgH, insetX, contentW } = useCoffeeStreakHeaderMetrics(
    screenW,
    insets.top
  );
  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("CoffeeStreakProgram");
    }
  }, [navigation]);

  useHardwareBack(handleBack);

  const bodyGradH = screenW * (1040 / 428);
  const emptyMinH = Math.max(csU(320, sx), screenH * 0.42);
  const rowGap = csU(12, sx);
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
      // scans today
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
    setItems([]);
    setPage(1);
    setTotal(0);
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

  const renderItem = ({
    item,
    index,
  }: {
    item: OwnerStreakActiveItem | OwnerStreakRewardItem | OwnerStreakScanTodayItem;
    index: number;
  }) => {
    const marginTop = index === 0 ? csU(4, sx) : rowGap;

    if (tab === "active") {
      const row = item as OwnerStreakActiveItem;
      const meta = row.lastScanDate
        ? `Last scan ${formatDateOnly(row.lastScanDate)}`
        : "No scan date";
      return (
        <CoffeeStreakActivityRow
          tab="active"
          customerName={row.customerName}
          streakDay={row.currentStreak}
          sx={sx}
          contentW={contentW}
          marginTop={marginTop}
          metaLine={meta}
          storeName={row.storeName}
        />
      );
    }
    if (tab === "rewards") {
      const row = item as OwnerStreakRewardItem;
      return (
        <CoffeeStreakActivityRow
          tab="rewards"
          customerName={row.customerName}
          sx={sx}
          contentW={contentW}
          marginTop={marginTop}
          metaLine={`Redeemed ${formatDateTime(row.redeemedAt)}`}
          storeName={row.storeName}
        />
      );
    }
    const row = item as OwnerStreakScanTodayItem;
    const scanTime = formatTimeOnly(row.scannedAt);
    const receiptTime = row.receiptTime ? formatTimeOnly(row.receiptTime) : "";
    const meta = `Scanned at ${scanTime}${receiptTime ? ` · Receipt: ${receiptTime}` : ""}`;
    return (
      <CoffeeStreakActivityRow
        tab="scans"
        customerName={row.customerName}
        sx={sx}
        contentW={contentW}
        marginTop={marginTop}
        metaLine={meta}
        storeName={row.storeName}
      />
    );
  };

  const listContextHeader =
    !loading && items.length > 0 ? (
      <View style={[styles.listContextHeader, { paddingTop: csU(12, sx), paddingBottom: csU(14, sx) }]}>
        <Text
          style={[
            shared.sectionKicker,
            { fontSize: csU(16, sx), lineHeight: csU(22, sx) },
          ]}
          {...androidNoFontPadding}
        >
          {listSectionTitle(tab)}
        </Text>
        <Text
          style={[styles.listContextMeta, { fontSize: csU(12, sx), lineHeight: csU(17, sx) }]}
          {...androidNoFontPadding}
        >
          {total <= items.length
            ? `${total} ${total === 1 ? "entry" : "entries"}`
            : `${items.length} of ${total}`}
        </Text>
      </View>
    ) : null;

  return (
    <View style={styles.screenRoot}>
      <CoffeeStreakStatusBar />

      <CoffeeStreakFigmaHeader
        screenW={screenW}
        sx={sx}
        insetX={insetX}
        contentW={contentW}
        headerBlockH={headerBlockH}
        headerImgH={headerImgH}
        insetsTop={insets.top}
        title="Activity"
        subtitle="Who’s streaking, rewards & scans"
        onBack={handleBack}
      />

      <CoffeeStreakActivityTabBar screenW={screenW} sx={sx} tab={tab} onSelect={setTab} />

      <View
        style={styles.body}
      >
        <View style={[styles.bodyGrad, { width: screenW, height: bodyGradH }]} pointerEvents="none">
          <Image
            source={CS_FIGMA_ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
          />
        </View>

        {error && !loading ? (
          <View style={[styles.errorBanner, { marginHorizontal: insetX, marginTop: csU(12, sx) }]}>
            <Text style={styles.errorText} {...androidNoFontPadding}>
              {error}
            </Text>
            <TouchableOpacity onPress={loadFirstPage} style={styles.retryBtn}>
              <Text style={styles.retryText} {...androidNoFontPadding}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading && items.length === 0 ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={CS_FIGMA.liveGreen} />
            <Text style={[styles.loadingHint, { marginTop: csU(16, sx) }]} {...androidNoFontPadding}>
              Loading activity…
            </Text>
          </View>
        ) : (
          <FlatList
            style={styles.listFlex}
            data={items}
            ListHeaderComponent={listContextHeader}
            keyExtractor={(item, index) => {
              const sid = item.storeId;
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
              {
                paddingHorizontal: insetX,
                paddingBottom: Math.max(csU(24, sx), insets.bottom + csU(16, sx)),
              },
              items.length === 0 && styles.listEmpty,
            ]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={CS_FIGMA.liveGreen}
                colors={[CS_FIGMA.liveGreen]}
              />
            }
            onEndReached={onEndReached}
            onEndReachedThreshold={0.35}
            ListEmptyComponent={
              !loading ? (
                <CoffeeStreakActivityEmptyState
                  variant={tab}
                  sx={sx}
                  minHeight={emptyMinH}
                  onScanReward={
                    tab === "rewards"
                      ? () => navigation.navigate("StreakRewardScanner")
                      : undefined
                  }
                />
              ) : null
            }
            ListFooterComponent={
              loadingMore ? (
                <View style={styles.footerLoadWrap}>
                  <ActivityIndicator color={CS_FIGMA.liveGreen} />
                  <Text style={styles.footerLoadText} {...androidNoFontPadding}>
                    Loading more…
                  </Text>
                </View>
              ) : null
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: CS_FIGMA.screenBg,
  },
  body: {
    flex: 1,
    minHeight: 0,
    backgroundColor: CS_FIGMA.screenBg,
  },
  bodyGrad: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
  },
  listFlex: {
    flex: 1,
    zIndex: 1,
  },
  listContent: {
    paddingTop: 4,
  },
  listContextHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  listContextMeta: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
    textTransform: "capitalize",
  },
  listEmpty: {
    flexGrow: 1,
    justifyContent: "center",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    zIndex: 1,
  },
  loadingHint: {
    fontSize: 15,
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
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
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
  },
  errorBanner: {
    marginBottom: 8,
    padding: 14,
    backgroundColor: "rgba(255, 197, 8, 0.12)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CS_FIGMA.rowTagRewardBorder,
    zIndex: 2,
  },
  errorText: {
    color: CS_FIGMA.rowTagRewardText,
    fontSize: 13,
    fontFamily: "Parkinsans_400Regular",
    marginBottom: 8,
  },
  retryBtn: {
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: CS_FIGMA.rowTagRewardBorder,
  },
  retryText: {
    color: CS_FIGMA.rowTagRewardText,
    fontFamily: "Parkinsans_600SemiBold",
    fontSize: 13,
  },
});
