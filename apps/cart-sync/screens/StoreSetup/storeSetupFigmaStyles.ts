import { Platform, StyleSheet } from "react-native";
import { FIGMA_COLORS as C } from "./storeSetupFigmaTheme";

function figmaCardShadow() {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 6,
  };
}

export const figmaStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: "transparent",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  decorAnchor: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerBlock: {
    width: "100%",
    zIndex: 1,
    overflow: "hidden",
    backgroundColor: C.headerGreen,
  },
  headerImageWell: {
    overflow: "hidden",
    backgroundColor: C.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: "#083b30",
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: "column",
    justifyContent: "flex-end",
  },
  headerInner: {
    width: "100%",
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    width: "100%",
  },
  headerTitleRowSpacer: {
    flex: 1,
    minWidth: 10,
  },
  backHit: {
    alignSelf: "flex-start",
    paddingVertical: 2,
    paddingRight: 12,
  },
  stepNavText: {
    fontFamily: "Parkinsans_400Regular",
    color: "#ffffff",
    flexShrink: 0,
    textAlign: "right",
  },
  heroTitleFlex: {
    fontFamily: "Parkinsans_700Bold",
    color: "#ffffff",
    textTransform: "capitalize",
  },
  progressTrack: {
    backgroundColor: "#ffffff",
    zIndex: 1,
  },
  progressFillBar: {
    backgroundColor: C.accentYellow,
    marginLeft: 0,
  },
  introRow: {
    flexDirection: "row",
    alignItems: "center",
    overflow: "visible",
    zIndex: 2,
  },
  storeIconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  introTextCol: {
    flex: 1,
    justifyContent: "center",
    minHeight: 50,
  },
  storeInfoTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: "#000000",
    textTransform: "capitalize",
  },
  fieldLabel: {
    fontFamily: "Parkinsans_400Regular",
    letterSpacing: 0.16,
    color: C.label,
  },
  input: {
    alignSelf: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "#ffffff",
    fontFamily: "Parkinsans_400Regular",
    color: "#000000",
  },
  inputStep2: {
    ...Platform.select({
      ios: {
        shadowColor: "transparent",
        shadowOpacity: 0,
        shadowRadius: 0,
        shadowOffset: { width: 0, height: 0 },
      },
      android: { elevation: 0 },
      default: {},
    }),
  },
  inputWrap: {
    alignSelf: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "#ffffff",
    justifyContent: "center",
  },
  inputWrapStep2: {
    ...Platform.select({
      ios: {
        shadowColor: "transparent",
        shadowOpacity: 0,
        shadowRadius: 0,
        shadowOffset: { width: 0, height: 0 },
      },
      android: { elevation: 0 },
      default: {},
    }),
  },
  inputInner: {
    flex: 1,
    fontFamily: "Parkinsans_400Regular",
    fontSize: 16,
    color: "#000000",
    paddingVertical: 0,
    paddingHorizontal: 14,
  },
  chipOuter: {
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  chipSelected: {
    borderColor: C.successBorder,
    backgroundColor: C.successBgIcon,
  },
  pressed: {
    opacity: 0.94,
  },
  chipText: {
    fontFamily: "Parkinsans_400Regular",
    color: C.chipText,
    textAlign: "center",
  },
  hoursShell: {
    alignSelf: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "#ffffff",
    justifyContent: "center",
  },
  hoursRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  segmentFixed: {
    alignItems: "center",
    justifyContent: "center",
  },
  segmentActive: {
    backgroundColor: C.accentYellow,
  },
  segmentInactive: {
    backgroundColor: "#ffffff",
  },
  segment247: {
    fontFamily: "Parkinsans_500Medium",
    color: "#000000",
    textTransform: "lowercase",
  },
  segment247Muted: {
    opacity: 0.45,
  },
  segmentByDay: {
    fontFamily: "Parkinsans_400Regular",
    color: C.mutedDay,
    textTransform: "capitalize",
  },
  segmentByDayOn: {
    color: "#000000",
    fontFamily: "Parkinsans_500Medium",
  },
  notice: {
    alignSelf: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.successBorder,
    backgroundColor: C.successBg,
  },
  noticeText: {
    fontFamily: "Parkinsans_400Regular",
    color: C.successText,
  },
  ctaGradient: {
    alignItems: "center",
    justifyContent: "center",
  },
  ctaImageBgFill: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  ctaLabel: {
    fontFamily: "Parkinsans_500Medium",
    color: "#ffffff",
    textTransform: "uppercase",
  },
  locationActionBase: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#04c129",
  },
  locationActionLabel: {
    fontFamily: "Parkinsans_400Regular",
    color: "#000000",
  },
  footerBackBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: C.border,
  },
  footerBackLabel: {
    fontFamily: "Parkinsans_500Medium",
    textTransform: "uppercase",
  },
  step3Hint: {
    fontFamily: "Parkinsans_400Regular",
    letterSpacing: 0.28,
    color: C.docHint,
  },
  dashedPhotoCard: {
    alignSelf: "flex-start",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(4, 193, 41, 0.09)",
    borderColor: C.headerGreen,
    borderStyle: "dashed",
  },
  addPhotoLabel: {
    fontFamily: "Parkinsans_400Regular",
    color: C.headerGreen,
    textAlign: "center",
  },
  uploadDocRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "#ffffff",
  },
  uploadDocIconBg: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(4, 193, 41, 0.06)",
  },
  uploadDocTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: C.docUploadTitle,
  },
  uploadDocSub: {
    fontFamily: "Parkinsans_400Regular",
    letterSpacing: 0.28,
    color: C.docHint,
  },
  reviewIntroSubtitle: {
    fontFamily: "Parkinsans_400Regular",
    letterSpacing: 0.32,
    color: C.reviewIntroSubtitle,
  },
  reviewCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: C.border,
    alignSelf: "center",
  },
  reviewSectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  reviewGreenBar: {
    backgroundColor: C.successBorder,
  },
  reviewSectionHeading: {
    fontFamily: "Parkinsans_600SemiBold",
    color: C.reviewSectionHeading,
  },
  reviewFieldLabel: {
    fontFamily: "Parkinsans_400Regular",
    color: C.reviewLabel,
    textTransform: "capitalize",
  },
  reviewFieldValue: {
    fontFamily: "Parkinsans_600SemiBold",
    color: C.reviewValue,
    textTransform: "capitalize",
  },
  reviewDivider: {
    height: 1,
    width: "100%",
    backgroundColor: C.border,
  },
  reviewTermsBox: {
    backgroundColor: C.termsBoxBg,
    borderWidth: 1,
    borderColor: C.termsBoxBorder,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  reviewTermsText: {
    fontFamily: "Parkinsans_400Regular",
    color: C.termsText,
  },
  subtitleNeue: {
    fontFamily: "Parkinsans_400Regular",
    letterSpacing: 0.32,
  },
  addressSuggestionsPanelFigma: {
    marginTop: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "#ffffff",
    overflow: "hidden",
    ...figmaCardShadow(),
  },
  addressSuggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  addressSuggestionText: {
    flex: 1,
    fontFamily: "Parkinsans_400Regular",
    fontSize: 14,
    color: "#111827",
  },
});
