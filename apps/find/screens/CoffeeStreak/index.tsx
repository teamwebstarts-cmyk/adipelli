import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { getGreeting, getUserFirstName } from '@/screens/Dashboard/dashboardHelpers';

import { streakService } from '../../services';
import { session } from '../../services/sessionManager';
import { logger } from '../../utils/logger';
import { logCoffeeStreakFlow } from '@/utils/coffeeStreakFlowLog';
import type {
  StreakHistoryItem,
  StreakStatusResponse,
} from '../../services/streak';
import { CoffeeStreakSkeleton } from '@/components/skeleton';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { COFFEE_STREAK_NON_PARTNER_COPY } from '@/components/common/emptyStateAssets';

import {
  COFFEE_STREAK_COPY,
  COFFEE_STREAK_GUIDE_STEPS,
  COFFEE_STREAK_LAYOUT,
  type CoffeeStreakTab,
} from './coffeeStreakScreenAssets';
import {
  CoffeeStreakHistoryCard,
  CoffeeStreakDoneTodaySheet,
  CoffeeStreakHeroCard,
  CoffeeStreakJourneyCard,
  CoffeeStreakRewardReadyCard,
  CoffeeStreakRewardScanSheet,
  CoffeeStreakStatsRow,
  CoffeeStreakTabBar,
} from './coffeeStreakFigmaUi';
import {
  buildHeroHeadline,
  buildHeroSubtitle,
  buildHistoryItems,
  buildJourneyDays,
  resolveJourneyMaxDays,
  buildScansLeft,
  isRewardReady,
} from './coffeeStreakAdapter';

const PEACH_GRADIENT = ['#ffffff', 'rgba(255, 229, 217, 0.6)'] as const;
const PEACH_BORDER = 'rgba(255, 206, 183, 0.6)';
const PEACH_BODY = '#190800';

type CoffeeStreakRouteParams = {
  storeId?: string;
  storeName?: string;
  refreshToken?: number;
};

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export default function CoffeeStreakScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<RouteProp<Record<string, CoffeeStreakRouteParams>, string>>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = COFFEE_STREAK_LAYOUT;

  const params = (route.params ?? {}) as CoffeeStreakRouteParams;
  const storeId = params.storeId;
  const storeName = params.storeName;

  const [status, setStatus] = useState<StreakStatusResponse | null>(null);
  const [history, setHistory] = useState<StreakHistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CoffeeStreakTab>('overview');
  const [userName, setUserName] = useState<string | null>(null);
  const [doneTodayVisible, setDoneTodayVisible] = useState(false);
  const [rewardScanVisible, setRewardScanVisible] = useState(false);
  const skipFocusReloadRef = useRef(true);

  // Fetch the active user once on mount so the greeting reflects the
  // signed-in account. We don't block the screen on this — it can
  // resolve after the streak data without affecting the layout.
  useEffect(() => {
    let mounted = true;
    session
      .getUser()
      .then((u) => {
        if (mounted) setUserName(u?.name ?? null);
      })
      .catch((err) => {
        logger.warn('[CoffeeStreak] Failed to load user name', { error: err });
      });
    return () => {
      mounted = false;
    };
  }, []);

  const load = useCallback(
    async (showSpinner: boolean) => {
      if (!storeId) {
        setError('Missing store id');
        setLoading(false);
        return;
      }
      if (showSpinner) setLoading(true);
      setError(null);
      try {
        const timezone =
          typeof Intl !== 'undefined'
            ? Intl.DateTimeFormat().resolvedOptions().timeZone
            : undefined;
        const [statusRes, historyRes] = await Promise.all([
          streakService.getStatus(storeId, timezone),
          streakService.getHistory(storeId).catch((err) => {
            logger.warn('[CoffeeStreak] History fetch failed', { error: err });
            return { history: [] as StreakHistoryItem[] };
          }),
        ]);
        setStatus(statusRes);
        setHistory(historyRes.history ?? []);
        logCoffeeStreakFlow('status:loaded', {
          storeId,
          currentStreak: statusRes.streak.currentStreak,
          maxDays: statusRes.streak.maxDays,
          requiredScans: statusRes.streak.requiredScans,
          canScanToday: statusRes.streak.canScanToday,
          status: statusRes.streak.status,
          rewardCode: statusRes.streak.rewardCode ? '***' : null,
          lastRedeemedAt: statusRes.streak.lastRedeemedAt ?? null,
          today: statusRes.streak.today,
        });
      } catch (err: any) {
        const message = err?.message ?? 'Could not load streak details';
        setError(message);
        logCoffeeStreakFlow('status:error', { storeId, message });
        logger.warn('[CoffeeStreak] Status load failed', { storeId, error: err });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [storeId],
  );

  useEffect(() => {
    load(true);
  }, [load, storeId, params.refreshToken]);

  useFocusEffect(
    useCallback(() => {
      if (!storeId) return;
      if (skipFocusReloadRef.current) {
        skipFocusReloadRef.current = false;
        return;
      }
      load(false);
    }, [load, storeId]),
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleScan = useCallback(() => {
    if (!storeId) return;
    const streak = status?.streak;
    if (streak && isRewardReady(streak)) {
      logCoffeeStreakFlow('ui:reward-scan-blocked', { storeId });
      setRewardScanVisible(true);
      return;
    }
    if (streak && !streak.canScanToday) {
      logCoffeeStreakFlow('ui:done-today-blocked', { storeId });
      setDoneTodayVisible(true);
      return;
    }
    navigation.navigate('scan-receipt', {
      storeId,
      storeName: status?.store?.name ?? storeName,
    });
    logCoffeeStreakFlow('ui:open-scan', {
      storeId,
      currentStreak: streak?.currentStreak,
      canScanToday: streak?.canScanToday,
    });
  }, [navigation, storeId, status?.store?.name, status?.streak, storeName]);

  const handleClaimReward = useCallback(() => {
    // The Fyngo design keeps reward claim lightweight — when a code
    // is present we copy it to the clipboard so the user can paste it
    // at checkout; otherwise we simply confirm acknowledgement.
    const code = status?.streak?.rewardCode;
    if (!code) {
      logger.info('[CoffeeStreak] Reward acknowledged without code');
      return;
    }
    try {
      // Lazy require so this file remains web-safe.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const Clipboard = require('expo-clipboard');
      Clipboard.setStringAsync(code).catch((err: unknown) => {
        logger.warn('[CoffeeStreak] Clipboard copy failed', { error: err });
      });
      logCoffeeStreakFlow('reward:code-copied', { storeId: status?.store?._id });
      Alert.alert('Reward code copied', `${code} is now in your clipboard.`);
    } catch (err) {
      logger.warn('[CoffeeStreak] Clipboard module unavailable, falling back to alert', { error: err });
      Alert.alert('Your reward code', code);
    }
  }, [status?.streak?.rewardCode]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
          opacity: 0.7,
        },
        content: { flex: 1 },
        stickyHeaderContainer: {
          backgroundColor: '#FFF5EE',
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
          ...androidFont,
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          opacity: 0.7,
          marginTop: u(4),
          marginBottom: u(layout.subtitleMarginBottom),
          ...androidFont,
        },
        scrollContent: { paddingBottom: insets.bottom + u(32) },
        errorWrap: {
          width: u(layout.contentWidth),
          alignSelf: 'center',
          paddingVertical: u(20),
          alignItems: 'center',
        },
        errorText: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          lineHeight: u(20),
          color: '#f53636',
          textAlign: 'center',
        },
        retryBtn: {
          marginTop: u(12),
          paddingHorizontal: u(20),
          paddingVertical: u(10),
          borderRadius: u(10),
          backgroundColor: '#fe5200',
        },
        retryLabel: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(14),
          color: '#ffffff',
        },
        guideCard: {
          width: u(layout.contentWidth),
          alignSelf: 'center',
          borderRadius: u(layout.guideCardRadius),
          borderWidth: 1,
          borderColor: PEACH_BORDER,
          overflow: 'hidden',
          minHeight: u(layout.guideCardHeight),
          paddingHorizontal: u(16),
          paddingTop: u(18),
          paddingBottom: u(16),
        },
        guideHeader: { marginBottom: u(14) },
        guideTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.journeyTitleSize),
          lineHeight: u(layout.journeyTitleLineHeight),
          color: '#000000',
          textTransform: 'capitalize',
          ...androidFont,
        },
        guideSubtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.journeySubtitleSize),
          lineHeight: u(layout.journeySubtitleLineHeight),
          color: '#7a4a3a',
          marginTop: u(2),
          ...androidFont,
        },
        guideStepRow: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: u(layout.guideStepGap),
          marginBottom: u(12),
        },
        guideStepBadge: {
          width: u(layout.guideStepIconSize),
          height: u(layout.guideStepIconSize),
          borderRadius: u(layout.guideStepIconSize / 2),
          backgroundColor: '#fe5200',
          alignItems: 'center',
          justifyContent: 'center',
        },
        guideStepBadgeText: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(14),
          color: '#ffffff',
        },
        guideStepBody: { flex: 1 },
        guideStepTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.guideStepTitleSize),
          lineHeight: u(layout.guideStepTitleLineHeight),
          color: '#190800',
          ...androidFont,
        },
        guideStepDesc: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.guideStepBodySize),
          lineHeight: u(layout.guideStepBodyLineHeight),
          color: PEACH_BODY,
          opacity: 0.7,
          marginTop: u(2),
          ...androidFont,
        },
        emptyCard: {
          width: u(layout.contentWidth),
          alignSelf: 'center',
          borderRadius: u(layout.emptyCardRadius),
          borderWidth: 1,
          borderColor: PEACH_BORDER,
          overflow: 'hidden',
          minHeight: u(layout.emptyCardHeight),
          paddingHorizontal: u(20),
          paddingTop: u(24),
          paddingBottom: u(20),
          alignItems: 'center',
        },
        emptyIconWrap: {
          width: u(layout.emptyIconSize),
          height: u(layout.emptyIconSize),
          borderRadius: u(layout.emptyIconSize / 2),
          backgroundColor: 'rgba(254, 82, 0, 0.12)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: u(14),
        },
        emptyTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.emptyTitleSize),
          lineHeight: u(layout.emptyTitleLineHeight),
          color: '#190800',
          textAlign: 'center',
          ...androidFont,
        },
        emptyBody: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.emptyBodySize),
          lineHeight: u(layout.emptyBodyLineHeight),
          color: PEACH_BODY,
          opacity: 0.7,
          textAlign: 'center',
          marginTop: u(8),
          ...androidFont,
        },
        emptyCta: {
          marginTop: u(16),
          paddingHorizontal: u(20),
          paddingVertical: u(10),
          borderRadius: u(10),
          backgroundColor: '#fe5200',
        },
        emptyCtaLabel: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(14),
          color: '#ffffff',
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  const heroStoreName = status?.store?.name ?? storeName ?? 'Store';
  const isPartner = status?.store?.isStreakPartner === true;
  const historyItems = useMemo(
    () =>
      buildHistoryItems(history, {
        lastRedeemedAt: status?.streak?.lastRedeemedAt,
        storeId,
      }),
    [history, status?.streak?.lastRedeemedAt, storeId],
  );
  const firstName = useMemo(() => getUserFirstName(userName), [userName]);
  const [greetingTick, setGreetingTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setGreetingTick(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const greeting = useMemo(
    () => `${getGreeting()}, ${firstName}!`,
    [firstName, greetingTick],
  );

  const renderStickyHeader = () => (
    <View style={styles.stickyHeaderContainer}>
      <View style={styles.headerBlock}>
        <View style={styles.headerTopRow}>
          <SettingsBackButton u={u} onPress={handleBack} />
        </View>
        <Text style={styles.title}>{greeting}</Text>
        <Text style={styles.subtitle}>
          {COFFEE_STREAK_COPY.subtitleLine1}
          {'\n'}
          {COFFEE_STREAK_COPY.subtitleLine2}
        </Text>
      </View>
    </View>
  );

  if (loading && !status) {
    return <CoffeeStreakSkeleton />;
  }

  if (error && !status) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View
          style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}
        >
          <TopToMiddleBg
            width={screenWidth}
            height={u(layout.headerGradientHeight) + insets.top}
            preserveAspectRatio="none"
            style={styles.headerGradient}
          />
          <AuthCardBackground screenW={screenWidth} sx={sx} />
        </View>
        {renderStickyHeader()}
        <View style={styles.errorWrap}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading streak"
            style={styles.retryBtn}
            onPress={() => {
              setLoading(true);
              load(true);
            }}
          >
            <Text style={styles.retryLabel}>Try again</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!status) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        {renderStickyHeader()}
      </View>
    );
  }

  const isNonPartner = isPartner === false;
  const streak = status.streak;
  const heroHeadline = buildHeroHeadline(streak);
  const heroSubtitle = buildHeroSubtitle(streak);
  const rewardReady = isRewardReady(streak);
  const rewardCode = streak.rewardCode ?? null;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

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
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load(false);
            }}
            tintColor="#fe5200"
            colors={['#fe5200']}
          />
        }
      >
        {renderStickyHeader()}

        {isNonPartner ? (
          <View
            style={styles.emptyCard}
            accessibilityLabel={COFFEE_STREAK_NON_PARTNER_COPY.title}
          >
            <FyngoEmptyState
              u={u}
              title={COFFEE_STREAK_NON_PARTNER_COPY.title}
              description={COFFEE_STREAK_NON_PARTNER_COPY.description}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={COFFEE_STREAK_COPY.emptyCta}
              style={styles.emptyCta}
              onPress={() => navigation.navigate('AppTabs', { screen: 'deals' })}
            >
              <Text style={styles.emptyCtaLabel}>{COFFEE_STREAK_COPY.emptyCta}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <CoffeeStreakHeroCard
              u={u}
              storeName={heroStoreName}
              onScanPress={handleScan}
              headline={heroHeadline}
              subtitle={heroSubtitle}
              rewardReady={rewardReady}
            />

            <CoffeeStreakTabBar
              u={u}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />

            {activeTab === 'overview' ? (
              <>
                <CoffeeStreakStatsRow
                  u={u}
                  currentStreak={streak.currentStreak}
                  bestStreak={streak.longestStreak}
                />
                <CoffeeStreakJourneyCard
                  u={u}
                  days={buildJourneyDays(streak)}
                  scansLeft={buildScansLeft(streak)}
                />
                {rewardReady ? (
                  <CoffeeStreakRewardReadyCard
                    u={u}
                    rewardCode={rewardCode}
                    onClaimPress={handleClaimReward}
                  />
                ) : null}
              </>
            ) : null}

            {activeTab === 'history' ? (
              <CoffeeStreakHistoryCard
                u={u}
                items={historyItems}
                onEmptyCtaPress={handleScan}
              />
            ) : null}

            {activeTab === 'guide' ? (
              <View style={styles.guideCard}>
                <LinearGradient
                  colors={[...PEACH_GRADIENT]}
                  start={{ x: 0.15, y: 0.5 }}
                  end={{ x: 0.85, y: 0.5 }}
                  style={[
                    StyleSheet.absoluteFillObject,
                    { borderRadius: u(layout.guideCardRadius) },
                  ]}
                />
                <View style={styles.guideHeader}>
                  <Text style={styles.guideTitle}>{COFFEE_STREAK_COPY.guideTitle}</Text>
                  <Text style={styles.guideSubtitle}>
                    {COFFEE_STREAK_COPY.guideSubtitle}
                  </Text>
                </View>
                {COFFEE_STREAK_GUIDE_STEPS.map((step) => (
                  <View key={step.number} style={styles.guideStepRow}>
                    <View style={styles.guideStepBadge}>
                      <Text style={styles.guideStepBadgeText}>{step.number}</Text>
                    </View>
                    <View style={styles.guideStepBody}>
                      <Text style={styles.guideStepTitle}>{step.title}</Text>
                      <Text style={styles.guideStepDesc}>{step.body}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
      <CoffeeStreakDoneTodaySheet
        u={u}
        visible={doneTodayVisible}
        onDismiss={() => setDoneTodayVisible(false)}
      />
      <CoffeeStreakRewardScanSheet
        u={u}
        visible={rewardScanVisible}
        onDismiss={() => setRewardScanVisible(false)}
      />
    </View>
  );
}
