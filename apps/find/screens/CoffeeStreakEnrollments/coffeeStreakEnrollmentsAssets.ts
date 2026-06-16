/**
 * Coffee Streak Enrollments screen — design tokens and assets.
 *
 * Figma reference (Figma node — title "Coffee Streak", subtitle
 * "Brew your habit, earn rewards"). Card outer size 385 × 152.24,
 * 16 radius. Title size 22, subtitle size 14. Circle indicator 75×75
 * on the right with "3/5" text in white on `#63270B` and an orange
 * progress arc in `#FE5200` around it.
 *
 * These values are the single source of truth for the screen, the
 * skeleton, and the per-store card. Adjust here, not in the components.
 */

export const COFFEE_STREAK_ENROLLMENTS_LAYOUT = {
  /** Figma 428 — same canvas as the rest of the Find app. */
  frameWidth: 428,
  /** 21.5px — matches `DEALS_LAYOUT.contentPadX` / `COFFEE_STREAK_LAYOUT.contentPadX`. */
  contentPadX: 21.5,
  /** 385px — 428 − 2×21.5. */
  contentWidth: 385,
  /** Soft peach / cream gradient at the top — same height as DealsHub. */
  headerGradientHeight: 280,
  /** Gap from the header block bottom to the first card. */
  headerGapBelow: 24,
  /** Gap from the title block to the cards. */
  titleBlockMarginBottom: 20,

  titleSize: 22,
  titleLineHeight: 28,
  titleColor: '#101010',
  subtitleSize: 14,
  subtitleLineHeight: 20,
  subtitleColor: '#5b5b5b',
  /** Gap below the subtitle before the first card. */
  subtitleMarginBottom: 18,

  backButtonSize: 35,
  backButtonRadius: 10,
  backBorderColor: '#ffe6d5',
  coinBadgeWidth: 86,
  coinBadgeHeight: 35,
  coinBadgeRadius: 20,
  /**
   * Coin project is currently undefined across the Find app — force the
   * displayed balance to 0K on the header badge to match the rest of
   * the screens (DealsHub, Home, Referral all use the same forced-zero
   * convention). Override here if a real balance is wired in.
   */
  coinAmount: '0',

  cardWidth: 385,
  cardHeight: 152.24,
  cardRadius: 16,
  cardBorderColor: '#ffecdf',
  cardBg: '#ffffff',
  cardPaddingX: 16,
  cardPaddingY: 16,
  cardGap: 10,

  cardStoreIconSize: 16,
  cardStoreIconColor: '#FE5200',
  cardStoreNameSize: 14,
  cardStoreNameColor: '#4a4a4a',
  cardTitleSize: 16,
  cardTitleColor: '#101010',
  cardBodySize: 12,
  cardBodyColor: '#666666',
  viewStoresColor: '#fe5200',
  viewStoresWidth: 80,

  progressCircleSize: 75,
  progressCircleBg: '#63270B',
  progressArcColor: '#FE5200',
  progressArcBg: '#ffffff',
  progressTextColor: '#ffffff',
  progressTextSize: 16,
  progressArcStrokeWidth: 3,
} as const;
