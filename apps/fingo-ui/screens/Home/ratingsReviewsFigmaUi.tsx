import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import {
  RATINGS_REVIEWS_ICONS,
  RATINGS_REVIEWS_LAYOUT,
  type RatingDistributionRow,
  type ReviewItem,
} from './ratingsReviewsScreenAssets';

type ScaleProps = { u: (n: number) => number };

function StarRow({
  u,
  rating,
  size,
  Filled,
  Empty,
}: ScaleProps & {
  rating: number;
  size: number;
  Filled: React.ComponentType<{ width?: number; height?: number }>;
  Empty: React.ComponentType<{ width?: number; height?: number }>;
}) {
  const stars = [];
  for (let i = 1; i <= 5; i += 1) {
    const filled = rating >= i;
    const StarIcon = filled ? Filled : Empty;
    stars.push(
      <StarIcon key={i} width={u(size)} height={u(size)} />,
    );
  }
  return <View style={styles.starRow}>{stars}</View>;
}

function SummaryStarRow({
  u,
  score,
}: ScaleProps & { score: number }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const Filled = RATINGS_REVIEWS_ICONS.starFilled;
  const Empty = RATINGS_REVIEWS_ICONS.starEmpty;
  const stars = [];
  for (let i = 1; i <= 5; i += 1) {
    const filled = score >= i;
    const half = !filled && score > i - 1;
    const StarIcon = filled || half ? Filled : Empty;
    stars.push(
      <StarIcon
        key={i}
        width={u(L.summaryStarSize)}
        height={u(L.summaryStarSize)}
      />,
    );
  }
  return (
    <View style={[styles.starRow, { gap: u(L.summaryStarGap) }]}>
      {stars}
    </View>
  );
}

export function RatingsDistributionRowView({
  u,
  row,
  isLast = false,
}: ScaleProps & { row: RatingDistributionRow; isLast?: boolean }) {
  const L = RATINGS_REVIEWS_LAYOUT;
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
      <View style={[styles.segmentRow, { marginTop: u(8), gap: u(L.distributionSegmentGap) }]}>
        {row.segments.map((color, index) => (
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

export function RatingsSummaryCard({ u }: ScaleProps) {
  const L = RATINGS_REVIEWS_LAYOUT;
  return (
    <View
      style={[
        styles.summaryCard,
        {
          width: u(L.summaryCardWidth),
          minHeight: u(L.summaryCardHeight),
          borderRadius: u(L.summaryCardRadius),
          borderColor: L.summaryCardBorderColor,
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
        4.5
      </Text>
      <View style={{ marginTop: u(8) }}>
        <SummaryStarRow u={u} score={4.5} />
      </View>
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.summaryReviewCountSize),
          lineHeight: u(L.summaryScoreLineHeight),
          color: L.summaryReviewCountColor,
          textAlign: 'center',
          textTransform: 'capitalize',
          marginTop: u(12),
        }}
      >
        Based on 23 Reviews
      </Text>
    </View>
  );
}

export function RatingsWriteReviewButton({
  u,
  onPress,
}: ScaleProps & { onPress?: () => void }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const Icon = RATINGS_REVIEWS_ICONS.writeReview;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Write a review"
      style={[
        styles.writeReviewButton,
        {
          width: u(L.contentWidth),
          height: u(L.writeReviewHeight),
          borderRadius: u(L.writeReviewRadius),
          borderColor: L.writeReviewBorderColor,
          marginTop: u(L.writeReviewMarginTop),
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
  );
}

export function RatingsReviewRow({
  u,
  item,
}: ScaleProps & { item: ReviewItem }) {
  const L = RATINGS_REVIEWS_LAYOUT;
  const MoreIcon = RATINGS_REVIEWS_ICONS.moreOptions;
  return (
    <View style={{ marginBottom: u(L.reviewSectionGap) }}>
      <View style={styles.reviewHeader}>
        <View style={[styles.reviewLead, { gap: u(8) }]}>
          <Image
            source={item.avatar}
            style={{
              width: u(L.reviewAvatarSize),
              height: u(L.reviewAvatarSize),
              borderRadius: u(L.reviewAvatarSize / 2),
            }}
            accessibilityLabel={`${item.name} avatar`}
          />
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.reviewNameSize),
                color: L.reviewNameColor,
                letterSpacing: u(-0.16),
              }}
            >
              {item.name}
            </Text>
            <View style={[styles.reviewMeta, { marginTop: u(4), gap: u(4) }]}>
              <StarRow
                u={u}
                rating={item.rating}
                size={L.reviewStarSize}
                Filled={RATINGS_REVIEWS_ICONS.starReviewFilled}
                Empty={RATINGS_REVIEWS_ICONS.starReviewEmpty}
              />
              <Text
                style={{
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(L.reviewTimeSize),
                  color: L.reviewTimeColor,
                  letterSpacing: u(-0.14),
                }}
              >
                {item.timeAgo}
              </Text>
            </View>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Review options"
          hitSlop={8}
        >
          <MoreIcon
            width={u(L.reviewMoreIconSize)}
            height={u(L.reviewMoreIconSize)}
          />
        </Pressable>
      </View>
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.reviewBodySize),
          lineHeight: u(L.reviewBodyLineHeight),
          color: L.reviewBodyColor,
          letterSpacing: u(-0.13),
          marginTop: u(L.reviewBlockGap),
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
    gap: 4,
  },
  summaryCard: {
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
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
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 16,
  },
  reviewLead: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  reviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
});
