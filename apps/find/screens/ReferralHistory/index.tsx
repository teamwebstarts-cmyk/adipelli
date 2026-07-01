import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { fetchWithCache, queryKeys, queryTTL } from '@/hooks/query';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { referralService, type ReferralRecord } from '@/services';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

import { REFERRAL_HISTORY_COPY, REFERRAL_HISTORY_LAYOUT } from './referralHistoryScreenAssets';
import {
  ReferralHistoryItemCard,
  ReferralHistorySkeleton,
  ReferralHistorySummaryCard,
} from './referralHistoryFigmaUi';

type NavProp = NativeStackNavigationProp<any, 'ReferralHistory'>;

const PAGE_LIMIT = 20;

export default function ReferralHistoryScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale(REFERRAL_HISTORY_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = REFERRAL_HISTORY_LAYOUT;
  const padX = u(layout.contentPadX);

  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchReferrals = useCallback(async (pageNum: number, replace = false) => {
    try {
      const res = await fetchWithCache(
        queryKeys.myReferrals(pageNum, PAGE_LIMIT),
        () => referralService.getMyReferrals(pageNum, PAGE_LIMIT),
        { staleTime: queryTTL.short },
      );
      const incoming = res.referrals ?? [];
      const realTotal = Math.max(res.total ?? 0, incoming.length);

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
    if (isLoadingMore || !hasMore || isLoading) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    fetchReferrals(nextPage);
  }, [fetchReferrals, hasMore, isLoading, isLoadingMore, page]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const completeCount = referrals.filter((r) => r.rewardCredited).length;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        stickyHeader: {
          paddingHorizontal: padX,
          paddingTop: insets.top + u(16),
          paddingBottom: u(8),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
        },
        listContent: {
          flexGrow: 1,
          paddingHorizontal: padX,
          paddingBottom: insets.bottom + u(32),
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
    [insets.bottom, insets.top, layout, padX, u],
  );

  const listHeader = useMemo(() => {
    if (isLoading) return null;
    return (
      <ReferralHistorySummaryCard
        u={u}
        totalReferrals={total}
        completeCount={completeCount}
      />
    );
  }, [completeCount, isLoading, total, u]);

  const listEmpty = useMemo(() => {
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
  }, [isLoading, styles.emptyWrap, u]);

  const listFooter = isLoadingMore ? (
    <View style={styles.footerLoader}>
      <ActivityIndicator size="small" color="#fe5200" />
    </View>
  ) : null;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={{ flex: 1 }}>
        <View style={styles.stickyHeader}>
          <FyngoScreenHeader
            u={u}
            title={REFERRAL_HISTORY_COPY.title}
            onBack={handleBack}
            titleMarginBottom={6}
          />
          <Text style={styles.subtitle}>{REFERRAL_HISTORY_COPY.subtitle}</Text>
        </View>

        <FlatList<ReferralRecord>
          style={{ flex: 1 }}
          contentContainerStyle={styles.listContent}
          data={isLoading ? [] : referrals}
          keyExtractor={(item, index) => item._id || `referral-${index}`}
          renderItem={({ item }) => <ReferralHistoryItemCard u={u} record={item} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          ListFooterComponent={listFooter}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={FIGMA_COLORS.primary}
              colors={[FIGMA_COLORS.primary]}
            />
          }
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.3}
        />
      </View>
    </View>
  );
}
