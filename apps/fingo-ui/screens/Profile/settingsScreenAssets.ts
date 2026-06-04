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

export const SETTINGS_IMAGES = {
  profileAvatar: require('../../assets/images/settings/profile-avatar.png'),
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
  cardBorderColor: '#ffecdf',
  cardBg: '#ffffff',
  profileCardHeight: 91.549,
  profileCardRadius: 13,
  avatarSize: 60,
  avatarInnerWidth: 47.255,
  avatarInnerHeight: 54.426,
  avatarRadius: 10,
  avatarBg: '#ffe6d5',
  nameSize: 18,
  nameColor: '#070606',
  emailSize: 16,
  emailColor: '#070606',
  verifiedSize: 16,
  quickActionWidth: 120,
  quickActionHeight: 80,
  quickActionRadius: 13,
  quickActionLabelSize: 14,
  quickActionLabelColor: '#191818',
  quickActionGap: 12.5,
  /** Figma 559:2630 — quick action glyph (favorites / wallet / invite). */
  quickActionIconWidth: 36.56,
  quickActionIconHeight: 28.45,
  quickActionIconTopPad: 14,
  sectionLabelSize: 14,
  sectionLabelColor: '#000000',
  listRowHeight: 77.159,
  listRowRadius: 15,
  listRowGap: 10.73,
  listRowPadH: 13.9,
  /** Figma 559:2540 — peach icon tile behind menu glyph. */
  listIconBoxSize: 45,
  listIconBoxRadius: 10,
  listIconBoxBg: '#fff3ee',
  /** Figma 559:2545 — document / menu glyph size. */
  listIconGlyphWidth: 21.18,
  listIconGlyphHeight: 22.18,
  listTitleSize: 14,
  listSubtitleSize: 12,
  listSubtitleColor: '#3f3f3f',
  listTextGap: 9.34,
  chevronRowWidth: 9,
  chevronRowHeight: 15,
  chevronRowMarginRight: 4,
  dividerColor: '#eeeeee',
} as const;

/** Figma settings cards — soft elevation (not Home carousel shadow). */
export const SETTINGS_CARD_SHADOW = {
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 2 } as const,
  shadowOpacity: 0.05,
  shadowRadius: 8,
  elevation: 2,
} as const;

export const SETTINGS_USER = {
  name: 'John Williams',
  email: 'johnwilliam@vidzai.com',
} as const;

export type SettingsMenuItem = {
  id: string;
  title: string;
  subtitle: string;
  route?: 'Terms' | 'Privacy' | 'Rating';
};

export const SETTINGS_GENERAL_ITEMS: readonly SettingsMenuItem[] = [
  { id: 'terms', title: 'Terms and Conditions', subtitle: 'Tap for details', route: 'Terms' },
  { id: 'privacy', title: 'Privacy Policy', subtitle: 'Tap for details', route: 'Privacy' },
  { id: 'rate', title: 'Rate Us', subtitle: 'Tap for details', route: 'Rating' },
] as const;

export const SETTINGS_SESSION_ITEMS: readonly SettingsMenuItem[] = [
  { id: 'delete', title: 'Delete Account', subtitle: 'Tap for details' },
  { id: 'logout', title: 'Log Out', subtitle: 'Tap for details' },
] as const;

export const SETTINGS_QUICK_ACTIONS = [
  { id: 'favorites', label: 'My Favorites' },
  { id: 'wallet', label: 'My Wallet' },
  { id: 'invite', label: 'Invite & Earn' },
] as const;
