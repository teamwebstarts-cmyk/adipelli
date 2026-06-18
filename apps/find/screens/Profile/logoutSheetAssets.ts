import IconLogOut from '../../assets/icons/settingicons/Group 1171277803.svg';

/**
 * Logout bottom-sheet design tokens. Mirrors the profile-account sheet
 * proportions so the visual rhythm (drag handle, hero icon, title block,
 * dual buttons) is identical between the two sheets.
 *
 * Reference: PROFILE_ACCOUNT_SHEET_LAYOUT (figma 807:4197 / 807:4523 / 807:4860).
 */
export const LOGOUT_SHEET_LAYOUT = {
  frameWidth: 428,
  sheetWidth: 410,
  sheetRadius: 20,
  sheetBottom: 10,
  sheetPadX: 21,
  contentWidth: 385,

  handleWidth: 60,
  handleHeight: 5,
  handleColor: '#d9d9d9',

  /** Smaller sheet than the account form sheets because the body is
   *  only a hero + title block + dual buttons. */
  sheetHeight: 340,

  heroOuterSize: 74.981,
  heroInnerSize: 57.84,
  heroOuterBg: 'rgba(254,82,0,0.06)',
  heroInnerBg: 'rgba(254,82,0,0.1)',
  heroBorder: 'rgba(255,127,38,0.08)',

  titleSize: 22,
  subtitleSize: 15,

  buttonWidth: 185,
  buttonHeight: 55,
  buttonGap: 10,
  cancelRadius: 10,
  cancelBorder: 'rgba(8,59,48,0.17)',
  primaryRadius: 13,
  primaryBg: '#fe5200',
} as const;

export const LOGOUT_SHEET_ICONS = {
  logout: IconLogOut,
} as const;

export const LOGOUT_SHEET_COPY = {
  title: 'Log Out',
  subtitle:
    'Are you sure you want to log out? You can sign back in anytime to continue earning rewards.',
  cancel: 'Cancel',
  confirm: 'Log Out',
} as const;