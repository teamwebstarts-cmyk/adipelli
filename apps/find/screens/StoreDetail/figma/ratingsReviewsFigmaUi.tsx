import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import {
  getDistributionSegments,
  RATINGS_REVIEWS_ICONS,
  RATINGS_REVIEWS_IMAGES,
  RATINGS_REVIEWS_LAYOUT,
  RATINGS_SUMMARY,
  computeRatingDistribution,
  type RatingDistributionRow,
  type ReviewItem,
} from './ratingsReviewsScreenAssets';

type ScaleProps = { u: (n: number) => number };

function ReviewStarRow({
  u,
  rating,
}: ScaleProps & { rating: number }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const Filled = RATINGS_REVIEWS_ICONS.reviewStarFilled;
  const Empty = RATINGS_REVIEWS_ICONS.reviewStarEmpty;
  return (
    <View style={[styles.starRow, { gap: u(L.reviewStarGap) }]}>
      {Array.from({ length: 5 }, (_, index) => {
        const StarIcon = rating >= index + 1 ? Filled : Empty;
        return (
          <StarIcon
            key={index}
            width={u(L.reviewStarSize)}
            height={u(L.reviewStarSize)}
          />
        );
      })}
    </View>
  );
}

export function RatingsDistributionRowView({
  u,
  row,
  isLast = false,
}: ScaleProps & { row: RatingDistributionRow; isLast?: boolean }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const segments = getDistributionSegments(row);
  return (
    <View style={{ marginBottom: isLast ? 0 : u(L.distributionRowGap) }}>
      <View style={styles.distributionHeader}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.distributionLabelSize),
            color: L.distributionLabelColor,
            textTransform: 'capitalize',
          }}
        >
          {row.label}
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(L.distributionPercentSize),
            color: L.distributionPercentColor,
            textTransform: 'capitalize',
          }}
        >
          {row.percent}
        </Text>
      </View>
      <View
        style={[
          styles.segmentRow,
          { marginTop: u(8), gap: u(L.distributionSegmentGap) },
        ]}
      >
        {segments.map((color, index) => (
          <View
            key={`${row.id}-${index}`}
            style={{
              width: u(L.distributionSegmentWidth),
              height: u(L.distributionSegmentHeight),
              borderRadius: u(L.distributionSegmentRadius),
              backgroundColor: color,
            }}
          />
        ))}
      </View>
    </View>
  );
}

function SummaryStarRow({
  u,
  score,
}: ScaleProps & { score: string }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const Filled = RATINGS_REVIEWS_ICONS.reviewStarFilled;
  const Empty = RATINGS_REVIEWS_ICONS.reviewStarEmpty;
  const numericScore = Number.parseFloat(score);
  const rating = Number.isFinite(numericScore) ? Math.round(numericScore) : 0;
  const starSize = u(L.summaryStarsHeight);

  return (
    <View style={[styles.starRow, { gap: u(6), marginTop: u(8) }]}>
      {Array.from({ length: 5 }, (_, index) => {
        const StarIcon = rating >= index + 1 ? Filled : Empty;
        return (
          <StarIcon key={index} width={starSize} height={starSize} />
        );
      })}
    </View>
  );
}

export function RatingsSummaryCard({
  u,
  score = RATINGS_SUMMARY.score,
  reviewCount = RATINGS_SUMMARY.reviewCount,
}: ScaleProps & {
  score?: string;
  reviewCount?: string;
}) {
  const L = RATINGS_REVIEWS_LAYOUT;
  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.summaryCardRadius}
      shadowBackgroundColor="#ffffff"
      style={{
        width: u(L.summaryCardWidth),
        height: u(L.summaryCardHeight),
      }}
    >
      <View
        style={[
          styles.summaryCard,
          {
            width: '100%',
            height: '100%',
            borderColor: L.summaryCardBorderColor,
            borderTopLeftRadius: u(L.summaryCardRadius),
            borderTopRightRadius: u(L.summaryCardRadius),
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
          },
        ]}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.summaryScoreSize),
            lineHeight: u(L.summaryScoreLineHeight),
            color: '#000000',
            textAlign: 'center',
            textTransform: 'capitalize',
          }}
        >
          {score}
        </Text>
        <SummaryStarRow u={u} score={score} />
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.summaryReviewCountSize),
            lineHeight: u(L.summaryScoreLineHeight),
            color: L.summaryReviewCountColor,
            textAlign: 'center',
            textTransform: 'capitalize',
            marginTop: u(10),
          }}
        >
          {reviewCount}
        </Text>
      </View>
    </ProductCardShadowShell>
  );
}

export function RatingsDistributionCard({
  u,
  rows,
}: ScaleProps & { rows: RatingDistributionRow[] }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  if (rows.length === 0) return null;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.distributionCardRadius}
      shadowBackgroundColor={L.distributionCardBg}
      style={{ width: u(L.distributionCardWidth) }}
    >
      <View
        style={[
          styles.distributionCard,
          {
            width: '100%',
            borderRadius: u(L.distributionCardRadius),
            borderColor: L.distributionCardBorderColor,
            backgroundColor: L.distributionCardBg,
            paddingTop: u(18),
            paddingHorizontal: u(20),
            paddingBottom: u(20),
          },
        ]}
      >
        {rows.map((row, index) => (
          <RatingsDistributionRowView
            key={row.id}
            u={u}
            row={row}
            isLast={index === rows.length - 1}
          />
        ))}
      </View>
    </ProductCardShadowShell>
  );
}

/**
 * Mascot mirrored (scaleX) and in front of summary card — matches fingo-ui RatingsHeroCardsStack.
 */
export function RatingsHeroCardsStack({
  u,
  score,
  reviewCount,
  distributionRows = [],
}: ScaleProps & {
  score?: string;
  reviewCount?: string;
  distributionRows?: RatingDistributionRow[];
}) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const mascotOffsetAboveSummary = L.summaryCardTop - L.mascotTop;
  const showDistribution = distributionRows.length > 0;
  const mascotSlotWidth = u(L.mascotWidth + L.mascotBleedLeft + L.mascotBleedRight);

  return (
    <View
      style={{
        width: u(L.frameWidth),
        alignSelf: 'center',
        position: 'relative',
        marginBottom: u(L.heroStackMarginBottom),
        overflow: 'visible',
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: u(L.mascotLeft - L.mascotBleedLeft),
          top: u(-mascotOffsetAboveSummary),
          width: mascotSlotWidth,
          height: u(L.mascotHeight),
          zIndex: L.mascotBehindZIndex,
          elevation: L.mascotBehindZIndex,
          overflow: 'visible',
        }}
      >
        <Image
          source={RATINGS_REVIEWS_IMAGES.mascot}
          style={{
            position: 'absolute',
            left: u(L.mascotBleedLeft),
            width: u(L.mascotWidth),
            height: '100%',
            transform: [{ scaleX: -1 }],
          }}
          resizeMode="contain"
          fadeDuration={0}
          accessibilityLabel="Fyngo fox mascot behind rating card"
        />
      </View>

      <View
        style={{
          zIndex: L.summaryCardZIndex,
          marginLeft: u(L.summaryCardLeft),
          alignSelf: 'flex-start',
        }}
      >
        <RatingsSummaryCard u={u} score={score} reviewCount={reviewCount} />
      </View>

      {showDistribution ? (
        <View
          style={{
            zIndex: L.distributionCardZIndex,
            marginTop: u(-L.cardsOverlap),
            alignSelf: 'center',
            width: u(L.distributionCardWidth),
          }}
        >
          <RatingsDistributionCard u={u} rows={distributionRows} />
        </View>
      ) : null}
    </View>
  );
}

export function RatingsWriteReviewButton({
  u,
  onPress,
}: ScaleProps & { onPress?: () => void }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const Icon = RATINGS_REVIEWS_ICONS.pencilWrite;
  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.writeReviewRadius}
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        marginTop: u(L.writeReviewMarginTop),
        marginBottom: u(L.writeReviewMarginBottom),
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Write a review"
        style={[
          styles.writeReviewButton,
          {
            width: '100%',
            height: u(L.writeReviewHeight),
            borderRadius: u(L.writeReviewRadius),
            borderColor: L.writeReviewBorderColor,
          },
        ]}
      >
        <Icon width={u(L.writeReviewIconSize)} height={u(L.writeReviewIconSize)} />
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.writeReviewTextSize),
            lineHeight: u(23),
            color: L.writeReviewTextColor,
            letterSpacing: u(L.writeReviewLetterSpacing),
            textTransform: 'uppercase',
            marginLeft: u(10),
          }}
        >
          Write a Review
        </Text>
      </Pressable>
    </ProductCardShadowShell>
  );
}

function ReviewInitialsAvatar({
  u,
  initials,
  name,
}: ScaleProps & { initials: string; name: string }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const size = u(L.reviewAvatarSize);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#ffe6d5',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityLabel={`${name} initials`}
    >
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(14),
          color: '#fe5200',
          letterSpacing: u(-0.14),
        }}
      >
        {initials}
      </Text>
    </View>
  );
}

export function RatingsReviewCard({
  u,
  item,
  onMenuPress,
}: ScaleProps & {
  item: ReviewItem;
  onMenuPress?: (item: ReviewItem) => void;
}) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const MoreIcon = RATINGS_REVIEWS_ICONS.menuDots;
  return (
    <View style={{ marginBottom: u(L.reviewSectionGap) }}>
      <View style={[styles.reviewHeader, { gap: u(L.reviewHeaderGap) }]}>
        <View style={[styles.reviewLead, { gap: u(L.reviewLeadGap), flex: 1 }]}>
          <ReviewInitialsAvatar u={u} initials={item.initials} name={item.name} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.reviewNameSize),
                lineHeight: u(20),
                color: L.reviewNameColor,
                letterSpacing: u(-0.16),
              }}
            >
              {item.name}
            </Text>
            <View
              style={[
                styles.reviewMeta,
                {
                  marginTop: u(L.reviewNameToStarsGap),
                  gap: u(L.reviewStarsToTimeGap),
                },
              ]}
            >
              <ReviewStarRow u={u} rating={item.rating} />
              <Text
                style={{
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(L.reviewTimeSize),
                  lineHeight: u(18),
                  color: L.reviewTimeColor,
                  letterSpacing: u(-0.14),
                }}
              >
                {item.timeAgo}
              </Text>
            </View>
          </View>
        </View>
        {item.isOwnReview ? (
          <Pressable
            onPress={() => onMenuPress?.(item)}
            accessibilityRole="button"
            accessibilityLabel="Review options"
            hitSlop={8}
            style={styles.moreButton}
          >
            <MoreIcon
              width={u(L.reviewMoreIconSize)}
              height={u(L.reviewMoreIconSize)}
            />
          </Pressable>
        ) : null}
      </View>
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.reviewBodySize),
          lineHeight: u(L.reviewBodyLineHeight),
          color: L.reviewBodyColor,
          letterSpacing: u(-0.13),
          marginTop: u(L.reviewBodyMarginTop),
        }}
      >
        {item.body}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  distributionCard: {
    borderWidth: 1,
  },
  distributionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  segmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  writeReviewButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  reviewLead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  reviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  moreButton: {
    paddingTop: 2,
  },
});
