import IconDayComplete from '../../../assets/icons/coffee-streak/icon-day-complete.svg';
import IconDayTodayRing from '../../../assets/icons/coffee-streak/icon-day-today-ring.svg';
import IconDayUpcoming from '../../../assets/icons/coffee-streak/icon-day-upcoming.svg';
import IconFlame from '../../../assets/icons/coffee-streak/icon-flame.svg';
import IconGiftReward from '../../../assets/icons/coffee-streak/icon-gift-reward.svg';
import IconStorePin from '../../../assets/icons/coffee-streak/icon-store-pin.svg';
import IconTrophy from '../../../assets/icons/coffee-streak/icon-trophy.svg';

import { SHOP_DETAIL_IMAGES } from '../shopDetailScreenAssets';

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
  heroCardHeight: 200,
  heroCardRadius: 15,
  heroCardBorderColor: '#ffecdf',
  heroCoffeeWidth: 61.766,
  heroCoffeeHeight: 55.691,
  heroCoffeeRight: 42,
  heroCoffeeTop: 15,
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
} as const;

export const COFFEE_STREAK_IMAGES = {
  heroSplash: require('../../../assets/images/coffee-streak/hero-splash-mask.png'),
  heroCoffee: require('../../../assets/images/coffee-streak/hero-coffee-cup.png'),
  rewardsCoffee: SHOP_DETAIL_IMAGES.rewardsCoffee,
} as const;

export const COFFEE_STREAK_ICONS = {
  storePin: IconStorePin,
  flame: IconFlame,
  trophy: IconTrophy,
  dayComplete: IconDayComplete,
  dayTodayRing: IconDayTodayRing,
  dayUpcoming: IconDayUpcoming,
  giftReward: IconGiftReward,
} as const;

export type CoffeeStreakTab = 'overview' | 'history' | 'guide';

export type CoffeeStreakDayStatus = 'complete' | 'today' | 'upcoming' | 'reward';

export type CoffeeStreakDay = {
  day: number;
  status: CoffeeStreakDayStatus;
};

export const COFFEE_STREAK_COPY = {
  greeting: (name: string) => `Good Morning, ${name}!`,
  subtitleLine1: 'Brew gud habits and unlock ',
  subtitleLine2: 'amazing rewards,',
  journeyTitle: 'Your Streak Journey',
  scansLeft: (count: number) => `${count} scans left to rewards`,
  headline: 'Day 6 in ready',
  body: "Buy coffee or tea, then scan today's receipt.",
  statCurrent: 'Current Streak',
  statBest: 'Best Streak',
  statGuide: 'Guide Rewards',
  legendComplete: 'Complete',
  legendToday: 'Today',
  legendUpcoming: 'Upcoming',
  tabs: {
    overview: 'Overview',
    history: 'History',
    guide: 'Guide',
  },
} as const;

export const COFFEE_STREAK_MOCK = {
  userName: 'Alex',
  coinBalance: '2000',
  storeName: 'Zenvista Store',
  currentStreak: 3,
  bestStreak: 5,
  guideRewards: 2,
  scansLeft: 3,
  days: [
    { day: 1, status: 'complete' },
    { day: 2, status: 'complete' },
    { day: 3, status: 'complete' },
    { day: 4, status: 'today' },
    { day: 5, status: 'upcoming' },
    { day: 6, status: 'upcoming' },
    { day: 7, status: 'reward' },
  ] satisfies CoffeeStreakDay[],
} as const;
