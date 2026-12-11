/**
 * Auth screen assets — exported from Figma MCP (file erW6xrIs2v1AUQvlV9KI6J).
 */

import HeaderDecoEllipseGlow from '../../assets/images/auth/header_deco_ellipse_glow.svg';
import HeaderDecoMaskGroup from '../../assets/images/auth/header_deco_mask_group.svg';
import MascotSVG from '../../assets/images/auth/sign_in/sing_up_sceee_cahrate.svg';

export const AUTH_ASSETS = {
  headerBg: require('../../assets/images/auth/header_bg.png'),
  mascotFox: require('../../assets/images/auth/mascot_fox.png'),
  mascotSVG: MascotSVG,
  coinOverlay: require('../../assets/images/auth/coin_overlay.png'),
  mascotQuestion: require('../../assets/images/auth/mascot_question.png'),
  ellipseDecorBr: require('../../assets/images/auth/ellipse_decor_br.png'),
  bodyGradient: require('../../assets/images/auth/body_gradient.png'),
  /** Figma — soft peach gradient on white card (all auth screens, bottom → middle). */
  cardBackground: require('../../assets/images/background_image_this_was_commen_on_all_screen.png'),
  iconEmail: require('../../assets/images/auth/icon_email.png'),
  iconLock: require('../../assets/images/auth/icon_lock.png'),
  iconEye: require('../../assets/images/auth/icon_eye.png'),
  iconGoogle: require('../../assets/images/auth/icon_google.png'),
  iconPadlockForgot: require('../../assets/images/auth/icon_padlock_forgot.png'),
  iconBack: require('../../assets/images/auth/icon_back.png'),
  iconBackArrow: require('../../assets/images/auth/icon_back_arrow.png'),
  lineOrDivider: require('../../assets/images/auth/line_or_divider.png'),
  /** Figma 101:664 — soft yellow blur behind header pin deco. */
  headerDecoEllipseGlow: HeaderDecoEllipseGlow,
  /** Figma 101:687 — yellow dot + green ring header decoration (right edge). */
  headerDecoMaskGroup: HeaderDecoMaskGroup,
} as const;
