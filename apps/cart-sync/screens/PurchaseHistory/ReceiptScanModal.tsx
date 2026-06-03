import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  ScrollView,
  Platform,
  StatusBar,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Package, RefreshCw } from "lucide-react-native";
import { purchaseService } from "../../services";
import { getUserFriendlyErrorMessage } from "../../utils/errorHandler";
import HeaderBottomAccentStrip from "../Inventory/HeaderBottomAccentStrip";
import { FigmaPrimaryButtonFill } from "../../components/FigmaPrimaryButtonFill";
import { bottomNavContentInset } from "../constants/bottomNav";
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
  FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT,
  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,
} from "../constants/screenHeader";
import { AppScreenStatusBar } from "../components/AppScreenHeader";
import ChooseFromLibraryIcon from "../../assets/images/purchase-history/choose-from-library.svg";
import TakeAPhotoIcon from "../../assets/images/purchase-history/take-a-photo.svg";

/** Figma 101:12668 — Receipt Scan (full-screen modal) */
const FIGMA_W = 428;

const C = {
  headerGreen: "#083b30",
  primaryText: "#070606",
  muted: "#696969",
  inStock: "#04c129",
  screenBg: "#ffffff",
};

const ASSETS = {
  bodyGradientBg: require("../../assets/images/dashboard/body-gradient-bg.png"),
  headerBgShared: require("../../assets/images/dashboard/header-bg.png"),
  backChevron: require("../../assets/images/dashboard/back-chevron-figma.png"),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

type Step = "pick" | "preview" | "processing" | "done";

type PickedAsset = {
  uri: string;
  base64: string;
  mimeType: string;
};

const BRAND = "#083b30";
const BRAND_LIGHT = "#04c129";

export type ReceiptScanModalProps = {
  visible: boolean;
  storeId: string | undefined;
  onClose: () => void;
  onCompleted: () => void;
};

export function ReceiptScanModal({ visible, storeId, onClose, onCompleted }: ReceiptScanModalProps) {
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;
  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const bodyGradH = screenW * (960 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const cardH = u(145.028, sx);
  const iconWell = u(40.708, sx);
  const iconGlyph = Math.round(u(22, sx));

  const [step, setStep] = useState<Step>("pick");
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState<{
    linesParsed: number;
    matchedCatalog: number;
    inventoryAdded: number;
    inventoryUpdated: number;
    manualOnly: number;
    receiptOutcome?: "created" | "replaced" | "merged";
    purchaseId?: string;
    receiptFingerprint?: string;
  } | null>(null);

  useEffect(() => {
    if (visible) {
      setStep("pick");
      setAsset(null);
      setError(null);
      setResultSummary(null);
    }
  }, [visible]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const pickFromLibrary = useCallback(async () => {
    setError(null);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      setError("Photo library access is needed to scan a receipt.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      base64: true,
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) {
      return;
    }
    const a = res.assets[0];
    if (!a.base64) {
      return;
    }
    setAsset({
      uri: a.uri,
      base64: a.base64,
      mimeType: a.mimeType ?? "image/jpeg",
    });
    setStep("preview");
  }, []);

  const pickFromCamera = useCallback(async () => {
    setError(null);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      setError("Camera access is needed to photograph a receipt.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      base64: true,
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) {
      return;
    }
    const a = res.assets[0];
    if (!a.base64) {
      return;
    }
    setAsset({
      uri: a.uri,
      base64: a.base64,
      mimeType: a.mimeType ?? "image/jpeg",
    });
    setStep("preview");
  }, []);

  const processReceipt = useCallback(async () => {
    if (!storeId || !asset) {
      setError("Missing store or image.");
      return;
    }
    setError(null);
    setStep("processing");
    try {
      const out = await purchaseService.fromReceipt({
        storeId,
        imageBase64: asset.base64,
        mimeType: asset.mimeType,
      });
      setResultSummary(out.summary);
      setStep("done");
      onCompleted();
    } catch (e: any) {
      setStep("preview");
      setError(getUserFriendlyErrorMessage(e) || "Could not process this receipt.");
    }
  }, [storeId, asset, onCompleted]);

  const finishDone = useCallback(() => {
    handleClose();
  }, [handleClose]);

  if (!visible) {
    return null;
  }

  const bottomPad = Math.max(navInset + u(24, sx), insets.bottom + u(24, sx));

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <AppScreenStatusBar />
        <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
          <View style={[styles.headerBlock, { height: headerBlockH }]}>
            <Image
              source={ASSETS.headerBgShared}
              style={[styles.headerBgImage, { width: screenW, height: headerBlockH }]}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
            <View
              style={[
                styles.headerOverlay,
                {
                  paddingTop: insets.top,
                  paddingBottom: headerOverlayBottomPad,
                },
              ]}
              pointerEvents="box-none"
            >
              <View style={[styles.headerInner, { paddingHorizontal: insetX, width: "100%" }]}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    alignSelf: "stretch",
                    marginTop: u(FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT, sx),
                  }}
                >
                  <Pressable
                    hitSlop={14}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    onPress={handleClose}
                    style={{
                      alignSelf: "flex-start",
                      paddingVertical: 4,
                      paddingRight: 12,
                      marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx),
                    }}
                  >
                    <Image
                      source={ASSETS.backChevron}
                      style={{ height: u(15, sx), aspectRatio: 23 / 18 }}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                    />
                  </Pressable>
                </View>
                <Text
                  style={[
                    styles.heroTitle,
                    {
                      fontSize: u(24, sx),
                      lineHeight: u(33, sx),
                      marginTop: u(FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT, sx),
                    },
                  ]}
                  {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
                >
                  Receipt Scan
                </Text>
                <Text
                  style={[
                    styles.subtitle,
                    {
                      fontSize: u(16, sx),
                      lineHeight: u(25, sx),
                      marginTop: u(4, sx),
                      letterSpacing: 0.32,
                    },
                  ]}
                >
                  Align receipt inside the frame
                </Text>
              </View>
            </View>
          </View>
          <HeaderBottomAccentStrip width={screenW} sx={sx} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: step === "pick" ? 0 : bottomPad }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
            <Image
              source={ASSETS.bodyGradientBg}
              style={{ width: screenW, height: bodyGradH }}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
          </View>

          {error && step !== "preview" ? (
            <View style={[styles.errorBanner, { marginHorizontal: insetX, marginTop: u(16, sx) }]}>
              <Ionicons name="alert-circle" size={22} color="#B45309" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {step === "pick" && (
            <View style={{ flex: 1, justifyContent: "space-between", alignItems: "center", width: screenW }}>
              <View style={{ alignItems: "center", width: "100%", marginTop: u(20, sx), paddingHorizontal: insetX }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Choose from library"
                  style={[
                    styles.optionCard,
                    {
                      width: contentW,
                      minHeight: cardH,
                      borderRadius: u(10, sx),
                      paddingVertical: u(18, sx),
                      paddingHorizontal: u(16, sx),
                    },
                    cardShadow(),
                  ]}
                  onPress={pickFromLibrary}
                >
                  <View style={[styles.iconWell, { width: iconWell, height: iconWell, borderRadius: u(8, sx) }]}>
                    <ChooseFromLibraryIcon width={iconGlyph * (17 / 19)} height={iconGlyph} />
                  </View>
                  <Text style={[styles.cardTitle, { fontSize: u(18, sx), lineHeight: u(20, sx), marginTop: u(14, sx) }]}>
                    Choose from Library
                  </Text>
                  <Text style={[styles.cardSub, { fontSize: u(14, sx), lineHeight: u(16, sx), marginTop: u(8, sx) }]}>
                    Pick an existing photo of your receipt
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Take a photo"
                  style={[
                    styles.optionCard,
                    {
                      width: contentW,
                      minHeight: cardH,
                      borderRadius: u(10, sx),
                      marginTop: u(18, sx),
                      paddingVertical: u(18, sx),
                      paddingHorizontal: u(16, sx),
                    },
                    cardShadow(),
                  ]}
                  onPress={pickFromCamera}
                >
                  <View style={[styles.iconWell, { width: iconWell, height: iconWell, borderRadius: u(8, sx) }]}>
                    <TakeAPhotoIcon width={iconGlyph * (20 / 19)} height={iconGlyph} />
                  </View>
                  <Text style={[styles.cardTitle, { fontSize: u(18, sx), lineHeight: u(20, sx), marginTop: u(14, sx) }]}>
                    Take a Photo
                  </Text>
                  <Text style={[styles.cardSub, { fontSize: u(14, sx), lineHeight: u(16, sx), marginTop: u(8, sx) }]}>
                    Use the camera for a new receipt
                  </Text>
                </Pressable>
              </View>

              <View
                style={[
                  styles.howBlockContainer,
                  {
                    width: screenW,
                    marginTop: u(32, sx),
                    paddingTop: u(32, sx),
                    paddingBottom: insets.bottom + u(32, sx),
                    paddingHorizontal: insetX,
                    borderTopLeftRadius: u(30, sx),
                    borderTopRightRadius: u(30, sx),
                  },
                ]}
              >
                <Text style={[styles.howKicker, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>HOW IT WORKS</Text>
                <Text style={[styles.howTitle, { fontSize: u(20, sx), lineHeight: u(24, sx), marginTop: u(10, sx) }]}>
                  Clear Photo, Best Results
                </Text>
                <Text style={[styles.howBody, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(12, sx) }]}>
                  We read your receipt, match products to your catalog when possible, and record the purchase. Blurry or dark photos may fail.
                </Text>
              </View>
            </View>
          )}

          {step === "preview" && asset && (
            <View style={{ paddingHorizontal: insetX, marginTop: u(20, sx), width: screenW }}>
              <Text style={[styles.previewTitle, { fontSize: u(18, sx), marginBottom: u(8, sx) }]}>Confirm receipt</Text>
              <Text style={[styles.cardSub, { marginBottom: u(12, sx) }]}>Check that text is readable before extracting.</Text>

              {error ? (
                <View
                  style={[
                    styles.errorCard,
                    {
                      width: contentW,
                      borderRadius: u(10, sx),
                      padding: u(14, sx),
                      marginTop: u(12, sx),
                      marginBottom: u(12, sx),
                    },
                  ]}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Ionicons name="alert-circle" size={u(20, sx)} color="#f51414" />
                    <Text style={[styles.errorCardTitle, { fontSize: u(15, sx), marginLeft: u(6, sx) }]}>
                      Scan Failed
                    </Text>
                  </View>
                  <Text style={[styles.errorCardText, { fontSize: u(13, sx), marginTop: u(6, sx) }]}>
                    {error}
                  </Text>
                </View>
              ) : null}

              <View style={[styles.previewFrame, { borderRadius: u(10, sx), marginTop: error ? 0 : u(12, sx) }]}>
                <Image source={{ uri: asset.uri }} style={styles.preview} resizeMode="contain" />
              </View>
              <View style={[styles.previewActions, { gap: u(12, sx), marginTop: u(16, sx) }]}>
                <TouchableOpacity
                  style={[styles.ghostBtn, { borderRadius: u(10, sx), height: u(55, sx) }]}
                  onPress={() => {
                    setAsset(null);
                    setError(null);
                    setStep("pick");
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.ghostLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtnFlat, { borderRadius: u(10, sx), height: u(55, sx) }]}
                  onPress={processReceipt}
                  activeOpacity={0.9}
                >
                  <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                  <Text style={[styles.primaryLabelFlat, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                    {error ? "Retry extraction" : "Extract items"}
                  </Text>
                  <Ionicons name="document-text-outline" size={Math.round(u(18, sx))} color="#fff" style={{ marginLeft: u(8, sx) }} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {step === "processing" && (
            <View style={[styles.processingCard, { marginHorizontal: insetX, marginTop: u(24, sx), borderRadius: u(10, sx) }]}>
              <ActivityIndicator size="large" color={BRAND} />
              <Text style={[styles.processingText, { marginTop: u(16, sx) }]}>Reading receipt…</Text>
              <Text style={styles.processingHint}>This can take up to a minute. Keep the app open.</Text>
            </View>
          )}

          {step === "done" && resultSummary && (
            <View style={{ paddingHorizontal: insetX, marginTop: u(20, sx), width: screenW }}>
              <View style={[styles.successCard, { borderRadius: u(12, sx), padding: u(20, sx) }]}>
                <View style={styles.successAccent} />
                <View style={{ alignItems: "center", marginBottom: u(8, sx) }}>
                  <Ionicons name="checkmark-circle" size={40} color={BRAND_LIGHT} />
                </View>
                <Text style={styles.successTitle}>
                  {resultSummary.receiptOutcome === "merged"
                    ? "Purchase updated (same supplier)"
                    : resultSummary.receiptOutcome === "replaced"
                      ? "Purchase refreshed"
                      : "Purchase saved"}
                </Text>
                <Text style={styles.successBody}>
                  {resultSummary.receiptOutcome === "merged"
                    ? `Items were merged into your existing slip for this supplier (same warehouse name match). Matching products had quantities combined; new lines were added. `
                    : resultSummary.receiptOutcome === "replaced"
                      ? `This scan matched an already-imported receipt (same line items & totals fingerprint). Lines and totals were replaced with what we read here. `
                      : null}
                  {resultSummary.linesParsed} line{resultSummary.linesParsed === 1 ? "" : "s"} from this scan.{" "}
                  {resultSummary.matchedCatalog} matched your catalog
                  {resultSummary.manualOnly > 0
                    ? `; ${resultSummary.manualOnly} saved as name/price only (not in catalog).`
                    : "."}
                </Text>
                <View style={styles.statGrid}>
                  <View style={[styles.statCell, { borderRadius: u(10, sx) }]}>
                    <Package size={16} color={BRAND} strokeWidth={2.2} />
                    <Text style={styles.statVal}>{resultSummary.inventoryAdded}</Text>
                    <Text style={styles.statLbl}>New in inventory</Text>
                  </View>
                  <View style={[styles.statCell, { borderRadius: u(10, sx) }]}>
                    <RefreshCw size={16} color={BRAND} strokeWidth={2.2} />
                    <Text style={styles.statVal}>{resultSummary.inventoryUpdated}</Text>
                    <Text style={styles.statLbl}>Stock increased</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity style={{ marginTop: u(12, sx), borderRadius: u(12, sx), overflow: "hidden" }} onPress={finishDone} activeOpacity={0.9}>
                <LinearGradient colors={[BRAND_LIGHT, BRAND]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryGradient}>
                  <Text style={styles.primaryLabel}>Done</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screenBg },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: C.screenBg },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: -1 },
  headerBlock: { width: "100%", zIndex: 1, overflow: "hidden", backgroundColor: C.headerGreen },
  headerBgImage: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 0,
  },
  headerImageWell: { overflow: "hidden", backgroundColor: C.headerGreen },
  headerStatusFill: { backgroundColor: "#083b30" },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: "column",
    justifyContent: "flex-end",
  },
  headerInner: { width: "100%" },
  headerTopRow: { flexDirection: "row", alignItems: "center", width: "100%", justifyContent: "flex-end" },
  closeHit: { paddingVertical: 4, paddingLeft: 8 },
  heroTitle: { fontFamily: "Parkinsans_700Bold", color: "#ffffff", textTransform: "capitalize" },
  subtitle: { fontFamily: "Parkinsans_400Regular", color: "#ffffff" },
  optionCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: C.inStock,
    borderStyle: "dashed",
    alignItems: "center",
  },
  iconWell: {
    borderWidth: 1,
    borderColor: "rgba(4,193,41,0.08)",
    backgroundColor: "rgba(4,193,41,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: C.primaryText,
    textAlign: "center",
    textTransform: "capitalize",
  },
  cardSub: {
    fontFamily: "Parkinsans_400Regular",
    color: C.muted,
    textAlign: "center",
    maxWidth: 280,
  },
  howBlock: { alignSelf: "center" },
  howBlockContainer: {
    backgroundColor: "#ffffff",
    alignSelf: "stretch",
  },
  howKicker: { fontFamily: "Parkinsans_500Medium", color: C.headerGreen },
  howTitle: { fontFamily: "Parkinsans_600SemiBold", color: C.primaryText, textTransform: "capitalize" },
  howBody: { fontFamily: "Parkinsans_400Regular", color: C.muted },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#FFFBEB",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.35)",
  },
  errorText: { flex: 1, color: "#92400E", fontSize: 14, lineHeight: 21, fontWeight: "500" },
  previewTitle: { fontFamily: "Parkinsans_600SemiBold", color: C.primaryText },
  previewFrame: {
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  preview: { width: "100%", height: 300, backgroundColor: "#F1F5F9" },
  previewActions: { flexDirection: "row", alignItems: "center" },
  ghostBtn: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "rgba(8,59,48,0.17)",
    alignItems: "center",
    justifyContent: "center",
  },
  ghostLabel: {
    fontFamily: "Parkinsans_600SemiBold",
    color: "#083b30",
    textTransform: "uppercase",
  },
  primaryBtnFlat: {
    flex: 1.35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    overflow: "hidden",
  },
  primaryLabelFlat: {
    color: "#fff",
    fontFamily: "Parkinsans_600SemiBold",
    textTransform: "uppercase",
  },
  errorCard: {
    backgroundColor: "#fff5f5",
    borderWidth: 1,
    borderColor: "rgba(245, 20, 20, 0.18)",
  },
  errorCardTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: "#f51414",
  },
  errorCardText: {
    fontFamily: "Parkinsans_400Regular",
    color: "#515151",
    lineHeight: 20,
  },
  processingCard: {
    alignItems: "center",
    backgroundColor: "#fff",
    paddingVertical: 36,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  processingText: { fontSize: 17, fontWeight: "800", color: "#0F172A", textAlign: "center" },
  processingHint: { fontSize: 14, color: "#64748B", textAlign: "center", marginTop: 10, lineHeight: 20 },
  successCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    position: "relative",
  },
  successAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: BRAND,
  },
  successTitle: { fontSize: 21, fontWeight: "800", color: "#0F172A", textAlign: "center", marginBottom: 10 },
  successBody: { fontSize: 15, lineHeight: 22, color: "#64748B", textAlign: "center", marginBottom: 22 },
  statGrid: { flexDirection: "row", gap: 12 },
  statCell: {
    flex: 1,
    backgroundColor: "#F0FDF4",
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  statVal: { fontSize: 24, fontWeight: "800", color: BRAND, marginTop: 6 },
  statLbl: { fontSize: 12, color: "#64748B", marginTop: 4, textAlign: "center", fontWeight: "600" },
  primaryGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 24,
    minHeight: 54,
  },
  primaryLabel: { color: "#fff", fontSize: 16, fontWeight: "800" },
});
