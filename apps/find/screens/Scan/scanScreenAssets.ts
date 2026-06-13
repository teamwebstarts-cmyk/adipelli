import CornerBottomLeft from '@/assets/icons/scan/corner-bl.svg';
import CornerBottomRight from '@/assets/icons/scan/corner-br.svg';
import CornerTopLeft from '@/assets/icons/scan/corner-tl.svg';
import CornerTopRight from '@/assets/icons/scan/corner-tr.svg';
import PermissionCameraBadge from '@/assets/icons/scan/permission-camera-access.svg';
import PermissionScannerGraphic from '@/assets/icons/scan/permission-barcode-icon.svg';

export const SCAN_ASSETS = {
  cameraPreview: require('@/assets/images/scan/camera-preview.png'),
  permissionIconGlow: require('@/assets/icons/scan/permission-icon-glow.png'),
} as const;

export const SCAN_ICONS = {
  cornerTopLeft: CornerTopLeft,
  cornerTopRight: CornerTopRight,
  cornerBottomLeft: CornerBottomLeft,
  cornerBottomRight: CornerBottomRight,
  permissionCameraBadge: PermissionCameraBadge,
  permissionScannerGraphic: PermissionScannerGraphic,
} as const;

/** Figma Scan Product frames — 428×926 (517:3629, 517:3666, 517:3704). */
export const SCAN_LAYOUT = {
  frameWidth: 428,
  frameHeight: 926,
  titleLeft: 22.48,
  titleTop: 141.01,
  backButtonLeft: 22.11,
  backButtonTop: 68.65,
  backButtonSize: 35,
  backArrowWidth: 8,
  backArrowHeight: 13,
  cornerSize: 60,
  cornerTopLeft: { left: 71.81, top: 330.62 },
  cornerTopRight: { left: 296.19, top: 330.62 },
  cornerBottomLeft: { left: 71.81, top: 535.38 },
  cornerBottomRight: { left: 296.19, top: 535.38 },
  sheetWidth: 410,
  sheetHeight: 335,
  sheetBottom: 10,
  sheetRadius: 20,
  sheetBorder: '#ffebdd',
  sheetPadHorizontal: 20,
  primaryButtonWidth: 250,
  primaryButtonHeight: 60,
  primaryButtonRadius: 13,
  enterUpcButtonLeft: 89,
  enterUpcButtonTop: 776.61,
  /** Distance from frame bottom to button bottom (926 − 776.61 − 60). */
  enterUpcButtonBottom: 89.39,
  enterUpcButtonWidth: 250,
  enterUpcButtonHeight: 60,
  enterUpcLabelWidth: 213.298,
  enterUpcLabelLineHeight: 23,
  enterUpcLabelLetterSpacing: 1,
  permissionIconSize: 107.493,
  permissionIconTop: 527.29,
  permissionIconLeft: 160.25,
  /** Scanner graphic centered in orange disc (108×108 Figma artboard). */
  permissionScannerWidth: 40.4507,
  permissionScannerHeight: 36.4055,
  permissionOrangeInset: 17.248,
  permissionOrangeSize: 72.9956,
  permissionTitleTop: 646.5,
  permissionDescTop: 685.21,
  permissionDescWidth: 274.641,
  permissionButtonTop: 776.61,
  manualTitleTop: 626.4,
  manualDescTop: 665.16,
  manualDescWidth: 274.641,
  manualInputTop: 728.47,
  manualInputWidth: 370,
  manualInputHeight: 60,
  manualButtonsTop: 809.55,
  manualButtonWidth: 175,
  manualButtonHeight: 60,
  manualButtonGap: 20,
  homeIndicatorTop: 899.75,
  homeIndicatorWidth: 148.373,
  homeIndicatorHeight: 5.707,
  overlayOpacity: 0.3,
} as const;

export const SCAN_COPY = {
  screenTitle: 'Scan Product',
  permissionTitle: 'Camera Access Needed',
  permissionDescription:
    'Allow camera access to scan product barcodes and find availability at nearby stores',
  /** Shown when iOS has hard-blocked the camera permission (canAskAgain === false). */
  permissionBlockedTitle: 'Camera Access Is Off',
  permissionBlockedDescription:
    'Camera access is turned off for FINDER. Enable it in Settings to scan barcodes, or enter the UPC manually below.',
  grantPermission: 'Grant permission',
  openSettings: 'Open Settings',
  enterUpcManually: 'enter upc manually',
  manualTitle: 'Enter UPC / Barcode',
  manualDescription: 'Type the number from the product barcode to search',
  manualPlaceholder: 'e.g. 03600029152',
  cancel: 'cancel',
  search: 'Search',
  errorNotFoundTitle: 'No product found',
  errorNotFoundDescription: (upc: string) =>
    upc
      ? `We could not find a match for ${upc}. Try scanning again or enter a different UPC.`
      : 'We could not find a match for this barcode. Try scanning again or enter a different UPC.',
  errorNetworkTitle: 'Network Error',
  errorNetworkDescription:
    'We could not reach the product service. Check your connection and try again.',
  scanAgain: 'Scan again',
  tryAgain: 'Try again',
  enterUpcInstead: 'Enter UPC manually',
} as const;

/** Demo UPC that resolves to success in the scan flow. */
export const SCAN_DEMO_SUCCESS_UPC = '03600029152';
