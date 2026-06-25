import IconDevices from '../../assets/icons/auth/sign-in/icon-lock.svg';

/** FYNGO session-conflict bottom sheet — matches LogoutSheet rhythm. */
export const SESSION_CONFLICT_SHEET_LAYOUT = {
  sheetWidth: 410,
  sheetRadius: 20,
  sheetBottom: 10,
  contentWidth: 385,
  handleWidth: 60,
  handleHeight: 5,
  handleColor: '#d9d9d9',
  sheetHeight: 360,
  heroOuterSize: 74.981,
  heroInnerSize: 57.84,
  heroOuterBg: 'rgba(254,82,0,0.06)',
  heroInnerBg: 'rgba(254,82,0,0.1)',
  heroBorder: 'rgba(255,127,38,0.08)',
  titleSize: 22,
  subtitleSize: 15,
  buttonWidth: 185,
  buttonHeight: 55,
  cancelRadius: 10,
  cancelBorder: 'rgba(8,59,48,0.17)',
  primaryRadius: 13,
  primaryBg: '#fe5200',
} as const;

export const SESSION_CONFLICT_SHEET_ICONS = {
  device: IconDevices,
} as const;

export const SESSION_CONFLICT_SHEET_COPY = {
  title: 'Continue on this device?',
  subtitle:
    'Your account was signed in elsewhere. Tap continue to use Fyngo on this phone — the other session will be signed out.',
  cancel: 'Not now',
  confirm: 'Continue here',
} as const;
