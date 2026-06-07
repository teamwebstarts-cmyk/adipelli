import {
  RATINGS_REVIEWS_ICONS,
} from './ratingsReviewsScreenAssets';

/** Figma 936:1855 — Write a Review bottom sheet (428×926). */
export const WRITE_REVIEW_MODAL_LAYOUT = {
  frameWidth: 428,
  sheetWidth: 410,
  sheetMinHeight: 533.153,
  sheetRadius: 25,
  sheetBottom: 10,
  contentWidth: 365,
  handleWidth: 60,
  handleHeight: 5,
  handleColor: '#d9d9d9',
  handleMarginTop: 11,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  titleMarginTop: 14,
  subtitleSize: 14,
  subtitleColor: '#000000',
  subtitleLineHeight: 20,
  subtitleMaxWidth: 241,
  subtitleMarginTop: 8,
  ratingPromptSize: 14,
  ratingPromptMarginTop: 20,
  /** Same star icons/size as RatingsReviewCard */
  modalStarSize: 16,
  modalStarGap: 4,
  starsMarginTop: 12,
  inputLabelSize: 16,
  inputLabelColor: '#282727',
  inputLabelMarginTop: 24,
  inputHeight: 128.099,
  inputRadius: 12,
  inputBorderColor: '#dddddd',
  inputPad: 16,
  inputTextSize: 16,
  inputTextColor: '#282727',
  inputMarginTop: 8,
  buttonWidth: 365,
  buttonHeight: 55,
  buttonRadius: 13,
  buttonMarginTop: 28,
  buttonTextSize: 16,
  buttonLetterSpacing: 1,
  homeIndicatorWidth: 148.373,
  homeIndicatorHeight: 5.707,
  homeIndicatorMarginTop: 16,
  homeIndicatorColor: 'rgba(143,143,143,0.15)',
} as const;

export const WRITE_REVIEW_MODAL_COPY = {
  title: 'Write a Review',
  subtitle:
    'Share your experience and help others make better  decisions.',
  ratingPrompt: 'How did we do?',
  inputLabel: 'Write review',
  inputPlaceholder: 'Tell us about your experience...',
  submitLabel: 'Submit Review',
} as const;

export const WRITE_REVIEW_MODAL_ICONS = {
  starFilled: RATINGS_REVIEWS_ICONS.reviewStarFilled,
  starEmpty: RATINGS_REVIEWS_ICONS.reviewStarEmpty,
} as const;
