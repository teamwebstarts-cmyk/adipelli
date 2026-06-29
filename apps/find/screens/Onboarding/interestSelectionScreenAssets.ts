/** Figma — Pick Your Interests (white card + chip layout). */
export const INTEREST_SELECTION_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  headerTopGap: 8,
  /** Space between subtitle and first section — keep identical in skeleton + loaded. */
  scrollTopGap: 20,
  /** Fixed header row so “N Selected” appearing does not shift title. */
  headerRowMinHeight: 35,
  selectedCountMinWidth: 96,
  titleSize: 28,
  titleLineHeight: 34,
  titleColor: '#101010',
  subtitleSize: 14,
  subtitleLineHeight: 21,
  subtitleColor: 'rgba(2, 2, 2, 0.65)',
  selectedCountSize: 14,
  selectedCountColor: '#4B5563',
  sectionTitleSize: 16,
  sectionTitleColor: '#101010',
  /** Figma chip frame — 130×40, corner radius 10 (not full pill). */
  chipHeight: 40,
  chipRadius: 10,
  chipBorder: '#EBEBEB',
  chipBg: '#FFFFFF',
  chipSelectedBorder: '#FE5200',
  chipSelectedGradient: ['#FFF4EC', '#FFFFFF'] as const,
  chipText: '#3F3F3F',
  /** Figma icon — 15.19×18.94 @ #FE5200. */
  chipIconWidth: 15.19,
  chipIconHeight: 18.94,
  chipTextSize: 12,
  chipTextLineHeight: 16,
  chipIconGap: 6,
  chipPadH: 10,
  chipGap: 8,
  sectionGap: 24,
  continueHeight: 55,
  continueRadius: 13,
  continueLabel: 'CONTINUE',
  primary: '#FE5200',
  screenBg: '#FFFBF8',
  footerPadBottom: 16,
} as const;

/** Skeleton — section titles are real text; chips mirror loaded layout. */
export const INTEREST_SKELETON_SECTIONS = [
  {
    title: 'Store Interests',
    chipWidths: [108, 96, 112, 118, 104],
  },
  {
    title: 'Product Interests',
    chipWidths: [
      88, 118, 104, 92, 130, 96, 112, 100, 124, 88, 108, 116,
      102, 94, 128, 110, 86, 120, 98, 106, 114, 90, 122, 100,
    ],
  },
] as const;
