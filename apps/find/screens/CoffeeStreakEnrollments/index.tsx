/**
 * Coffee Streak Enrollments screen — Find app.
 *
 * Reachable from the Profile screen's "Coffee Streak" card. Lists every
 * store the user is currently enrolled in for the Coffee Streak loyalty
 * program. Tapping "View Stores >" on a card pushes the user to the
 * station-profile screen for that store (same pattern as
 * `DealsHub/StoreDealsTab`).
 *
 * States:
 *   - Loading (first load, no cached data) → `CoffeeStreakEnrollmentsSkeleton`
 *   - Populated → list of `CoffeeStreakEnrollmentCard`
 *   - Empty (0 enrollments) → `FyngoEmptyState` with the fox mascot
 *   - Error (network failure) → inline `FyngoEmptyState` with retry CTA
 *
 * Caching: `fetchWithCache` with a 12-hour TTL on key
 * `['coffee-streak', 'enrollments']`. There is no longer a bundled
 * mock fallback — the screen reflects whatever the API returns so the
 * empty state is visible to first-time users.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { CoffeeStreakEnrollmentsSkeleton } from '@/components/skeleton';
import { DelayedSkeleton } from '@/components/skeleton';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { HomeCoinBadge } from '@/screens/Dashboard/figma/homeFigmaUi';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useDisplayCoinBalance } from '@/hooks/useDisplayCoinBalance';
import { fetchWithCache, queryKeys } from '@/hooks/query';
import { FIGMA_FONT } from '@/theme/fonts';
import { coffeeStreakEnrollmentsService } from '@/services';
import type { ICoffeeStreakEnrollment } from '@adipeli/shared-types/src/coffeeStreakEnrollment';

import { CoffeeStreakEnrollmentCard } from './CoffeeStreakEnrollmentCard';
import { COFFEE_STREAK_ENROLLMENTS_LAYOUT } from './coffeeStreakEnrollmentsAssets';

const DEALS_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

export default function CoffeeStreakEnrollmentsScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale();
  const { coinAmount } = useDisplayCoinBalance();

  const [enrollments, setEnrollments] = useState<ICoffeeStreakEnrollment[]>([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (forceRefresh = false) => {
      try {
        const next = await fetchWithCache(
          queryKeys.coffeeStreakEnrollments(),
          () => coffeeStreakEnrollmentsService.getEnrollments(),
          { staleTime: DEALS_CACHE_TTL_MS, force: forceRefresh }
        );
        setEnrollments(Array.isArray(next) ? next : []);
        setError(null);
      } catch (err) {
        // Service now throws on failure (no mock fallback). Surface the
        // error inline so the empty / error state can render.
        console.warn('[CoffeeStreakEnrollments] load failed:', err);
        setEnrollments([]);
        setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        setHasLoadedOnce(true);
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    setLoading(true);
    void load(false);
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load(true);
  }, [load]);

  const handleBack = useCallback(() => {
    // Prefer goBack() — we're inside a native stack screen and the
    // previous screen is the Profile, not a tab named "home". The
    // navigate('home') call was throwing "screen not found" because
    // this navigator doesn't expose a top-level "home" route.
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    try {
      navigation.navigate('home' as never);
    } catch {
      // Last-resort fallback: do nothing rather than crash.
    }
  }, [navigation]);

  const handleViewStore = useCallback(
    (storeId: string) => {
      navigation.navigate('station-profile', { stationId: storeId });
    },
    [navigation]
  );

  const handleRetry = useCallback(() => {
    setLoading(true);
    void load(true);
  }, [load]);

  const L = COFFEE_STREAK_ENROLLMENTS_LAYOUT;
  const padX = L.contentPadX;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: '#ffffff' },
        topToMiddleBg: { position: 'absolute', top: 0, left: 0 },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(32),
        },
        headerBlock: {
          paddingHorizontal: u(padX),
          paddingTop: insets.top + u(16),
        },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(L.headerGapBelow),
          zIndex: 5,
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          marginTop: u(4),
          marginBottom: u(L.subtitleMarginBottom),
        },
        cards: {
          paddingTop: u(8),
          alignItems: 'center',
        },
        stateBlock: {
          alignItems: 'center',
          paddingTop: u(40),
          paddingBottom: u(40),
          paddingHorizontal: u(padX),
        },
      }),
    [insets.bottom, insets.top, L, padX, u]
  );

  // First load: show the skeleton (with the 300ms delay) so we don't
  // flash the skeleton for cached data. The skeleton mirrors the
  // structure of the populated state so the swap is seamless.
  if (loading && !hasLoadedOnce) {
    return (
      <View style={styles.root}>
        <DelayedSkeleton isLoading delay={300}>
          <CoffeeStreakEnrollmentsSkeleton />
        </DelayedSkeleton>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />

      {/* Soft peach / cream gradient at the top — same chrome as
         `DealsHub/index.tsx` so the visual language is consistent.
         `pointerEvents="none"` ensures the background never swallows
         touches on the back button / scroll content above it. */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}
      >
        <TopToMiddleBg
          width={screenWidth}
          height={u(L.headerGradientHeight)}
          preserveAspectRatio="none"
          style={styles.topToMiddleBg}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#fe5200']}
            tintColor="#fe5200"
          />
        }
      >
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <SettingsBackButton u={u} onPress={handleBack} />
            <HomeCoinBadge sx={sx} amount={coinAmount} />
          </View>

          <Text style={styles.title}>Coffee Streak</Text>
          <Text style={styles.subtitle}>
            Brew your habit, earn rewards
          </Text>
        </View>

        <View style={styles.cards}>
          {enrollments.length === 0 ? (
            <View style={styles.stateBlock}>
              <FyngoEmptyState
                u={u}
                title={error ? 'Unable to load streaks' : 'No active streaks'}
                description={
                  error
                    ? 'We could not reach the Coffee Streak service. Pull to refresh, or tap retry.'
                    : 'Start a Coffee Streak at any partner store to earn rewards.'
                }
              />
              {error ? (
                <Pressable
                  onPress={handleRetry}
                  accessibilityRole="button"
                  accessibilityLabel="Retry"
                  style={{
                    marginTop: u(16),
                    paddingHorizontal: u(24),
                    paddingVertical: u(12),
                    borderRadius: u(12),
                    backgroundColor: '#fe5200',
                  }}
                >
                  <Text
                    style={{
                      color: '#ffffff',
                      fontFamily: FIGMA_FONT.semibold,
                      fontSize: u(14),
                    }}
                  >
                    Retry
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            enrollments.map((item, index) => {
              // Defensive key: the API can occasionally return rows with
              // a missing/undefined `enrollmentId`. Fall back to the store
              // id and finally the array index so React never sees a
              // duplicate `undefined` key (which is what triggers the
              // "Each child in a list should have a unique 'key' prop"
              // warning in the console).
              const cardKey =
                item.enrollmentId ?? item.storeId ?? `enrollment-${index}`;
              return (
                <CoffeeStreakEnrollmentCard
                  key={cardKey}
                  u={u}
                  enrollment={item}
                  onViewStore={handleViewStore}
                />
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}
