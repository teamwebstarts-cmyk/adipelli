import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { fetchWithCache, invalidateQuery, queryKeys, queryTTL } from '@/hooks/query';
import { invalidateCoinCaches } from '@/hooks/useDisplayCoinBalance';
import {
  walletService,
  type WithdrawalRecord,
  type WithdrawalStatus,
} from '@/services';

import {
  WITHDRAW_HISTORY_COPY,
  WITHDRAW_HISTORY_LAYOUT,
  type WithdrawHistoryFilter,
} from './withdrawHistoryScreenAssets';
import {
  WithdrawHistoryFilterBar,
  WithdrawHistoryItemCard,
  WithdrawHistorySkeleton,
  WithdrawHistorySummaryCard,
} from './withdrawHistoryFigmaUi';

// ─── Types ────────────────────────────────────────────────────────────────────

type NavProp = NativeStackNavigationProp<any, 'WithdrawHistory'>;

const PAGE_LIMIT = 20;

// Maps a status to a filter bucket.
function statusMatchesFilter(
  status: WithdrawalStatus,
  filter: WithdrawHistoryFilter,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'pending') return status === 'pending' || status === 'processing';
  // completed
  return status === 'completed' || status === 'failed';
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function WithdrawHistoryScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = WITHDRAW_HISTORY_LAYOUT;

  const [allRecords, setAllRecords] = useState<WithdrawalRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [filter, setFilter] = useState<WithdrawHistoryFilter>('all');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // ── Fetch ─────────────────────────────────────────────────────────────────

  const fetchWithdrawals = useCallback(
    async (pageNum: number, replace = false) => {
      try {
        const res = await fetchWithCache(
          queryKeys.withdrawalHistory(pageNum, PAGE_LIMIT),
          () => walletService.getWithdrawalHistory(pageNum, PAGE_LIMIT),
          { staleTime: queryTTL.nearRealtime },
        );
        const incoming = res.withdrawals ?? [];
        const realTotal = res.total ?? 0;

        setTotal(realTotal);
        setAllRecords((prev) => (replace ? incoming : [...prev, ...incoming]));
        setHasMore(
          incoming.length === PAGE_LIMIT &&
          (replace
            ? incoming.length
            : allRecords.length + incoming.length) < realTotal,
        );
      } catch (err) {
        console.warn('[WithdrawHistory] Fetch error:', err);
        if (pageNum === 1) {
          setAllRecords([]);
          setTotal(0);
        }
        setHasMore(false);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [allRecords.length],
  );

  useFocusEffect(
    useCallback(() => {
      setPage(1);
      setIsLoading(true);
      setAllRecords([]);
      fetchWithdrawals(1, true);
    }, [fetchWithdrawals]),
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    setPage(1);
    fetchWithdrawals(1, true);
  }, [fetchWithdrawals]);

  const onLoadMore = useCallback(() => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    fetchWithdrawals(nextPage);
  }, [isLoadingMore, hasMore, page, fetchWithdrawals]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  // ── Cancel ────────────────────────────────────────────────────────────────

  const handleCancel = useCallback(
    (record: WithdrawalRecord) => {
      Alert.alert(
        WITHDRAW_HISTORY_COPY.cancelConfirmTitle,
        WITHDRAW_HISTORY_COPY.cancelConfirmMessage,
        [
          {
            text: WITHDRAW_HISTORY_COPY.cancelConfirmDismiss,
            style: 'cancel',
          },
          {
            text: WITHDRAW_HISTORY_COPY.cancelConfirmAction,
            style: 'destructive',
            onPress: async () => {
              setCancellingId(record._id);
              try {
                const res = await walletService.cancelWithdrawal(record._id);
                if (res?.success) {
                  Alert.alert(
                    WITHDRAW_HISTORY_COPY.cancelSuccessTitle,
                    WITHDRAW_HISTORY_COPY.cancelSuccessMessage,
                  );
                  invalidateQuery(queryKeys.walletBalance());
                  invalidateCoinCaches();
                  // Optimistic: drop the row from local list, re-fetch the page 1.
                  setPage(1);
                  setIsRefreshing(true);
                  await fetchWithdrawals(1, true);
                } else {
                  Alert.alert(
                    WITHDRAW_HISTORY_COPY.cancelErrorTitle,
                    res?.message || 'Please try again later.',
                  );
                }
              } catch (err: any) {
                Alert.alert(
                  WITHDRAW_HISTORY_COPY.cancelErrorTitle,
                  err?.message || 'Could not cancel the withdrawal.',
                );
              } finally {
                setCancellingId(null);
              }
            },
          },
        ],
      );
    },
    [fetchWithdrawals],
  );

  // ── Computed values ────────────────────────────────────────────────────────

  const completedAmount = useMemo(() => {
    return allRecords
      .filter((r) => r.status === 'completed')
      .reduce((sum, r) => sum + (r.amount ?? 0), 0);
  }, [allRecords]);

  const pendingCount = useMemo(() => {
    return allRecords.filter(
      (r) => r.status === 'pending' || r.status === 'processing',
    ).length;
  }, [allRecords]);

  const filteredRecords = useMemo(() => {
    return allRecords.filter((r) => statusMatchesFilter(r.status, filter));
  }, [allRecords, filter]);

  // ── Styles ────────────────────────────────────────────────────────────────

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        content: {
          flex: 1,
        },
        headerBlock: {
          paddingTop: insets.top + u(16),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginTop: u(layout.titleGapAfterBackButton),
          ...Platform.select({ android: { includeFontPadding: false } }),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(6),
          marginBottom: u(16),
          ...Platform.select({ android: { includeFontPadding: false } }),
        },
        listContent: {
          paddingBottom: insets.bottom + u(32),
          paddingHorizontal: u(layout.contentPadX),
        },
        emptyWrap: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: u(layout.emptyWrapMinHeight),
          paddingBottom: u(layout.emptyWrapPadBottom),
        },
        footerLoader: {
          alignItems: 'center',
          paddingVertical: u(16),
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  // ── List header ───────────────────────────────────────────────────────────

  const ListHeader = useMemo(
    () => (
      <>
        {/* Screen header */}
        <View style={styles.headerBlock}>
          <SettingsBackButton u={u} onPress={handleBack} />
          <Text style={styles.title}>{WITHDRAW_HISTORY_COPY.title}</Text>
          <Text style={styles.subtitle}>{WITHDRAW_HISTORY_COPY.subtitle}</Text>
        </View>

        {/* Summary card */}
        {!isLoading && (
          <WithdrawHistorySummaryCard
            u={u}
            totalWithdrawn={`$${completedAmount.toFixed(2)}`}
            pendingCount={pendingCount}
          />
        )}

        {/* Filter bar */}
        {!isLoading && (
          <View style={{ marginTop: u(0) }}>
            <WithdrawHistoryFilterBar u={u} active={filter} onChange={setFilter} />
          </View>
        )}
      </>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isLoading, completedAmount, pendingCount, filter, u, styles],
  );

  // ── Footer spinner ────────────────────────────────────────────────────────

  const ListFooter = isLoadingMore ? (
    <View style={styles.footerLoader}>
      <ActivityIndicator size="small" color="#fe5200" />
    </View>
  ) : null;

  // ── Empty state ───────────────────────────────────────────────────────────

  const ListEmpty = useMemo(() => {
    if (isLoading) {
      return <WithdrawHistorySkeleton u={u} />;
    }
    if (filter !== 'all' && allRecords.length > 0) {
      // The user filtered down to zero rows but there IS history.
      return (
        <View style={styles.emptyWrap}>
          <FyngoEmptyState
            u={u}
            title={`No ${filter === 'pending' ? 'Pending' : 'Completed'} Withdrawals`}
            description={
              filter === 'pending'
                ? 'You have no pending payouts right now.'
                : 'No completed or failed payouts to show.'
            }
          />
        </View>
      );
    }
    return (
      <View style={styles.emptyWrap}>
        <FyngoEmptyState
          u={u}
          title={WITHDRAW_HISTORY_COPY.emptyTitle}
          description={WITHDRAW_HISTORY_COPY.emptyDescription}
        />
      </View>
    );
  }, [isLoading, u, styles.emptyWrap, filter, allRecords.length]);

  // ── Render ────────────────────────────────────────────────────────────────

  const dataForList = isLoading ? [] : filteredRecords;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Background layers */}
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <FlatList<WithdrawalRecord>
        style={styles.content}
        contentContainerStyle={styles.listContent}
        data={dataForList}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <WithdrawHistoryItemCard
            u={u}
            record={item}
            onCancel={handleCancel}
            cancelInFlight={cancellingId === item._id}
          />
        )}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        ListFooterComponent={ListFooter}
        showsVerticalScrollIndicator={false}
        bounces
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#fe5200"
            colors={['#fe5200']}
          />
        }
        onEndReached={filter === 'all' ? onLoadMore : undefined}
        onEndReachedThreshold={0.3}
      />
    </View>
  );
}
