import type { ImageSourcePropType } from 'react-native';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import StarFilledIcon from '@/assets/icons/ratings-reviews/star-filled.svg';
import StarEmptyIcon from '@/assets/icons/ratings-reviews/star-empty.svg';
import StarReviewFilledIcon from '@/assets/icons/ratings-reviews/star-review-filled.svg';
import StarReviewEmptyIcon from '@/assets/icons/ratings-reviews/star-review-empty.svg';
import WriteReviewIcon from '@/assets/icons/ratings-reviews/icon-write-review.svg';
import MoreOptionsIcon from '@/assets/icons/ratings-reviews/icon-more-options.svg';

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
  subtitleMarginTop: 6,
  subtitleMarginBottom: 28,
  backButtonSize: 35,
  backButtonRadius: 10,
  backBorderColor: '#ffe6d5',
  mascotSize: 174.223,
  mascotRight: 24.22,
  mascotTop: 120.64,
  summaryCardWidth: 319.296,
  summaryCardHeight: 156.65,
  summaryCardRadius: 15,
  summaryCardBorderColor: '#ffe6d5',
  summaryScoreSize: 40,
  summaryScoreLineHeight: 35,
  summaryStarSize: 22.58,
  summaryStarGap: 4,
  summaryReviewCountSize: 16,
  summaryReviewCountColor: '#3f3f3f',
  distributionCardWidth: 385,
  distributionCardHeight: 260,
  distributionCardRadius: 15,
  distributionCardBorderColor: '#ffe6d5',
  distributionCardBg: '#fefefe',
  distributionLabelSize: 14,
  distributionLabelColor: '#3f3f3f',
  distributionPercentSize: 12,
  distributionPercentColor: '#191818',
  distributionRowGap: 44.4,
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
  writeReviewIconSize: 18,
  writeReviewMarginTop: 20,
  reviewAvatarSize: 38,
  reviewNameSize: 16,
  reviewNameColor: '#333333',
  reviewStarSize: 16,
  reviewTimeSize: 14,
  reviewTimeColor: '#333333',
  reviewBodySize: 13,
  reviewBodyColor: '#333333',
  reviewBodyLineHeight: 19.24,
  reviewBlockGap: 12,
  reviewSectionGap: 24,
  reviewMoreIconSize: 24,
} as const;

export const RATINGS_REVIEWS_IMAGES = {
  mascot: require('../../assets/images/ratings-reviews/mascot-fox.png'),
  avatarCourtney: require('../../assets/images/ratings-reviews/avatar-courtney.png'),
  avatarCameron: require('../../assets/images/ratings-reviews/avatar-cameron.png'),
  avatarJane: require('../../assets/images/ratings-reviews/avatar-jane.png'),
} as const;

export const RATINGS_REVIEWS_ICONS = {
  backArrow: BackArrowIcon,
  starFilled: StarFilledIcon,
  starEmpty: StarEmptyIcon,
  starReviewFilled: StarReviewFilledIcon,
  starReviewEmpty: StarReviewEmptyIcon,
  writeReview: WriteReviewIcon,
  moreOptions: MoreOptionsIcon,
} as const;

export type RatingDistributionRow = {
  id: string;
  label: string;
  percent: string;
  segments: string[];
};

/** Segment colors per Figma 853:3808 / 901:15635+. */
export const RATINGS_DISTRIBUTION: RatingDistributionRow[] = [
  {
    id: 'excellent',
    label: 'Excelent',
    percent: '78%',
    segments: [
      '#04c129',
      '#04c129',
      '#04c129',
      '#04c129',
      '#04c129',
      '#04c129',
      '#04c129',
      '#f1f1f1',
    ],
  },
  {
    id: 'good',
    label: 'Good',
    percent: '16%',
    segments: [
      '#98d86c',
      '#98d86c',
      '#98d86c',
      '#98d86c',
      '#f1f1f1',
      '#f1f1f1',
      '#f1f1f1',
      '#f1f1f1',
    ],
  },
  {
    id: 'average',
    label: 'Average',
    percent: '8%',
    segments: [
      '#04c129',
      '#04c129',
      '#fbd121',
      '#f1f1f1',
      '#f1f1f1',
      '#f1f1f1',
      '#f1f1f1',
      '#f1f1f1',
    ],
  },
  {
    id: 'below-average',
    label: 'Below Average',
    percent: '5%',
    segments: [
      '#04c129',
      '#04c129',
      '#fbd121',
      '#fba72c',
      '#f1f1f1',
      '#f1f1f1',
      '#f1f1f1',
      '#f1f1f1',
    ],
  },
  {
    id: 'poor',
    label: 'Poor',
    percent: '2%',
    segments: [
      '#04c129',
      '#04c129',
      '#fbd121',
      '#fba72c',
      '#f91f12',
      '#f1f1f1',
      '#f1f1f1',
      '#f1f1f1',
    ],
  },
];

export type ReviewItem = {
  id: string;
  name: string;
  avatar: ImageSourcePropType;
  rating: number;
  timeAgo: string;
  body: string;
};

export const RATINGS_REVIEWS_MOCK: ReviewItem[] = [
  {
    id: '1',
    name: 'Courtney Henry',
    avatar: RATINGS_REVIEWS_IMAGES.avatarCourtney,
    rating: 5,
    timeAgo: '2 mins ago',
    body:
      'Consequat velit qui adipisicing sunt do rependerit ad laborum tempor ullamco exercitation. Ullamco tempor adipisicing et voluptate duis sit esse aliqua',
  },
  {
    id: '2',
    name: 'Cameron Williamson',
    avatar: RATINGS_REVIEWS_IMAGES.avatarCameron,
    rating: 4,
    timeAgo: '2 mins ago',
    body:
      'Consequat velit qui adipisicing sunt do rependerit ad laborum tempor ullamco.',
  },
  {
    id: '3',
    name: 'Jane Cooper',
    avatar: RATINGS_REVIEWS_IMAGES.avatarJane,
    rating: 3,
    timeAgo: '2 mins ago',
    body: 'Ullamco tempor adipisicing et voluptate duis sit esse aliqua esse ex.',
  },
];

export const RATINGS_SUMMARY = {
  score: '4.5',
  reviewCount: 'Based on 23 Reviews',
  summaryStars: 4.5,
} as const;
