import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { reviewService, session } from '@/services';

import {
  RATINGS_REVIEWS_LAYOUT,
  computeRatingDistribution,
  type ReviewItem,
} from '../figma/ratingsReviewsScreenAssets';
import {
  RatingsHeroCardsStack,
  RatingsReviewCard,
  RatingsWriteReviewButton,
} from '../figma/ratingsReviewsFigmaUi';
import { RatingsReviewsSkeleton } from '../figma/ratingsReviewsSkeleton';
import { WriteReviewModal } from '../figma/writeReviewModalFigmaUi';
import { mapReviewResponse, type StoreDetailReview } from '../storeDetailMappers';
import { emitStoreReviewUpdated } from '../storeReviewEvents';
import { useRatingsReviewsStickyHeader } from './useRatingsReviewsStickyHeader';

type NavProp = NativeStackNavigationProp<Record<string, object | undefined>>;

type RouteParams = {
  stationId?: string;
  storeName?: string;
  category?: string;
};

function formatTimeAgo(dateStr?: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(mins, 1)} mins ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function mapToReviewItem(
  review: StoreDetailReview,
  currentUserId: string | null,
): ReviewItem {
  return {
    id: review.id,
    name: review.name,
    initials: review.initials,
    rating: review.rating,
    timeAgo: formatTimeAgo(review.date),
    body: review.comment,
    isOwnReview: Boolean(currentUserId && review.userId === currentUserId),
  };
}

function formatReviewCountLabel(total: number): string {
  return `Based on ${total} Review${total === 1 ? '' : 's'}`;
}

function summaryFromRatings(ratings: number[]): { score: string; total: number } {
  const total = ratings.length;
  if (total === 0) return { score: '0.0', total: 0 };
  const avg = ratings.reduce((sum, rating) => sum + rating, 0) / total;
  return { score: avg > 0 ? avg.toFixed(1) : '0.0', total };
}

async function syncSummaryFromStats(
  stationId: string,
  fallbackRatings: number[],
): Promise<{ score: string; label: string } | null> {
  try {
    const stats = await reviewService.getStats(stationId);
    return {
      score: stats.averageRating > 0 ? stats.averageRating.toFixed(1) : '0.0',
      label: formatReviewCountLabel(stats.totalReviews),
    };
  } catch {
    const local = summaryFromRatings(fallbackRatings);
    return {
      score: local.score,
      label: formatReviewCountLabel(local.total),
    };
  }
}

async function publishReviewUpdate(stationId: string): Promise<void> {
  try {
    const stats = await reviewService.getStats(stationId);
    emitStoreReviewUpdated({
      storeId: stationId,
      averageRating: stats.averageRating,
      totalReviews: stats.totalReviews,
    });
  } catch {
    emitStoreReviewUpdated({ storeId: stationId });
  }
}

export default function RatingsReviewsScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute();
  const params = (route.params ?? {}) as RouteParams;
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = RATINGS_REVIEWS_LAYOUT;

  const stationId = params.stationId;
  const subtitle = params.storeName || params.category || 'Handpicked Exclusive Deals';

  const [writeReviewVisible, setWriteReviewVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rawRatings, setRawRatings] = useState<number[]>([]);
  const [summaryScore, setSummaryScore] = useState('0.0');
  const [reviewCountLabel, setReviewCountLabel] = useState('Based on 0 Reviews');
  const [existingReviewId, setExistingReviewId] = useState<string | null>(null);
  const [initialReviewRating, setInitialReviewRating] = useState(0);
  const [initialReviewText, setInitialReviewText] = useState('');
  const [userReviewDraft, setUserReviewDraft] = useState<{
    id: string;
    rating: number;
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    collapseHeight,
    titleTrailingGap,
    titleBlockTranslateY,
    titleBlockOpacity,
    titleClipHeight,
    titleBlockMarginBottom,
    handleScroll,
  } = useRatingsReviewsStickyHeader(u);

  const [expandedHeaderHeight, setExpandedHeaderHeight] = useState<number | null>(null);
  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent?.layout?.height;
    if (height == null || !Number.isFinite(height)) return;
    setExpandedHeaderHeight((prev) => prev ?? height);
  }, []);

  const expandedHeaderEstimate = useMemo(
    () =>
      insets.top +
      u(16) +
      u(20 + 35) +
      collapseHeight,
    [collapseHeight, insets.top, u],
  );
  const expandedHeader = expandedHeaderHeight ?? expandedHeaderEstimate;
  const collapsedHeaderBase = expandedHeader - collapseHeight;
  const scrollSpacerHeight = expandedHeader;
  const headerOverlayHeight = useMemo(
    () =>
      Animated.add(
        collapsedHeaderBase,
        Animated.add(titleClipHeight, titleBlockMarginBottom),
      ),
    [collapsedHeaderBase, titleBlockMarginBottom, titleClipHeight],
  );

  // Gradient must cover title + fox head — fixed 470pt left a visible seam on the hero.
  const headerBgHeight = useMemo(() => {
    const mascotOffsetAboveSummary = layout.summaryCardTop - layout.mascotTop;
    const heroZone =
      expandedHeader +
      u(layout.heroSpacer) -
      u(mascotOffsetAboveSummary) +
      u(layout.mascotHeight * 0.62);
    return Math.max(u(layout.headerGradientHeight), heroZone) + insets.top;
  }, [expandedHeader, insets.top, layout, u]);

  const distributionRows = useMemo(
    () => computeRatingDistribution(rawRatings.map((rating) => ({ rating }))),
    [rawRatings],
  );

  const loadReviews = useCallback(async (options?: { silent?: boolean }) => {
    if (!stationId) {
      setLoading(false);
      return;
    }

    const silent = options?.silent === true;
    if (!silent) {
      setLoading(true);
    }
    try {
      const [response, existingUserReview] = await Promise.all([
        reviewService.getByStore(stationId, { page: 1, limit: 50 }),
        reviewService.getByUserAndStore(stationId).catch(() => null),
      ]);
      const mapped = mapReviewResponse(response.reviews ?? []);
      const user = await session.getUser();
      const userId = user?._id ? String(user._id) : null;
      const nextReviews = mapped.map((review) => mapToReviewItem(review, userId));
      const nextRatings = mapped.map((review) => review.rating);

      setReviews(nextReviews);
      setRawRatings(nextRatings);

      if (existingUserReview?._id) {
        const draft = {
          id: String(existingUserReview._id),
          rating: existingUserReview.rating ?? 0,
          text: existingUserReview.comment ?? '',
        };
        setUserReviewDraft(draft);
        setExistingReviewId(draft.id);
      } else {
        setUserReviewDraft(null);
        setExistingReviewId(null);
      }

      const summary = await syncSummaryFromStats(stationId, nextRatings);
      if (summary) {
        setSummaryScore(summary.score);
        setReviewCountLabel(summary.label);
      } else {
        const total = response.pagination?.total ?? mapped.length;
        const local = summaryFromRatings(nextRatings);
        setSummaryScore(local.score);
        setReviewCountLabel(formatReviewCountLabel(total));
      }
    } catch (loadErr) {
      console.error('Failed to load reviews:', loadErr);
      if (!silent) {
        setReviews([]);
        setRawRatings([]);
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [stationId]);

  const applyReviewList = useCallback(
    async (nextReviews: ReviewItem[]) => {
      const nextRatings = nextReviews.map((review) => review.rating);
      setReviews(nextReviews);
      setRawRatings(nextRatings);

      if (!stationId) return;
      const summary = await syncSummaryFromStats(stationId, nextRatings);
      if (summary) {
        setSummaryScore(summary.score);
        setReviewCountLabel(summary.label);
      }
    },
    [stationId],
  );

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const openWriteReviewModal = useCallback(
    (prefill?: { reviewId: string; rating: number; text: string }) => {
      if (!stationId) {
        Alert.alert('Error', 'Store ID is missing.');
        return;
      }

      if (prefill) {
        setExistingReviewId(prefill.reviewId);
        setInitialReviewRating(prefill.rating);
        setInitialReviewText(prefill.text);
        setWriteReviewVisible(true);
        return;
      }

      if (userReviewDraft) {
        setExistingReviewId(userReviewDraft.id);
        setInitialReviewRating(userReviewDraft.rating);
        setInitialReviewText(userReviewDraft.text);
      } else {
        setExistingReviewId(null);
        setInitialReviewRating(0);
        setInitialReviewText('');
      }

      setWriteReviewVisible(true);
    },
    [stationId, userReviewDraft],
  );

  const handleWriteReview = useCallback(() => {
    openWriteReviewModal();
  }, [openWriteReviewModal]);

  const handleCloseWriteReview = useCallback(() => {
    setWriteReviewVisible(false);
  }, []);

  const handleSubmitReview = useCallback(
    async (payload: { rating: number; review: string }) => {
      if (!stationId) {
        Alert.alert('Error', 'Store ID is missing.');
        return;
      }
      if (!payload.rating) {
        Alert.alert('Rating Required', 'Please select a rating before submitting.');
        return;
      }
      if (!payload.review.trim()) {
        Alert.alert(
          'Review Required',
          'Please write a short description with your rating.',
        );
        return;
      }

      setSubmitting(true);
      try {
        const user = await session.getUser();
        const userId = user?._id ? String(user._id) : null;

        if (existingReviewId) {
          const updated = await reviewService.update(
            existingReviewId,
            payload.rating,
            payload.review,
          );
          const mapped = mapReviewResponse([updated]);
          const saved = mapped[0];
          if (saved) {
            const nextItem = mapToReviewItem(saved, userId);
            const nextReviews = reviews.map((review) =>
              review.id === existingReviewId ? nextItem : review,
            );
            await applyReviewList(nextReviews);
            setUserReviewDraft({
              id: saved.id,
              rating: payload.rating,
              text: payload.review,
            });
            setExistingReviewId(saved.id);
          }
        } else {
          const created = await reviewService.create(stationId, payload.rating, payload.review);
          const mapped = mapReviewResponse([created]);
          const saved = mapped[0];
          if (saved) {
            const nextItem = mapToReviewItem(saved, userId);
            const withoutOwn = reviews.filter((review) => !review.isOwnReview);
            await applyReviewList([nextItem, ...withoutOwn]);
            setUserReviewDraft({
              id: saved.id,
              rating: payload.rating,
              text: payload.review,
            });
            setExistingReviewId(saved.id);
          }
        }

        setWriteReviewVisible(false);
        await publishReviewUpdate(stationId);
      } catch (submitErr: unknown) {
        const message =
          (submitErr as { response?: { data?: { message?: string } }; message?: string })
            ?.response?.data?.message ||
          (submitErr as { message?: string })?.message ||
          'Failed to submit review. Please try again.';
        Alert.alert('Error', message);
      } finally {
        setSubmitting(false);
      }
    },
    [applyReviewList, existingReviewId, reviews, stationId],
  );

  const handleDeleteReview = useCallback(
    async (reviewId: string) => {
      if (!stationId) return;

      setSubmitting(true);
      try {
        await reviewService.delete(reviewId);
        const nextReviews = reviews.filter((review) => review.id !== reviewId);
        await applyReviewList(nextReviews);
        setExistingReviewId(null);
        setUserReviewDraft(null);
        await publishReviewUpdate(stationId);
      } catch (deleteErr: unknown) {
        const message =
          (deleteErr as { response?: { data?: { message?: string } }; message?: string })
            ?.response?.data?.message ||
          (deleteErr as { message?: string })?.message ||
          'Failed to delete review. Please try again.';
        Alert.alert('Error', message);
      } finally {
        setSubmitting(false);
      }
    },
    [applyReviewList, reviews, stationId],
  );

  const handleReviewMenuPress = useCallback(
    (item: ReviewItem) => {
      Alert.alert('Your Review', undefined, [
        {
          text: 'Edit',
          onPress: () => {
            openWriteReviewModal({
              reviewId: item.id,
              rating: item.rating,
              text: item.body,
            });
          },
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Delete review?',
              'This will remove your review from this store.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => handleDeleteReview(item.id),
                },
              ],
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    },
    [handleDeleteReview, openWriteReviewModal],
  );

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
          height: headerBgHeight,
        },
        body: {
          flex: 1,
          overflow: 'visible',
        },
        stickyHeader: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          width: screenWidth,
          zIndex: 10,
          elevation: 10,
          backgroundColor: 'transparent',
          overflow: 'visible',
        },
        headerBlock: {
          width: screenWidth,
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
          position: 'relative',
          zIndex: 10,
          elevation: 10,
        },
        titleClip: {
          width: '100%',
          overflow: 'hidden',
        },
        titleInner: {
          width: '100%',
          paddingLeft: u(4),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
        },
        listScroll: {
          flex: 1,
          overflow: 'visible',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(layout.subtitleMarginTop),
          marginBottom: u(layout.subtitleMarginBottom),
          alignSelf: 'stretch',
          paddingRight: u(4),
          ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
        },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(32),
          overflow: 'visible',
        },
        writeReviewWrap: {
          paddingHorizontal: u(layout.contentPadX),
          zIndex: 5,
        },
        reviewsBlock: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: u(8),
        },
        emptyWrap: {
          marginTop: u(8),
          paddingVertical: u(16),
        },
      }),
    [headerBgHeight, insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={headerBgHeight}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.body}>
        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces
          keyboardShouldPersistTaps="handled"
          onScroll={handleScroll}
          scrollEventThrottle={16}
          removeClippedSubviews={false}
        >
          <View style={{ height: scrollSpacerHeight }} />

          {loading ? (
            <RatingsReviewsSkeleton u={u} />
          ) : (
            <>
              <View style={{ marginTop: u(layout.heroSpacer), overflow: 'visible', zIndex: 8, elevation: 8 }}>
                <RatingsHeroCardsStack
                  u={u}
                  score={summaryScore}
                  reviewCount={reviewCountLabel}
                  distributionRows={distributionRows}
                />
              </View>

              <View style={styles.writeReviewWrap}>
                <RatingsWriteReviewButton u={u} onPress={handleWriteReview} />
              </View>

              <View style={styles.reviewsBlock}>
                {reviews.length === 0 ? (
                  <View style={styles.emptyWrap}>
                    <FyngoEmptyState
                      u={u}
                      title="No reviews yet"
                      description="Be the first to share your experience at this store."
                    />
                  </View>
                ) : (
                  reviews.map((item) => (
                    <RatingsReviewCard
                      key={item.id}
                      u={u}
                      item={item}
                      onMenuPress={handleReviewMenuPress}
                    />
                  ))
                )}
              </View>
            </>
          )}
        </ScrollView>

        <Animated.View
          style={[styles.stickyHeader, { height: headerOverlayHeight }]}
          pointerEvents="box-none"
        >
          <View style={styles.headerBlock} onLayout={handleHeaderLayout}>
            <View style={{ marginBottom: u(20) }}>
              <SettingsBackButton u={u} onPress={handleBack} />
            </View>

            <Animated.View
              style={[
                styles.titleClip,
                {
                  height: titleClipHeight,
                  marginBottom: titleBlockMarginBottom,
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.titleInner,
                  {
                    opacity: titleBlockOpacity,
                    transform: [{ translateY: titleBlockTranslateY }],
                  },
                ]}
              >
                <Text style={styles.title} numberOfLines={2}>
                  Ratings & Reviews
                </Text>
                <Text style={styles.subtitle} numberOfLines={1} ellipsizeMode="tail">
                  {subtitle}
                </Text>
              </Animated.View>
            </Animated.View>
          </View>
        </Animated.View>
      </View>

      <WriteReviewModal
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={writeReviewVisible}
        onClose={handleCloseWriteReview}
        onSubmit={handleSubmitReview}
        submitting={submitting}
        initialRating={initialReviewRating}
        initialReview={initialReviewText}
      />
    </View>
  );
}
