/**
 * Password Changed Successfully — Figma node 504:1613.
 */

import IconBackArrow from '../../assets/icons/auth/sign_up/icon_back_arrow.svg';
import IconBackBg from '../../assets/icons/auth/sign_up/icon_back_bg.svg';
import BgTopGradient from '../../assets/images/auth/sign_in/background_gradients_withi_is_usie_some_of_the_sceene_for_top_to_middle.svg';
import MascotSuccess from '../../assets/images/auth/sign_in/password_cahnge_succefull_scree_character.svg';

export const PASSWORD_RESET_SUCCESS_ASSETS = {
  bgTopGradient: BgTopGradient,
  cardBackground: require('../../assets/images/background_image_this_was_commen_on_all_screen.png'),
  mascotSuccess: MascotSuccess,
  iconBackBg: IconBackBg,
  iconBackArrow: IconBackArrow,
} as const;

/** Figma 504:1613 — 428×926 frame. */
export const PASSWORD_RESET_SUCCESS_LAYOUT = {
  topGradientHeight: 470,
  cardBackgroundTop: 286,
  cardBackgroundHeight: 640,
  mascot: {
    left: 41,
    top: 156.8,
    width: 346,
    height: 295.628,
  },
  divider: {
    top: 452.42,
    width: 346,
  },
  title: {
    top: 496.17,
    width: 346,
    fontSize: 24,
    lineHeight: 30,
  },
  subtitle: {
    top: 570,
    width: 380,
    fontSize: 16,
    lineHeight: 24,
  },
  primaryButton: {
    top: 632.08,
    width: 234,
    height: 55,
    glowWidth: 199.465,
    glowHeight: 14.5,
  },
} as const;
