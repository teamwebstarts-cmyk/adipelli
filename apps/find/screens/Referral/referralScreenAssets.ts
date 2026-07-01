import IconCopy from '@/assets/icons/Referral/Group.svg';
import IconShareArrow from '@/assets/icons/Referral/Group-1.svg';
import IconShareSparkle from '@/assets/icons/Referral/Group-2.svg';
import IconStepFriend from '@/assets/icons/Referral/Group 1171277888.svg';
import IconStepScan from '@/assets/icons/Referral/Group 1171277889.svg';
import IconStepReward from '@/assets/icons/Referral/Group 1171277890.svg';
import IconReferralCode from '@/assets/icons/Referral/Group 1171277834-1.svg';
import IconRecentReferrals from '@/assets/icons/Referral/Group 1171277834-2.svg';
import IconQuestions from '@/assets/icons/Referral/Group 1171277834.svg';
import IconEmptyReferral from '@/assets/icons/Referral/Group 1171277570.svg';
import IconAccordionMinus from '@/assets/icons/Referral/Group 1171277907.svg';
import IconAccordionPlus from '@/assets/icons/Referral/Group 1171277907-1.svg';
import { FYNGO_COIN_IMAGE } from '@/assets/fyngoCoinImage';

/** Figma 559:10519 — Refer & Earn (428×926+ scroll). */
export const REFERRAL_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.85,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  subtitleSize: 16,
  subtitleColor: '#191818',
  subtitleLineHeight: 24,
  titleGapAfterBackButton: 23.74,
  cardBorderColor: 'rgba(255, 206, 183, 0.6)',
  cardRadius: 10,
  cardHeaderHeight: 75.419,
  cardIconTileSize: 45,
  sectionTitleSize: 16,
  sectionSubtitleSize: 14,
  sectionSubtitleColor: '#626262',
  dividerColor: 'rgba(255, 206, 183, 0.6)',
  bannerHeight: 147.452,
  bannerRadius: 15,
  bannerBorderColor: '#ffd8c5',
  stepIconSize: 48.674,
  stepConnectorHeight: 2,
  stepConnectorColor: '#fff3ee',
  codeBoxHeight: 119.347,
  codeBoxBg: '#fff8f5',
  codeBoxBorderColor: '#ffbb9a',
  codeTextSize: 25,
  codeTextColor: '#b43e06',
  codeTextTracking: 2.5,
  shareButtonHeight: 55,
  shareButtonRadius: 10,
  faqRowMinHeight: 48,
  coinBadgeHeight: 35,
  coinBadgeMinWidth: 74.646,
  coinBadgeRadius: 20,
  coinIconWidth: 23.542,
  coinIconHeight: 24.659,
  coinAmountSize: 13,
  emptyIconSize: 51.554,
} as const;

export const REFERRAL_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 4,
} as const;

export const REFERRAL_IMAGES = {
  bannerGift: require('@/assets/images/Referral and urn/image 46.png'),
  coin: FYNGO_COIN_IMAGE,
} as const;

export const REFERRAL_ICONS = {
  copy: IconCopy,
  shareArrow: IconShareArrow,
  shareSparkle: IconShareSparkle,
  stepFriend: IconStepFriend,
  stepScan: IconStepScan,
  stepReward: IconStepReward,
  referralCode: IconReferralCode,
  recentReferrals: IconRecentReferrals,
  questions: IconQuestions,
  emptyReferral: IconEmptyReferral,
  accordionMinus: IconAccordionMinus,
  accordionPlus: IconAccordionPlus,
} as const;

export const REFERRAL_COPY = {
  title: 'Refer & Earn',
  subtitle: 'Invite friends, earn rewards together',
  coinAmountFallback: '0',
  bannerLabel: 'REFERRAL REWARDS',
  bannerTitle: 'Grow Your Circle, ',
  bannerTitleAccent: 'Get Rewarded',
  bannerDescription:
    'You and your friend each get 50 coins when they complete their first scan.',
  howItWorksTitle: 'How it Works',
  howItWorksSubtitle: 'Simple steps to earn together',
  referralCodeTitle: 'Your Referral Code',
  referralCodeSubtitle: 'Share your code with friends',
  referralCodeHint: 'Ask your friend to enter this code when they create an account.',
  shareButton: 'Share your invite',
  copyToast: 'Code copied — paste it in WhatsApp or any chat',
  recentTitle: 'Recent Referrals',
  recentSubtitle: 'Latest activity from your invites',
  recentEmptyTitle: 'No Referrals yet',
  recentEmptyDescription:
    'Share your code from below. When a friend signs up and completes their first scan, you each get 50 coins.',
  questionsTitle: 'Questions',
  questionsSubtitle: 'Tap a row to read the answer',
} as const;

export const REFERRAL_STEPS = [
  {
    id: 'friend',
    title: 'Friend Signs Up',
    subtitle: 'With Your Code',
    icon: 'stepFriend' as const,
  },
  {
    id: 'scan',
    title: 'They Scan a',
    subtitle: 'Qualifying Receipt',
    icon: 'stepScan' as const,
  },
  {
    id: 'reward',
    title: 'You Both',
    subtitlePrefix: 'Receive',
    subtitlePoints: '50',
    icon: 'stepReward' as const,
  },
] as const;

export type ReferralFaqItem = {
  id: string;
  question: string;
  answer?: string;
  defaultExpanded?: boolean;
};

export const REFERRAL_FAQ_ITEMS: readonly ReferralFaqItem[] = [
  {
    id: 'how-work',
    question: 'How does the referral program work?',
    answer:
      'Share your unique referral code with friends. When they sign up and complete their first scan, you both receive 50 coins added to your rewards balance.',
  },
  {
    id: 'how-many',
    question: 'How many friends can I invite?',
    answer:
      'Invite as many friends as you like. Each successful referral pays the current reward to both of you when your friend finishes the steps.',
    defaultExpanded: true,
  },
  {
    id: 'when-reward',
    question: 'When will I receive my reward?',
    answer:
      'Your reward is credited automatically once your friend completes their first qualifying receipt scan.',
  },
  {
    id: 'where-credited',
    question: 'Where will my rewards be credited?',
    answer:
      'Referral coins are added to your total coin balance (shown in the header badge) and count toward your rewards total. USD wallet withdrawal is separate.',
  },
] as const;

