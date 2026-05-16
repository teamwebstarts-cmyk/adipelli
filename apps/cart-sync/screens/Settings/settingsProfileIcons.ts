import type { FC } from 'react';
import type { SvgProps } from 'react-native-svg';

import ManageStoreIcon from '../../assets/images/profile icons/manage store icons of profie.svg';
import CoffeeStreakIcon from '../../assets/images/profile icons/coffie streat progream.svg';
import SpecialDealsIcon from '../../assets/images/profile icons/special deals.svg';
import NotificationsIcon from '../../assets/images/profile icons/notificaiton s and push notificatio icons.svg';
import HelpCenterIcon from '../../assets/images/profile icons/hlep centere icons.svg';
import ContactSupportIcon from '../../assets/images/profile icons/contact support.svg';
import RateAppIcon from '../../assets/images/profile icons/rate app.svg';
import PrivacyPolicyIcon from '../../assets/images/profile icons/privacy policy.svg';
import TermsOfServiceIcon from '../../assets/images/profile icons/terms and sevies icon.svg';
import DeleteAccountIcon from '../../assets/images/profile icons/delete account.svg';
import LogoutIcon from '../../assets/images/profile icons/logout icons.svg';

export type SettingsProfileIconKey =
  | 'manageStore'
  | 'coffeeStreak'
  | 'specialDeals'
  | 'notifications'
  | 'helpCenter'
  | 'contactSupport'
  | 'rateApp'
  | 'privacyPolicy'
  | 'termsOfService'
  | 'deleteAccount'
  | 'logout';

export const SETTINGS_PROFILE_ICONS: Record<SettingsProfileIconKey, FC<SvgProps>> = {
  manageStore: ManageStoreIcon,
  coffeeStreak: CoffeeStreakIcon,
  specialDeals: SpecialDealsIcon,
  notifications: NotificationsIcon,
  helpCenter: HelpCenterIcon,
  contactSupport: ContactSupportIcon,
  rateApp: RateAppIcon,
  privacyPolicy: PrivacyPolicyIcon,
  termsOfService: TermsOfServiceIcon,
  deleteAccount: DeleteAccountIcon,
  logout: LogoutIcon,
};

/** Figma exports with baked-in 40×40 tile — render at row tile size, not glyph size. */
export const SETTINGS_PROFILE_ICON_USES_TILE_ARTBOARD: Partial<
  Record<SettingsProfileIconKey, true>
> = {
  coffeeStreak: true,
  specialDeals: true,
  helpCenter: true,
};
