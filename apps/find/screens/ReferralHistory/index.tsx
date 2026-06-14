import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { fetchWithCache, queryKeys, queryTTL } from '@/hooks/query';
import { referralService, type ReferralRecord } from '@/services';

import { REFERRAL_HISTORY_COPY, REFERRAL_HISTORY_LAYOUT } from './referralHistoryScreenAssets';
import {
  ReferralHistoryItemCard,
  ReferralHistorySkeleton,
  ReferralHistorySummaryCard,
} from './referralHistoryFigmaUi';

// ─── Types ────────────────────────────────────────────────────────────────────

type NavProp = NativeStackNavigationProp<any, 'ReferralHistory'>;

const PAGE_LIMIT = 20;

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function ReferralHistoryScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = REFERRAL_HISTORY_LAYOUT;

  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // ── Fetch ─────────────────────────────────────────────────────────────────

  const fetchReferrals = useCallback(async (pageNum: number, replace = false) => {
    try {
      const res = await fetchWithCache(
        queryKeys.myReferrals(pageNum, PAGE_LIMIT),
        () => referralService.getMyReferrals(pageNum, PAGE_LIMIT),
        { staleTime: queryTTL.short },
      );
      const incoming = (res as { referrals?: ReferralRecord[] })?.referrals ?? [];
      const realTotal = (res as { total?: number })?.total ?? 0;

      setTotal(realTotal);
      setReferrals((prev) => (replace ? incoming : [...prev, ...incoming]));
      setHasMore(
        incoming.length === PAGE_LIMIT &&
          (replace ? incoming.length : referrals.length + incoming.length) < realTotal,
      );
    } catch (err) {
      console.warn('[ReferralHistory] Fetch error:', err);
      if (pageNum === 1) {
        setReferrals([]);
        setTotal(0);
      }
      setHasMore(false);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
      setIsLoadingMore(false);
    }
  }, [referrals.length]);

  useFocusEffect(
    useCallback(() => {
      setPage(1);
      setIsLoading(true);
      fetchReferrals(1, true);
    }, [fetchReferrals]),
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    setPage(1);
    fetchReferrals(1, true);
  }, [fetchReferrals]);

  const onLoadMore = useCallback(() => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    fetchReferrals(nextPage);
  }, [isLoadingMore, hasMore, page, fetchReferrals]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  // ── Computed values ────────────────────────────────────────────────────────

  const completeCount = referrals.filter((r) => r.rewardCredited).length;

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
          minHeight: u(350),
          paddingBottom: u(60),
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
          <Text style={styles.title}>{REFERRAL_HISTORY_COPY.title}</Text>
          <Text style={styles.subtitle}>{REFERRAL_HISTORY_COPY.subtitle}</Text>
        </View>

        {/* Summary card: total referrals + completed count */}
        {!isLoading && (
          <ReferralHistorySummaryCard
            u={u}
            totalReferrals={total}
            completeCount={completeCount}
          />
        )}
      </>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isLoading, total, completeCount, u, styles],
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
      return <ReferralHistorySkeleton u={u} />;
    }
    return (
      <View style={styles.emptyWrap}>
        <FyngoEmptyState
          u={u}
          title="No Referrals Yet"
          description="Share your referral code to start earning rewards when friends sign up."
        />
      </View>
    );
  }, [isLoading, u, styles.emptyWrap]);

  // ── Render ────────────────────────────────────────────────────────────────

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

      <FlatList<ReferralRecord>
        style={styles.content}
        contentContainerStyle={styles.listContent}
        data={isLoading ? [] : referrals}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <ReferralHistoryItemCard u={u} record={item} />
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
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.3}
      />
    </View>
  );
}
