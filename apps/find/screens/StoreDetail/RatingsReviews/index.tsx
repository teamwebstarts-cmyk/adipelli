import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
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
  const [submitting, setSubmitting] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const distributionRows = useMemo(
    () => computeRatingDistribution(rawRatings.map((rating) => ({ rating }))),
    [rawRatings],
  );

  useEffect(() => {
    let mounted = true;
    session.getUser().then((user) => {
      if (mounted) {
        setCurrentUserId(user?._id ? String(user._id) : null);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const loadReviews = useCallback(async () => {
    if (!stationId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await reviewService.getByStore(stationId, { page: 1, limit: 50 });
      const mapped = mapReviewResponse(response.reviews ?? []);
      const user = await session.getUser();
      const userId = user?._id ? String(user._id) : null;
      setCurrentUserId(userId);
      setReviews(mapped.map((review) => mapToReviewItem(review, userId)));
      setRawRatings(mapped.map((review) => review.rating));

      const total = response.pagination?.total ?? mapped.length;
      const avg =
        mapped.length > 0
          ? mapped.reduce((sum, r) => sum + r.rating, 0) / mapped.length
          : 0;
      setSummaryScore(avg > 0 ? avg.toFixed(1) : '0.0');
      setReviewCountLabel(`Based on ${total} Review${total === 1 ? '' : 's'}`);
    } catch (loadErr) {
      console.error('Failed to load reviews:', loadErr);
      setReviews([]);
      setRawRatings([]);
    } finally {
      setLoading(false);
    }
  }, [stationId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const openWriteReviewModal = useCallback(
    async (prefill?: { reviewId: string; rating: number; text: string }) => {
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

      setInitialReviewRating(0);
      setInitialReviewText('');
      setExistingReviewId(null);

      try {
        const existing = await reviewService.getByUserAndStore(stationId);
        if (existing) {
          setExistingReviewId(String(existing._id));
          setInitialReviewRating(existing.rating ?? 0);
          setInitialReviewText(existing.comment ?? '');
        }
      } catch {
        setExistingReviewId(null);
      }

      setWriteReviewVisible(true);
    },
    [stationId],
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
        if (existingReviewId) {
          await reviewService.update(existingReviewId, payload.rating, payload.review);
        } else {
          await reviewService.create(stationId, payload.rating, payload.review);
        }
        setWriteReviewVisible(false);
        setExistingReviewId(null);
        await loadReviews();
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
    [existingReviewId, loadReviews, stationId],
  );

  const handleDeleteReview = useCallback(
    async (reviewId: string) => {
      if (!stationId) return;

      setSubmitting(true);
      try {
        await reviewService.delete(reviewId);
        setExistingReviewId(null);
        await loadReviews();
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
    [loadReviews, stationId],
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
          height: u(layout.headerGradientHeight) + insets.top,
        },
        content: {
          flex: 1,
        },
        headerBlock: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(layout.subtitleMarginTop),
        },
        scrollContent: {
          paddingBottom: insets.bottom + u(32),
        },
        heroSpacer: {
          marginTop: u(54),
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
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.content}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces
        >
          <View style={styles.headerBlock}>
            <View style={{ marginBottom: u(20) }}>
              <SettingsBackButton u={u} onPress={handleBack} />
            </View>
            <Text style={styles.title}>Ratings & Reviews</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>

          {loading ? (
            <View style={styles.heroSpacer}>
              <RatingsReviewsSkeleton u={u} />
            </View>
          ) : (
            <>
              <View style={styles.heroSpacer}>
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
                      showSparkle={false}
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
