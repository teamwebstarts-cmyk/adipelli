import { ImageSourcePropType } from "react-native";

/** Figma frame width — horizontal scale = screenWidth / FIGMA_W */
export const FIGMA_W = 428;

export function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

export const FIGMA_COLORS = {
  headerGreen: "#083b30",
  accentYellow: "#ffc508",
  border: "#dddddd",
  label: "#282727",
  hint: "#acacac",
  placeholder: "#c7c7c7",
  chipText: "#acacac",
  successBorder: "#04c129",
  successBg: "rgba(4, 193, 41, 0.1)",
  successBgIcon: "rgba(4, 193, 41, 0.06)",
  successText: "#0b671d",
  mutedDay: "rgba(0, 0, 0, 0.5)",
  docHint: "#9f9e9e",
  docUploadTitle: "#2a2929",
  reviewLabel: "#4d4d4d",
  reviewValue: "#070606",
  reviewSectionHeading: "#1a1a1a",
  reviewIntroSubtitle: "#676767",
  termsBoxBg: "rgba(255, 140, 8, 0.11)",
  termsBoxBorder: "rgba(255, 131, 8, 0.48)",
  termsText: "#974b00",
} as const;

export const FIGMA_ASSETS: Record<string, ImageSourcePropType> = {
  headerBg: require("../../assets/images/store-setup/header-bg.png"),
  ctaBg: require("../../assets/images/store-setup/cta-bg.png"),
  bodyGradientBg: require("../../assets/images/store-setup/body-gradient-bg.png"),
  backChevronFigma: require("../../assets/images/store-setup/back-chevron-figma.png"),
  storeInformationIconFigma: require("../../assets/images/store-setup/store-information-icon-figma.png"),
  dropdown: require("../../assets/images/store-setup/dropdown.png"),
  check: require("../../assets/images/store-setup/check.png"),
  addressLocationIconFigma: require("../../assets/images/store-setup/address-location-icon-figma.png"),
  mapPreviewFigma: require("../../assets/images/store-setup/map-preview-figma.png"),
  ctaContinueStep2Figma: require("../../assets/images/store-setup/cta-continue-step2-figma.png"),
  locationPinUseCurrentFigma: require("../../assets/images/store-setup/location-pin-use-current-figma.png"),
  locationPinSetMapFigma: require("../../assets/images/store-setup/location-pin-set-map-figma.png"),
  uploadDocIconFigma: require("../../assets/images/store-setup/upload-doc-icon-figma.png"),
  certificateDocIconFigma: require("../../assets/images/store-setup/certificate-doc-icon-figma.png"),
  addPhotoUploadIconFigma: require("../../assets/images/store-setup/add-photo-upload-icon-figma.png"),
  reviewCheckIconFigma: require("../../assets/images/store-setup/review-check-icon-figma.png"),
};

export function figmaCardShadow() {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 6,
  };
}

export function figmaInnerSegmentShadow() {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}
