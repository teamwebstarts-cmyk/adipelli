import type { ImageSourcePropType } from 'react-native';

import SummaryStarsIcon from '../../../assets/icons/ratings_reviews/summary_stars_4_5.svg';
import PencilWriteIcon from '../../../assets/icons/ratings_reviews/icon_pencil_write.svg';
import ReviewStarFilledIcon from '../../../assets/icons/ratings_reviews/review_star_filled.svg';
import ReviewStarEmptyIcon from '../../../assets/icons/ratings_reviews/review_star_empty.svg';
import StarFilledIcon from '../../../assets/icons/ratings_reviews/star_filled.svg';
import StarEmptyIcon from '../../../assets/icons/ratings_reviews/star_empty.svg';
import MenuDotsIcon from '../../../assets/icons/ratings_reviews/icon_menu_dots.svg';

const SEGMENT_EMPTY = '#f1f1f1';

function buildSegments(filledCount: number, color: string): string[] {
  return Array.from({ length: 8 }, (_, index) =>
    index < filledCount ? color : SEGMENT_EMPTY,
  );
}

/** Figma 800:2525 — Ratings & Reviews (428×926). */
export const RATINGS_REVIEWS_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  subtitleSize: 16,
  subtitleColor: 'rgba(2, 2, 2, 0.7)',
  subtitleLineHeight: 24,
  subtitleMarginTop: 0,
  /** Small breathing room below store name before hero. */
  subtitleMarginBottom: 10,
  subtitleToHeroGap: 0,
  /** Gap between header block and hero stack (fingo-ui uses 54). */
  heroSpacer: 50,
  mascotWidth: 174.22,
  mascotHeight: 174.22,
  mascotLeft: 229.56,
  mascotTop: 120.64,
  /** Room for scaleX flip — left paw/tail must not clip (fingo slot is tight). */
  mascotBleedLeft: 44,
  mascotBleedRight: 56,
  summaryCardWidth: 319.3,
  summaryCardHeight: 156.65,
  summaryCardLeft: 54.2,
  summaryCardTop: 199.83,
  summaryCardRadius: 15,
  summaryCardBorderColor: '#ffe6d5',
  summaryScoreSize: 40,
  summaryScoreLineHeight: 35,
  summaryStarsWidth: 216.76,
  summaryStarsHeight: 33.54,
  summaryReviewCountSize: 16,
  summaryReviewCountColor: '#3f3f3f',
  cardsOverlap: 6,
  distributionCardWidth: 385,
  distributionCardMinHeight: 260,
  distributionCardRadius: 15,
  distributionCardBorderColor: '#ffe6d5',
  distributionCardBg: '#fefefe',
  distributionLabelSize: 14,
  distributionLabelColor: '#3f3f3f',
  distributionPercentSize: 12,
  distributionPercentColor: '#191818',
  distributionRowGap: 22,
  distributionSegmentWidth: 40,
  distributionSegmentHeight: 6,
  distributionSegmentGap: 3.47,
  distributionSegmentRadius: 100,
  writeReviewHeight: 55,
  writeReviewRadius: 13,
  writeReviewBorderColor: '#fe5200',
  writeReviewTextSize: 16,
  writeReviewTextColor: '#fe5200',
  writeReviewLetterSpacing: 1,
  writeReviewIconSize: 16,
  writeReviewMarginTop: 12,
  writeReviewMarginBottom: 40,
  heroStackMarginBottom: 12,
  mascotBehindZIndex: 4,
  summaryCardZIndex: 2,
  distributionCardZIndex: 3,
  reviewAvatarSize: 38,
  reviewNameSize: 16,
  reviewNameColor: '#333333',
  reviewStarSize: 16,
  reviewStarGap: 4,
  reviewTimeSize: 14,
  reviewTimeColor: '#333333',
  reviewBodySize: 13,
  reviewBodyColor: '#333333',
  reviewBodyLineHeight: 19.24,
  reviewHeaderGap: 16,
  reviewLeadGap: 8,
  reviewNameToStarsGap: 4,
  reviewStarsToTimeGap: 4,
  reviewBodyMarginTop: 12,
  reviewSectionGap: 24,
  reviewMoreIconSize: 24,
} as const;

export const RATINGS_REVIEWS_IMAGES = {
  mascot: require('@/assets/images/store_details/mascot_fox.png'),
  avatarCourtney: require('@/assets/images/store_details/avatar_courtney.png'),
  avatarCameron: require('@/assets/images/store_details/avatar_cameron.png'),
  avatarJane: require('@/assets/images/store_details/avatar_jane.png'),
} as const;

export const RATINGS_REVIEWS_ICONS = {
  summaryStars: SummaryStarsIcon,
  pencilWrite: PencilWriteIcon,
  reviewStarFilled: ReviewStarFilledIcon,
  reviewStarEmpty: ReviewStarEmptyIcon,
  starFilled: StarFilledIcon,
  starEmpty: StarEmptyIcon,
  menuDots: MenuDotsIcon,
} as const;

export type RatingDistributionRow = {
  id: string;
  label: string;
  percent: string;
  filledCount: number;
  color: string;
};

/** Each row uses only its own category color — no mixed greens/yellows on lower rows. */
export const RATINGS_DISTRIBUTION: RatingDistributionRow[] = [
  {
    id: 'excellent',
    label: 'Excelent',
    percent: '78%',
    filledCount: 8,
    color: '#04c129',
  },
  {
    id: 'good',
    label: 'Good',
    percent: '16%',
    filledCount: 4,
    color: '#98d86c',
  },
  {
    id: 'average',
    label: 'Average',
    percent: '8%',
    filledCount: 1,
    color: '#fbd121',
  },
  {
    id: 'below-average',
    label: 'Below Average',
    percent: '5%',
    filledCount: 1,
    color: '#fba72c',
  },
  {
    id: 'poor',
    label: 'Poor',
    percent: '2%',
    filledCount: 1,
    color: '#f91f12',
  },
];

export function getDistributionSegments(row: RatingDistributionRow): string[] {
  return buildSegments(row.filledCount, row.color);
}

export function computeRatingDistribution(
  reviews: { rating: number }[],
): RatingDistributionRow[] {
  const total = reviews.length;
  if (total === 0) return [];

  const buckets: Array<{
    id: string;
    label: string;
    match: (rating: number) => boolean;
    color: string;
  }> = [
    { id: 'excellent', label: 'Excelent', match: (rating) => rating >= 5, color: '#04c129' },
    { id: 'good', label: 'Good', match: (rating) => rating === 4, color: '#98d86c' },
    { id: 'average', label: 'Average', match: (rating) => rating === 3, color: '#fbd121' },
    {
      id: 'below-average',
      label: 'Below Average',
      match: (rating) => rating === 2,
      color: '#fba72c',
    },
    { id: 'poor', label: 'Poor', match: (rating) => rating <= 1, color: '#f91f12' },
  ];

  return buckets.map((bucket) => {
    const count = reviews.filter((review) => bucket.match(review.rating)).length;
    const percentValue = Math.round((count / total) * 100);
    const filledCount = Math.max(0, Math.min(8, Math.round((percentValue / 100) * 8)));
    return {
      id: bucket.id,
      label: bucket.label,
      percent: `${percentValue}%`,
      filledCount,
      color: bucket.color,
    };
  });
}

export type ReviewItem = {
  id: string;
  name: string;
  initials: string;
  rating: number;
  timeAgo: string;
  body: string;
  isOwnReview?: boolean;
};

export const RATINGS_REVIEWS_MOCK: ReviewItem[] = [
  {
    id: '1',
    name: 'Courtney Henry',
    initials: 'CH',
    rating: 5,
    timeAgo: '2 mins ago',
    body:
      'Consequat velit qui adipisicing sunt do rependerit ad laborum tempor ullamco exercitation. Ullamco tempor adipisicing et voluptate duis sit esse aliqua',
  },
  {
    id: '2',
    name: 'Cameron Williamson',
    initials: 'CW',
    rating: 4,
    timeAgo: '2 mins ago',
    body:
      'Consequat velit qui adipisicing sunt do rependerit ad laborum tempor ullamco.',
  },
  {
    id: '3',
    name: 'Jane Cooper',
    initials: 'JC',
    rating: 3,
    timeAgo: '2 mins ago',
    body: 'Ullamco tempor adipisicing et voluptate duis sit esse aliqua esse ex.',
  },
];

export const RATINGS_SUMMARY = {
  score: '4.5',
  reviewCount: 'Based on 23 Reviews',
} as const;
