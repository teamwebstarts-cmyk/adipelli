import CornerBottomLeft from '@/assets/icons/scan/corner_bl.svg';
import CornerBottomRight from '@/assets/icons/scan/corner_br.svg';
import CornerTopLeft from '@/assets/icons/scan/corner_tl.svg';
import CornerTopRight from '@/assets/icons/scan/corner_tr.svg';
import CameraFlipIcon from '@/assets/icons/scan/icon_camera_flip.svg';
import MoreOptionsIcon from '@/assets/icons/scan/icon_more_options.svg';
import ScanFrameIcon from '@/assets/icons/scan/scan_frame.svg';

/** Figma 517:3666 (scanner) + 517:3704 (manual entry) — 428×926 frame. */
export const SCANNER_LAYOUT = {
  frameWidth: 428,
  frameHeight: 926,
  backButtonLeft: 22.11,
  backButtonTop: 68.65,
  backButtonSize: 35,
  backArrowWidth: 8,
  backArrowHeight: 13,
  titleTop: 123.51,
  cornerSize: 60,
  cornerTopLeft: { left: 71.81, top: 330.62 },
  cornerTopRight: { left: 296.19, top: 330.62 },
  cornerBottomLeft: { left: 71.81, top: 535.38 },
  cornerBottomRight: { left: 296.19, top: 535.38 },
  frameBorderWidth: 1.5,
  frameBorderColor: 'rgba(254, 82, 0, 0.45)',
  cameraControlsRight: 22,
  cameraControlsTop: 130,
  cameraControlsWidth: 48,
  cameraControlsHeight: 96,
  cameraControlsRadius: 24,
  cameraControlIconSize: 22,
  enterUpcButtonWidth: 250,
  enterUpcButtonHeight: 60,
  enterUpcButtonBottom: 89.39,
  enterUpcButtonRadius: 13,
  enterUpcLabelLineHeight: 23,
  enterUpcLabelLetterSpacing: 1,
  sheetWidth: 410,
  sheetHeight: 334.961,
  sheetBottom: 10,
  sheetRadius: 20,
  sheetBorder: '#ffebdd',
  sheetPadHorizontal: 20,
  manualTitleTop: 45.44,
  manualTitleWidth: 303,
  manualDescTop: 84.12,
  manualDescWidth: 274.641,
  manualInputTop: 147.43,
  manualInputWidth: 370,
  manualInputHeight: 60,
  manualButtonsTop: 228.51,
  manualButtonWidth: 175,
  manualButtonHeight: 60,
  manualButtonGap: 20,
  homeIndicatorWidth: 148.373,
  homeIndicatorHeight: 5.707,
  overlayOpacity: 0.3,
} as const;

export const SCANNER_COPY = {
  screenTitle: 'Scan Product',
  enterUpcManually: 'enter upc manually',
  manualTitle: 'Enter UPC / Barcode',
  manualDescription: 'Type the number from the product barcode to search',
  manualPlaceholder: 'e.g. 03600029152',
  cancel: 'cancel',
  search: 'Search',
} as const;

export const SCANNER_ICONS = {
  cornerTopLeft: CornerTopLeft,
  cornerTopRight: CornerTopRight,
  cornerBottomLeft: CornerBottomLeft,
  cornerBottomRight: CornerBottomRight,
  cameraFlip: CameraFlipIcon,
  moreOptions: MoreOptionsIcon,
  scanFrame: ScanFrameIcon,
} as const;
