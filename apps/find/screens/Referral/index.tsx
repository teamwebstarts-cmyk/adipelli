import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Toast, { type ToastType } from '@/components/Toast';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useDisplayCoinBalance } from '@/hooks/useDisplayCoinBalance';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { HomeCoinBadge } from '@/screens/Dashboard/figma/homeFigmaUi';
import { fetchWithCache, queryKeys, queryTTL } from '@/hooks/query';
import { referralService, type ReferralRecord, type ReferralStats } from '@/services';
import { buildReferralShareMessage } from '@/utils/referralShareMessage';

import { REFERRAL_COPY, REFERRAL_LAYOUT } from './referralScreenAssets';
import {
  ReferralCodeCard,
  ReferralHowItWorks,
  ReferralQuestionsCard,
  ReferralRecentCard,
  ReferralRewardsBanner,
} from './referralFigmaUi';

// ─── Types ────────────────────────────────────────────────────────────────────

type NavProp = NativeStackNavigationProp<any, 'Referral'>;

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function ReferralScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = REFERRAL_LAYOUT;

  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'success' });

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    setToast({ visible: true, message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, visible: false }));
  }, []);

  // ── Data fetch ────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, referralsRes] = await Promise.all([
        fetchWithCache(
          queryKeys.referralStats(),
          () => referralService.getStats(),
          { staleTime: queryTTL.short },
        ),
        fetchWithCache(
          queryKeys.myReferrals(1, 10),
          () => referralService.getMyReferrals(1, 10),
          { staleTime: queryTTL.short },
        ),
      ]);
      setStats(statsRes as ReferralStats);
      const listRes = referralsRes as { referrals?: ReferralRecord[] };
      const realList = listRes?.referrals ?? [];
      setReferrals(realList);
    } catch (err) {
      console.warn('[Referral] Fetch error:', err);
      setReferrals([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!hasLoadedRef.current) {
        hasLoadedRef.current = true;
        setIsLoading(true);
        fetchData();
      } else {
        setIsRefreshing(true);
        fetchData();
      }
    }, [fetchData]),
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchData();
  }, [fetchData]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const handleCopyCode = useCallback(async () => {
    const code = stats?.referralCode;
    if (!code) return;
    try {
      await Clipboard.setStringAsync(code);
      showToast(REFERRAL_COPY.copyToast, 'success');
    } catch {
      const message = buildReferralShareMessage({
        code,
        link: stats?.referralLink,
        referrerReward: stats?.rewardPerReferral,
        friendReward: stats?.welcomeBonus ?? stats?.rewardPerReferral,
      });
      Share.share({ message, title: 'Join me on Fyngo' }).catch(() => { });
    }
  }, [showToast, stats]);

  const handleShareInvite = useCallback(async () => {
    const code = stats?.referralCode;
    if (!code) return;

    const message = buildReferralShareMessage({
      code,
      link: stats.referralLink,
      referrerReward: stats.rewardPerReferral,
      friendReward: stats.welcomeBonus ?? stats.rewardPerReferral,
    });

    try {
      await Share.share({
        message,
        title: 'Join me on Fyngo',
      });
    } catch {
      // User dismissed — no action needed
    }
  }, [stats]);

  const handleViewAllReferrals = useCallback(() => {
    navigation.navigate('ReferralHistory');
  }, [navigation]);

  // ── Derived values ────────────────────────────────────────────────────────

  const referralCode = stats?.referralCode ?? '';
  const { coinAmount } = useDisplayCoinBalance();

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
        stickyHeaderContainer: {
          backgroundColor: '#FFF5EE', // soft peach matching the top gradient
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: u(12),
        },
        headerBlock: {
          paddingTop: insets.top + u(16),
        },
        headerTopRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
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
        scrollContent: {
          paddingBottom: insets.bottom + u(32),
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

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

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
        stickyHeaderIndices={[0]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#fe5200"
            colors={['#fe5200']}
          />
        }
      >
        <View style={styles.stickyHeaderContainer}>
          {/* ── Header ──────────────────────────────────────────────────── */}
          <View style={styles.headerBlock}>
            <View style={styles.headerTopRow}>
              <SettingsBackButton u={u} onPress={handleBack} />
              {/* Coin badge: shows total earnings from API */}
              <HomeCoinBadge sx={sx} amount={coinAmount} />
            </View>
            <Text style={styles.title}>{REFERRAL_COPY.title}</Text>
            <Text style={styles.subtitle}>{REFERRAL_COPY.subtitle}</Text>
          </View>

          {/* ── Reward Banner ────────────────────────────────────────────── */}
          <ReferralRewardsBanner
            u={u}
            rewardPerReferral={stats?.rewardPerReferral}
          />
        </View>

        <View style={{ paddingHorizontal: u(layout.contentPadX) }}>
          {/* ── How it Works ─────────────────────────────────────────────── */}
          <ReferralHowItWorks u={u} />

          {/* ── Referral Code Card (real code from API) ───────────────────── */}
          <ReferralCodeCard
            u={u}
            code={referralCode}
            onCopy={handleCopyCode}
            onShare={handleShareInvite}
          />

          {/* ── Recent Referrals (real list from API) ─────────────────────── */}
          <ReferralRecentCard
            u={u}
            data={referrals}
            onViewAll={handleViewAllReferrals}
          />

          {/* ── FAQ ───────────────────────────────────────────────────────── */}
          <ReferralQuestionsCard u={u} />
        </View>
      </ScrollView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        duration={2800}
        onHide={hideToast}
      />
    </View>
  );
}
