import IconTerms from '../../assets/icons/settingicons/Group 1171277803-4.svg';
import IconPrivacy from '../../assets/icons/settingicons/Group 1171277803-3.svg';
import IconRateUs from '../../assets/icons/settingicons/Group 1171277803-1.svg';
import IconDeleteAccount from '../../assets/icons/settingicons/Group 1171277803-2.svg';
import IconLogOut from '../../assets/icons/settingicons/Group 1171277803.svg';
import IconFavorites from '../../assets/icons/settingicons/Group 1171277870.svg';
import IconWallet from '../../assets/icons/settingicons/Group 1171277858.svg';
import IconInviteEarn from '../../assets/icons/settingicons/Group 1171277935.svg';
import ChevronProfile from '../../assets/icons/settingicons/Path 3391.svg';
import ChevronRow from '../../assets/icons/settingicons/Group.svg';
import IconVerified from '../../assets/icons/settingicons/Vector-1.svg';
import IconCoffeeStreakFlame from '../../assets/icons/coffee-streak/icon-flame-tile.svg';

export const SETTINGS_IMAGES = {
  profileAvatar: require('../../assets/images/settings/ChatGPT Image May 20, 2026, 04_29_07 PM 1.png'),
} as const;

export const SETTINGS_ICONS = {
  terms: IconTerms,
  privacy: IconPrivacy,
  rateUs: IconRateUs,
  deleteAccount: IconDeleteAccount,
  logOut: IconLogOut,
  favorites: IconFavorites,
  wallet: IconWallet,
  inviteEarn: IconInviteEarn,
  chevronProfile: ChevronProfile,
  chevronRow: ChevronRow,
  verified: IconVerified,
  coffeeStreakFlame: IconCoffeeStreakFlame,
} as const;

/** Figma 559:2504 — Settings (my profile). */
export const SETTINGS_LAYOUT = {
  frameWidth: 428,
  contentPadX: 20.71,
  contentWidth: 385,
  headerGradientHeight: 395.523,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  subtitleSize: 16,
  subtitleColor: '#191818',
  subtitleLineHeight: 24,
  backButtonSize: 35,
  backButtonRadius: 10,
  backBorderColor: '#ffe6d5',
  /** Figma — gap from back button bottom to “Settings” title. */
  titleGapAfterBackButton: 23.74,
  cardBorderColor: '#ffecdf',
  cardBg: '#ffffff',
  /** Peach tile behind profile avatar + general menu icon glyphs. */
  iconTileBg: '#fff3ee',
  iconTileRadius: 10,
  /** Light orange tile behind the Coffee Streak menu row icon. */
  coffeeStreakTileBg: '#FFECDF',
  coffeeStreakTileRadius: 10,
  profileCardHeight: 91.549,
  profileCardRadius: 13,
  avatarSize: 60,
  avatarInnerWidth: 47.255,
  avatarInnerHeight: 54.426,
  avatarRadius: 10,
  avatarBg: '#fff3ee',
  nameSize: 18,
  nameColor: '#070606',
  emailSize: 16,
  emailColor: '#070606',
  verifiedWidth: 15,
  verifiedHeight: 16,
  profileChevronWidth: 8,
  profileChevronHeight: 12.86,
  quickActionWidth: 120,
  quickActionHeight: 88,
  quickActionRadius: 13,
  quickActionLabelSize: 14,
  quickActionLabelColor: '#191818',
  quickActionGap: 12.5,
  /** Figma 559:2630 — fixed icon band height (same slot on every quick card). */
  quickActionIconSlotHeight: 52,
  quickActionLabelBottomPad: 10,
  sectionLabelSize: 14,
  sectionLabelColor: '#000000',
  listRowHeight: 77.159,
  listRowRadius: 15,
  listRowGap: 10.73,
  listRowPadH: 13.9,
  /** Figma 559:2540 — fixed slot; glyph size tuned per row in SETTINGS_MENU_ICON_SIZES. */
  menuIconSlotSize: 45,
  listIconTileSize: 45,
  listTitleSize: 14,
  listSubtitleSize: 12,
  listSubtitleColor: '#3f3f3f',
  listTextGap: 9.34,
  chevronRowWidth: 9,
  chevronRowHeight: 15,
  chevronRowMarginRight: 4,
  dividerColor: '#eeeeee',
  dividerHeight: 1,
} as const;

/** Figma 559:2504 — settings cards use the exact same shadow as product and store cards on the home screen. */
export const SETTINGS_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 4,
} as const;

/** Figma 559:2630 / 559:2642 / 559:2654 — per-card glyph size inside the shared slot. */
export const SETTINGS_QUICK_ICON_SIZES = {
  favorites: { width: 40.56, height: 46.56 },
  wallet: { width: 26.56, height: 26.56 },
  invite: { width: 26.56, height: 26.56 },
} as const;

/** Figma 559:2538 / 559:2560 / 559:2608 / 559:2585 / 559:2666 — 45×45 menu tiles. */
export const SETTINGS_MENU_ICON_SIZES = {
  terms: { width: 65, height: 65 },
  privacy: { width: 51, height: 51 },
  helpCenter: { width: 65, height: 65 },
  contactSupport: { width: 65, height: 65 },
  rate: { width: 51, height: 51 },
  delete: { width: 51, height: 51 },
  logout: { width: 51, height: 51 },
  coffeeStreak: { width: 38, height: 58 },
  interestSelection: { width: 36, height: 36 },
} as const;

export const SETTINGS_USER = {
  name: 'Nirbhay Hiwse',
  email: 'nirbhayhiwse@gmail.com',
} as const;

export type SettingsMenuItem = {
  id: string;
  title: string;
  subtitle: string;
  /** Find root stack route name */
  stackRoute?: string;
  action?: 'delete' | 'logout' | 'rate';
};

export const SETTINGS_GENERAL_ITEMS: readonly SettingsMenuItem[] = [
  { id: 'coffeeStreak', title: 'Coffee Streak', subtitle: 'Track your streak programs', stackRoute: 'coffee-streak-enrollments' },
  { id: 'interestSelection', title: 'Interest Selection', subtitle: 'Tap to view interest selection', stackRoute: 'InterestSelection' },
  { id: 'terms', title: 'Terms and Conditions', subtitle: 'Tap for details', stackRoute: 'TermsAndConditions' },
  { id: 'privacy', title: 'Privacy Policy', subtitle: 'Tap for details', stackRoute: 'PrivacyPolicy' },
  { id: 'helpCenter', title: 'Help Center', subtitle: 'Tap for details', stackRoute: 'HelpCenter' },
  { id: 'contactSupport', title: 'Contact Support', subtitle: 'Tap for details', stackRoute: 'ContactSupport' },
  { id: 'rate', title: 'Rate Us', subtitle: 'Tap for details', action: 'rate' },
] as const;

export const SETTINGS_SESSION_ITEMS: readonly SettingsMenuItem[] = [
  { id: 'delete', title: 'Delete Account', subtitle: 'Tap for details', action: 'delete' },
  { id: 'logout', title: 'Log Out', subtitle: 'Tap for details', action: 'logout' },
] as const;

export const SETTINGS_QUICK_ACTIONS = [
  { id: 'favorites', label: 'My Favorites' },
  { id: 'wallet', label: 'My Wallet' },
  { id: 'invite', label: 'Invite & Earn' },
] as const;
