import IconScanReceipt from '../../../assets/images/rewoard and offer icosn/Group 1171278047.svg';

/** Figma 534:7181 — Scan Receipt banner (385×70), row layout with vertical center align. */
export const SCAN_RECEIPT_BANNER_LAYOUT = {
  width: 385,
  height: 70,
  radius: 13,
  color: '#fe5200',
  /** Left inset — matching Figma Group 1171278047 position. */
  contentPadLeft: 16,
  /** Scan icon — Group 1171278047 (557:841). */
  scanIconWidth: 38.8,
  scanIconHeight: 34.143,
  /** Gap icon → title. */
  iconTitleGap: 10,
  /** Title — 534:7194. */
  titleSize: 18,
  titleLineHeight: 23,
  /** Gap title → divider. */
  titleDividerGap: 10,
  /** Vertical divider — Line 137 (559:2430). */
  dividerWidth: 1,
  dividerHeight: 20.314,
  /** Gap divider → +Coins pill. */
  dividerPillGap: 12,
  /** +Coins pill — 557:842. */
  coinsPillWidth: 71.377,
  coinsPillHeight: 25,
  coinsPillRadius: 100,
  coinsPillGap: 4,
  coinIconWidth: 11.662,
  coinIconHeight: 12.215,
  coinsLabelSize: 12,
  coinsLabelLineHeight: 14,
  /** Nudge fox art flush with banner bottom edge. */
  foxTailBottomBleed: 2,
  /** Fox tail mask group — 559:2378 (555:7873). */
  foxTailLeft: 330.166,
  foxTailTop: 0,
  foxTailWidth: 54.833,
  foxTailHeight: 70,
  foxTailRadius: 13,
} as const;

export const SCAN_RECEIPT_BANNER_IMAGES = {
  coinSmall: require('../../../assets/images/reword and offeres image/ChatGPT-Image-Jun-6,-2026,-08_07_01-PM 2-1.png'),
  /** Figma export — node 559:2378 (masked fox tail). */
  foxTailMasked: require('../../../assets/images/rewards/scan-receipt/fox-tail-masked.png'),
} as const;

export const SCAN_RECEIPT_BANNER_ICONS = {
  scanReceipt: IconScanReceipt,
} as const;

export const SCAN_RECEIPT_BANNER_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 20,
  elevation: 8,
} as const;

/** Optional spacing tweaks — used by Coffee Streak embedded banner (340×55). */
export type ScanReceiptBannerSpacingOverrides = {
  /** Gap between title and vertical divider. */
  titleDividerGap?: number;
  /** Gap between divider and +Coins pill. */
  dividerPillGap?: number;
  /** Horizontal padding inside +Coins pill. */
  coinsPillPaddingHorizontal?: number;
  /** Nudge +Coins pill left (away from fox tail). */
  coinsPillMarginRight?: number;
  /** When set, gaps use this instead of height scale (keeps spacing on short banners). */
  gapScale?: number;
};

/** Coffee Streak hero card — tighter banner with clearer separators. */
export const SCAN_RECEIPT_BANNER_COFFEE_STREAK_SPACING: ScanReceiptBannerSpacingOverrides = {
  titleDividerGap: 16,
  dividerPillGap: 14,
  coinsPillPaddingHorizontal: 12,
  coinsPillMarginRight: 10,
  gapScale: 1,
};

