import IconDayComplete from '@/assets/icons/coffee-streak/icon-day-complete.svg';
import IconDayCoffee from '@/assets/icons/coffee-streak/icon-day-coffee.svg';
import IconDayTodayRing from '@/assets/icons/coffee-streak/icon-day-today-ring.svg';
import IconDayUpcoming from '@/assets/icons/coffee-streak/icon-day-upcoming.svg';
import IconFlame from '@/assets/icons/coffee-streak/icon-flame.svg';
import IconGiftReward from '@/assets/icons/coffee-streak/icon-gift-reward.svg';
import IconHeroStar from '@/assets/icons/coffee-streak/icon-hero-star.svg';
import IconStorePin from '@/assets/icons/coffee-streak/icon-store-pin.svg';
import IconTrophy from '@/assets/icons/coffee-streak/icon-trophy.svg';
import IconHistorySuccessCircle from '@/assets/icons/coffee-streak/history/icon-success-circle.svg';
import IconHistorySuccessCoffee from '@/assets/icons/coffee-streak/history/icon-success-coffee.svg';
import IconHistoryInvalidCircle from '@/assets/icons/coffee-streak/history/icon-invalid-circle.svg';
import IconHistoryInvalidX from '@/assets/icons/coffee-streak/history/icon-invalid-x.svg';

/** Figma 947:3063 — Coffee Streak (428×926). */
export const COFFEE_STREAK_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 21,
  titleLineHeight: 35,
  titleColor: '#101010',
  subtitleSize: 16,
  subtitleLineHeight: 22,
  subtitleColor: '#000000',
  titleGapAfterBackButton: 8,
  subtitleMarginBottom: 20,
  heroCardHeight: 200,
  heroCardRadius: 15,
  heroCardBorderColor: '#ffecdf',
  heroStarLeft: 195.29,
  heroStarWidth: 189.71,
  heroStarHeight: 112.08,
  heroStarTopRightRadius: 20,
  heroCoffeeLeft: 240.87,
  heroCoffeeWidth: 123.54,
  heroCoffeeHeight: 111.38,
  heroCoffeeTop: 0,
  heroContentPadLeft: 22,
  heroStoreTop: 29.55,
  heroHeadlineTop: 61.47,
  heroBodyTop: 94.0,
  /** Tighter hero layout when reward is ready (no scan banner). */
  heroRewardStoreTop: 22,
  heroRewardHeadlineTop: 48,
  heroRewardBodyTop: 74,
  heroRewardBodyLineHeight: 20,
  heroScanLeft: 21.78,
  heroScanTop: 125.17,
  storeIconWidth: 15,
  storeIconHeight: 13,
  storeRowGap: 6,
  storeLabelSize: 14,
  storeLabelLineHeight: 20,
  headlineSize: 22,
  headlineLineHeight: 28,
  bodySize: 16,
  bodyLineHeight: 17,
  scanButtonWidth: 340,
  scanButtonHeight: 55,
  scanButtonRadius: 13,
  tabBarHeight: 60,
  tabBarRadius: 10,
  tabActiveWidth: 124.667,
  tabActiveHeight: 50,
  statsCardHeight: 113.31,
  statsCardRadius: 10,
  /** Horizontal inset for the white stat pills — same total width as the old 3-column row. */
  statsRowPadX: 17,
  statColumnWidth: 117,
  statColumnHeight: 74.02,
  statValueSize: 26,
  statLabelSize: 12,
  statLabelLineHeight: 20,
  journeyCardHeight: 140,
  journeyCardRadius: 10,
  journeyTitleSize: 14,
  journeyTitleLineHeight: 20,
  journeySubtitleSize: 12,
  journeySubtitleLineHeight: 16,
  dayCircleSize: 40,
  todayCircleSize: 50,
  dayNumberSize: 18,
  legendDotSize: 6,
  legendLabelSize: 12,
  legendLabelLineHeight: 16,
  historyCardRadius: 10,
  historyCardMinHeight: 368.452,
  historyItemWidth: 355,
  historyItemHeight: 67.742,
  historyItemRadius: 10,
  historyItemBorderColor: '#e6e6e6',
  historyItemGap: 9,
  historyIconSize: 37.73,
  historyCoffeeIconWidth: 13,
  historyCoffeeIconHeight: 19,
  historyDateSize: 14,
  historyDateLineHeight: 20,
  historySubtitleSize: 12,
  historySubtitleLineHeight: 16,
  historyAmountSize: 14,
  historyAmountLineHeight: 20,
  historyHeaderTitleSize: 14,
  historyHeaderTitleLineHeight: 20,
  historyViewAllSize: 12,
  historyViewAllLineHeight: 16,
  /** Guide tab card — same card chrome as journey. */
  guideCardRadius: 10,
  guideCardHeight: 240,
  guideStepNumberSize: 14,
  guideStepNumberLineHeight: 20,
  guideStepTitleSize: 14,
  guideStepTitleLineHeight: 20,
  guideStepBodySize: 12,
  guideStepBodyLineHeight: 16,
  guideStepGap: 12,
  guideStepIconSize: 28,
  /** Non-partner empty state — same chrome. */
  emptyCardRadius: 14,
  emptyCardHeight: 200,
  emptyIconSize: 56,
  emptyTitleSize: 18,
  emptyTitleLineHeight: 24,
  emptyBodySize: 13,
  emptyBodyLineHeight: 18,
  /** Reward-ready card — peach gradient + orange CTA. */
  rewardCardRadius: 14,
  rewardCardMinHeight: 180,
  rewardIconSize: 44,
  rewardTitleSize: 18,
  rewardTitleLineHeight: 24,
  rewardBodySize: 13,
  rewardBodyLineHeight: 18,
  rewardCodeSize: 16,
  rewardCodeLineHeight: 22,
  rewardCtaHeight: 44,
} as const;

export const COFFEE_STREAK_IMAGES = {
  heroCoffee: require('@/assets/images/coffee-streak/hero-coffee-cup.png'),
} as const;

export const COFFEE_STREAK_ICONS = {
  heroStar: IconHeroStar,
  storePin: IconStorePin,
  flame: IconFlame,
  trophy: IconTrophy,
  dayComplete: IconDayComplete,
  dayCoffee: IconDayCoffee,
  dayTodayRing: IconDayTodayRing,
  dayUpcoming: IconDayUpcoming,
  giftReward: IconGiftReward,
  historySuccessCircle: IconHistorySuccessCircle,
  historySuccessCoffee: IconHistorySuccessCoffee,
  historyInvalidCircle: IconHistoryInvalidCircle,
  historyInvalidX: IconHistoryInvalidX,
} as const;

export type CoffeeStreakTab = 'overview' | 'history' | 'guide';

export type CoffeeStreakDayStatus =
  | 'complete'
  | 'today'
  | 'upcoming'
  | 'reward'
  | 'rewardReady';

export type CoffeeStreakDay = {
  day: number;
  status: CoffeeStreakDayStatus;
};

export type CoffeeStreakHistoryItemType = 'counted' | 'invalid' | 'claimed';

export type CoffeeStreakHistoryItem = {
  id: string;
  date: string;
  type: CoffeeStreakHistoryItemType;
  dayLabel?: string;
  amount: string;
};

export type CoffeeStreakGuideStep = {
  number: number;
  title: string;
  body: string;
};

export const COFFEE_STREAK_COPY = {
  greeting: (name: string) => `Good Morning, ${name}!`,
  subtitleLine1: 'Brew gud habits and unlock ',
  subtitleLine2: 'amazing rewards,',
  journeyTitle: 'Your Streak Journey',
  scansLeft: (count: number) => `${count} scans left to rewards`,
  headline: 'Day 6 in ready',
  body: 'Buy coffee or tea, then scan today\'s receipt.',
  doneTodaySubtitle: 'Come back tomorrow to continue your streak.',
  expiredSubtitle:
    'Your free coffee reward expired. Scan a new receipt today to start a fresh streak.',
  statCurrent: 'Current Streak',
  statBest: 'Best Streak',
  legendComplete: 'Complete',
  legendToday: 'Today',
  legendUpcoming: 'Upcoming',
  legendReward: 'Reward',
  historyTitle: 'Recent Activity',
  historyViewAll: 'View all',
  historyDayCounted: (day: number) => `Day ${day} counted`,
  historyFreeCoffeeClaimed: 'Free coffee claimed',
  historyReceiptInvalid: 'Receipt not valid',
  historyEmptyTitle: 'No activity yet',
  historyEmptyBody:
    'Your scanned receipts will show up here once you start your streak. Scan your first receipt to see it appear.',
  historyEmptyCta: 'Scan a receipt',
  tabs: {
    overview: 'Overview',
    history: 'History',
    guide: 'Guide',
  },
  guideTitle: 'How it works',
  guideSubtitle: 'A 7-day coffee ritual with a free cup on day 7.',
  emptyTitle: 'Not a streak partner yet',
  emptyBody:
    'This store isn\'t running a streak program right now. Browse other partners in the deals hub to start your streak.',
  emptyCta: 'Browse streak partners',
  rewardTitle: 'Your free coffee is ready',
  rewardBody:
    'Show this code at the counter on your next visit to claim your reward.',
  rewardCodeLabel: 'Reward code',
  rewardCta: 'Copy code',
  rewardCtaQrless: 'Got it',
  doneTodayTitle: "Today's streak is done",
  doneTodayBody:
    "You've already scanned for this store today. Come back tomorrow to keep your streak going.",
  doneTodayCta: 'Got it',
  rewardScanTitle: 'Free coffee is ready',
  rewardScanBody:
    'Receipt scanning is paused while your reward is active. Show your barcode at the counter — the store scans it in Cart Sync and you get your free coffee. After they redeem it, your streak resets to Day 1 and you can scan a new receipt.',
  rewardScanCta: 'Got it',
} as const;

export const COFFEE_STREAK_GUIDE_STEPS: readonly CoffeeStreakGuideStep[] = [
  {
    number: 1,
    title: 'Buy any coffee or tea',
    body: 'Order from this store on the day you want to count.',
  },
  {
    number: 2,
    title: 'Scan your receipt',
    body: 'Use the scan button to capture your purchase in seconds.',
  },
  {
    number: 3,
    title: 'Build the streak',
    body: 'Scan 6 different days to unlock your free cup reward.',
  },
  {
    number: 4,
    title: 'Claim on day 7',
    body: 'Show your reward barcode at checkout for a free drink.',
  },
];
