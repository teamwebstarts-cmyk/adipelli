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

/** Modal bottom sheet sizing — matches Figma spec (410px max width) */
export const MODAL_SHEET_MAX_WIDTH_PT = 410;
/** Edge inset on each side so sheet doesn't touch screen edges on narrow devices */
export const MODAL_SHEET_EDGE_INSET_PT = 0;
/** Inner horizontal padding inside the sheet */
export const MODAL_SHEET_INNER_PAD_PT = 20;

import BackChevronSvg from "../../assets/images/auth/backe arrow icons.svg";
import HeaderStoreSvg from "../../assets/images/store-setup/header store icons.svg";
import Step2AddressHeaderSvg from "../../assets/images/store-setup/step 2 adress header icons.svg";
import Step3UploadHeaderSvg from "../../assets/images/store-setup/Group 1171277273.svg";
import Step4ReviewHeaderSvg from "../../assets/images/store-setup/step 4 screen reveiw and subminte header icons.svg";
import AddPhotoSvg from "../../assets/images/store-setup/add photo icons.svg";
import BusinessLicenseSvg from "../../assets/images/store-setup/bussinues licess icons.svg";
import UploadGstSvg from "../../assets/images/store-setup/upload gst icons.svg";
import CheckSvg from "../../assets/images/store-setup/writhe greeen check icon.svg";
import LocationSvg from "../../assets/images/store-setup/location icons.svg";
import ConfirmLocationSvg from "../../assets/images/store-setup/confirm locaiton icons.svg";
import DropdownArrowSvg from "../../assets/images/store-setup/dropdonw arraw.svg";
import GmailIconSvg from "../../assets/images/auth/gmail input icon.svg";
import PersonIconSvg from "../../assets/images/auth/persone icons ofr name or information .svg";
import PasswordLockIconSvg from "../../assets/images/auth/input lock pasword icon.svg";
import EyeIconSvg from "../../assets/images/auth/icon Eye.svg";
import ManageStoreIconSvg from "../../assets/images/manage-store-complete/manager store icons.svg";
import DashboardIconSvg from "../../assets/images/manage-store-complete/go to desahboard icon.svg";
import DeleteIconSvg from "../../assets/images/manage-store-complete/delete icons.svg";
import ApproveCheckIconSvg from "../../assets/images/manage-store-complete/approvele header icons.svg";
import StoreManagersIconSvg from "../../assets/images/manage-store-complete/store manage icons.svg";

export const FIGMA_ASSETS_SVG = {
  BackChevron: BackChevronSvg,
  HeaderStore: HeaderStoreSvg,
  Step2AddressHeader: Step2AddressHeaderSvg,
  Step3UploadHeader: Step3UploadHeaderSvg,
  Step4ReviewHeader: Step4ReviewHeaderSvg,
  AddPhoto: AddPhotoSvg,
  BusinessLicense: BusinessLicenseSvg,
  UploadGst: UploadGstSvg,
  Check: CheckSvg,
  Location: LocationSvg,
  ConfirmLocation: ConfirmLocationSvg,
  DropdownArrow: DropdownArrowSvg,
  GmailIcon: GmailIconSvg,
  PersonIcon: PersonIconSvg,
  PasswordLockIcon: PasswordLockIconSvg,
  EyeIcon: EyeIconSvg,
  ManageStoreIcon: ManageStoreIconSvg,
  DashboardIcon: DashboardIconSvg,
  DeleteIcon: DeleteIconSvg,
  ApproveCheckIcon: ApproveCheckIconSvg,
  StoreManagersIcon: StoreManagersIconSvg,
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
