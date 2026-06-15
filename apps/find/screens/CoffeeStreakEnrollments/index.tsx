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
 *   - Loading (no cached data) → `CoffeeStreakEnrollmentsSkeleton`
 *   - Populated → list of `CoffeeStreakEnrollmentCard`
 *   - Empty (0 enrollments) → `FyngoEmptyState` in the list area
 *   - Error (network failure with no cache) → inline `FyngoEmptyState`
 *     with an error title
 *
 * Caching: `fetchWithCache` with a 12-hour TTL on key
 * `['coffee-streak', 'enrollments']`. The service transparently falls
 * back to bundled mock data when the network fails or when the
 * `?mock=1` query flag is set.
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

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { CoffeeStreakEnrollmentsSkeleton } from '@/components/skeleton';
import { DelayedSkeleton } from '@/components/skeleton';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { HomeCoinBadge } from '@/screens/Dashboard/figma/homeFigmaUi';
import { useFigmaScale } from '@/hooks/useFigmaScale';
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
        // Service already returns the mock on failure, so this branch
        // is for unexpected runtime errors. Render an inline empty
        // state rather than crashing the screen.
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
    try {
      navigation.navigate('home');
    } catch {
      navigation.goBack();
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
        },
        backButton: {
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: L.backBorderColor,
          width: u(L.backButtonSize),
          height: u(L.backButtonSize),
          borderRadius: u(L.backButtonRadius),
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
        },
        cards: {
          paddingTop: u(8),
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
         `DealsHub/index.tsx` so the visual language is consistent. */}
      <View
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
            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={styles.backButton}
            >
              <BackArrowIcon width={u(8)} height={u(13)} />
            </Pressable>
            <HomeCoinBadge sx={sx} amount={L.coinAmount} />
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
            enrollments.map((item) => (
              <CoffeeStreakEnrollmentCard
                key={item.enrollmentId}
                u={u}
                enrollment={item}
                onViewStore={handleViewStore}
              />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
