/**
 * Auth screen assets — exported from Figma MCP (file erW6xrIs2v1AUQvlV9KI6J).
 */

import HeaderDecoEllipseGlow from '../../assets/images/auth/header-deco-ellipse-glow.svg';
import HeaderDecoMaskGroup from '../../assets/images/auth/header-deco-mask-group.svg';
import AuthCardBackgroundSvg from '../../assets/images/auth/sign-in/background maskt for evye sceen whic is coome for all the screee we have otuse it buttom t middle .svg';
import MascotSVG from '../../assets/images/auth/sign-in/sing up sceee cahrate.svg';

export const AUTH_ASSETS = {
  headerBg: require('../../assets/images/auth/header-bg.png'),
  mascotFox: require('../../assets/images/auth/mascot-fox.png'),
  mascotSVG: MascotSVG,
  coinOverlay: require('../../assets/images/auth/coin-overlay.png'),
  mascotQuestion: require('../../assets/images/auth/mascot-question.png'),
  ellipseDecorBr: require('../../assets/images/auth/ellipse-decor-br.png'),
  bodyGradient: require('../../assets/images/auth/body-gradient.png'),
  /** Figma — soft peach gradient on white card (all auth screens, bottom → middle). */
  cardBackground: AuthCardBackgroundSvg,
  iconEmail: require('../../assets/images/auth/icon-email.png'),
  iconLock: require('../../assets/images/auth/icon-lock.png'),
  iconEye: require('../../assets/images/auth/icon-eye.png'),
  iconGoogle: require('../../assets/images/auth/icon-google.png'),
  iconPadlockForgot: require('../../assets/images/auth/icon-padlock-forgot.png'),
  iconBack: require('../../assets/images/auth/icon-back.png'),
  iconBackArrow: require('../../assets/images/auth/icon-back-arrow.png'),
  lineOrDivider: require('../../assets/images/auth/line-or-divider.png'),
  /** Figma 101:664 — soft yellow blur behind header pin deco. */
  headerDecoEllipseGlow: HeaderDecoEllipseGlow,
  /** Figma 101:687 — yellow dot + green ring header decoration (right edge). */
  headerDecoMaskGroup: HeaderDecoMaskGroup,
} as const;
