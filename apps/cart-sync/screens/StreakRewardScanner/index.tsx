import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { CheckCircle, XCircle } from "lucide-react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useHardwareBack } from "../../hooks/useHardwareBack";
import { streakService } from "../../services";
import type { RedeemBarcodeResult } from "../../services/streak";
import { isSmallScreen } from "../../utils/responsive";
import { ModalDimmedBackdrop } from "../../components/ModalDimmedBackdrop";
import { FigmaPrimaryButtonFill } from "../../components/FigmaPrimaryButtonFill";
import {
  CoffeeStreakFigmaHeader,
  CoffeeStreakStatusBar,
  useCoffeeStreakHeaderMetrics,
} from "../CoffeeStreakProgram/CoffeeStreakFigmaHeader";
import { CS_FIGMA, csU } from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import {
  CsCameraIcon,
  CsRunningIcon,
  CsScanReceiptIcon,
  CsStatRewardIcon,
} from "../CoffeeStreakProgram/coffeeStreakAssets";

export default function StreakRewardScannerScreen() {
  const navigation = useNavigation<any>();
  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("CoffeeStreakProgram");
    }
  }, [navigation]);

  useHardwareBack(handleBack);

  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const { sx, headerBlockH, headerImgH, insetX, contentW } = useCoffeeStreakHeaderMetrics(
    screenW,
    insets.top
  );
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RedeemBarcodeResult | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showManualEntryModal, setShowManualEntryModal] = useState(false);
  const [manualCode, setManualCode] = useState("");

  const handleBarCodeScanned = async ({ data }: { type: string; data: string }) => {
    if (scanned || loading) return;
    const code = (data || "").trim().toUpperCase();
    if (!code) return;
    setScanned(true);
    await redeemCode(code);
  };

  const redeemCode = async (code: string) => {
    setLoading(true);
    const upperCode = code.toUpperCase();
    if (upperCode === "MOCKSUCCESS") {
      setTimeout(() => {
        setResult({
          success: true,
          customerName: "Alice Miller",
          message: "Reward of 1 free drink successfully redeemed!",
        });
        setShowResultModal(true);
        setLoading(false);
      }, 1000);
      return;
    }
    if (upperCode === "MOCKFAIL") {
      setTimeout(() => {
        setResult({
          success: false,
          message: "This barcode has already been redeemed or is invalid.",
        });
        setShowResultModal(true);
        setLoading(false);
      }, 1000);
      return;
    }

    try {
      const res = await streakService.redeemByBarcode(code);
      setResult(res);
      setShowResultModal(true);
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Could not redeem this barcode. Please try again.";
      setResult({ success: false, message });
      setShowResultModal(true);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = () => {
    const code = manualCode.trim().toUpperCase();
    if (!code) return;
    setShowManualEntryModal(false);
    setManualCode("");
    setScanned(true);
    redeemCode(code);
  };

  const resetScanner = () => {
    setScanned(false);
    setResult(null);
    setShowResultModal(false);
    setLoading(false);
  };

  const requestCameraPermission = async () => {
    if (!permission?.granted) {
      await requestPermission();
    }
  };

  const renderHeader = () => (
    <CoffeeStreakFigmaHeader
      screenW={screenW}
      sx={sx}
      insetX={insetX}
      contentW={contentW}
      headerBlockH={headerBlockH}
      headerImgH={headerImgH}
      insetsTop={insets.top}
      title="Scan reward"
      subtitle="Customer's free-drink barcode"
      onBack={handleBack}
    />
  );

  if (permission === null) {
    return (
      <View style={styles.screenRoot}>
        <CoffeeStreakStatusBar />
        {renderHeader()}
        <View style={styles.centerWrap}>
          <Text style={styles.permissionLoadingText}>Camera…</Text>
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.screenRoot}>
        <CoffeeStreakStatusBar />
        {renderHeader()}
        <View style={styles.permissionWrap}>
          <View style={styles.permissionCard}>
            <View style={styles.permissionIconWrap}>
              <CsCameraIcon width={csU(48, sx)} height={csU(48, sx)} />
            </View>
            <Text style={styles.permissionTitle}>Camera needed</Text>
            <Text style={styles.permissionSubtext}>
              To scan reward barcodes from the Find app.
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                { borderRadius: csU(10, sx), minHeight: csU(55, sx) },
                pressed && { opacity: 0.92 },
              ]}
              onPress={requestCameraPermission}
            >
              <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
              <View style={styles.primaryBtnInner}>
                <CsCameraIcon width={csU(20, sx)} height={csU(20, sx)} />
                <Text style={styles.primaryBtnText}>Allow camera</Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  const bottomPad = Math.max(insets.bottom + 12, 24);

  return (
    <View style={styles.screenRoot}>
      <CoffeeStreakStatusBar />
      {renderHeader()}

      <View style={styles.scannerBody}>
        <View style={styles.instructionStrip}>
          <View style={styles.instructionAccent} />
          <View style={styles.instructionInner}>
            <View style={styles.instructionIconWrap}>
              <CsScanReceiptIcon width={csU(17, sx)} height={csU(16, sx)} />
            </View>
            <Text style={styles.instructionStripText}>
              Align the barcode from the customer&apos;s phone
            </Text>
          </View>
        </View>

        <View style={styles.cameraContainer}>
          <CameraView
            style={styles.camera}
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            barcodeScannerSettings={{ barcodeTypes: ["code128"] }}
          />

          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.cornerTopLeft]} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />
          </View>

          {loading && (
            <View style={styles.loadingOverlay}>
              <View style={styles.loadingCard}>
                <CsRunningIcon width={csU(36, sx)} height={csU(36, sx)} />
                <Text style={styles.loadingText}>Verifying reward…</Text>
              </View>
            </View>
          )}
        </View>

        <View style={[styles.bottomContainer, { paddingBottom: bottomPad }]}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                borderRadius: csU(10, sx),
                minHeight: csU(55, sx),
              },
              scanned && !showResultModal && styles.manualButtonDisabled,
              pressed && !(scanned && !showResultModal) ? { opacity: 0.92 } : null,
            ]}
            onPress={() => setShowManualEntryModal(true)}
            disabled={scanned && !showResultModal}
          >
            <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
            <Text style={styles.primaryBtnText}>Enter code manually</Text>
          </Pressable>
        </View>
      </View>

      <Modal
        visible={showResultModal}
        transparent
        animationType="slide"
        onRequestClose={resetScanner}
        statusBarTranslucent
      >
        <ModalDimmedBackdrop
          onRequestClose={resetScanner}
          contentLayout="bottom"
          backdropColor="rgba(7, 6, 6, 0.55)"
        >
          <View
            style={[
              styles.modalOverlay,
              { paddingBottom: Math.max(16, insets.bottom + 12) },
            ]}
            pointerEvents="box-none"
          >
            <View style={styles.resultModal}>
              <View style={styles.resultModalTopBar} />
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 24, paddingTop: 4 }}
              >
                <View style={styles.resultModalHeader}>
                  {result?.success ? (
                    <CheckCircle size={52} color={CS_FIGMA.liveGreen} strokeWidth={1.5} />
                  ) : (
                    <XCircle size={52} color="#DC2626" strokeWidth={1.5} />
                  )}
                  <Text
                    style={[
                      styles.resultModalTitle,
                      result?.success
                        ? styles.resultModalTitleSuccess
                        : styles.resultModalTitleError,
                    ]}
                  >
                    {result?.success ? "Reward Confirmed!" : "Cannot Redeem"}
                  </Text>
                </View>

                {result?.success && result.customerName && (
                  <View style={styles.customerBadge}>
                    <CsStatRewardIcon width={csU(20, sx)} height={csU(20, sx)} />
                    <Text style={styles.customerBadgeText}>
                      Free coffee given to{" "}
                      <Text style={styles.customerBadgeName}>
                        {result.customerName}
                      </Text>
                    </Text>
                  </View>
                )}

                <Text style={styles.resultMessage}>{result?.message}</Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.resultActionButton,
                    result?.success
                      ? styles.resultActionButtonSuccess
                      : styles.resultActionButtonError,
                    pressed && { opacity: 0.9 },
                  ]}
                  onPress={resetScanner}
                >
                  {result?.success ? (
                    <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                  ) : null}
                  <Text style={styles.resultActionButtonText}>
                    {result?.success ? "Scan another" : "Try again"}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </View>
        </ModalDimmedBackdrop>
      </Modal>

      <Modal
        visible={showManualEntryModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowManualEntryModal(false)}
        statusBarTranslucent
      >
        <View style={styles.modalOverlayWrapper}>
          <View style={styles.modalOverlayBg} />
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={[
              styles.modalOverlay,
              { paddingBottom: Math.max(16, insets.bottom + 12) },
            ]}
            keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
          >
            <TouchableOpacity
              style={styles.modalOverlay}
              activeOpacity={1}
              onPress={() => setShowManualEntryModal(false)}
            >
              <TouchableOpacity activeOpacity={1}>
                <View style={styles.manualEntryModal}>
                  <Text style={styles.manualEntryTitle}>Enter reward code</Text>
                  <Text style={styles.manualEntrySubtitle}>
                    Type the code from the customer&apos;s screen (below the barcode).
                  </Text>
                  <TextInput
                    style={styles.manualEntryInput}
                    value={manualCode}
                    onChangeText={setManualCode}
                    placeholder="e.g. A3K8M2N7P4Q1"
                    placeholderTextColor={CS_FIGMA.hint}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={12}
                    autoFocus
                  />
                  <View style={styles.manualEntryActions}>
                    <TouchableOpacity
                      style={styles.manualEntryCancelButton}
                      onPress={() => {
                        setShowManualEntryModal(false);
                        setManualCode("");
                      }}
                    >
                      <Text style={styles.manualEntryCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <Pressable
                      style={({ pressed }) => [
                        styles.manualEntrySubmitWrap,
                        !manualCode.trim() && styles.manualEntrySubmitDisabled,
                        pressed && manualCode.trim() ? { opacity: 0.92 } : null,
                      ]}
                      onPress={handleManualSubmit}
                      disabled={!manualCode.trim()}
                    >
                      {manualCode.trim() ? (
                        <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                      ) : null}
                      <Text style={styles.manualEntrySubmitText}>Confirm</Text>
                    </Pressable>
                  </View>
                </View>
              </TouchableOpacity>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: CS_FIGMA.screenBg,
  },
  scannerBody: {
    flex: 1,
    backgroundColor: "#000000",
  },

  instructionStrip: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: CS_FIGMA.screenBg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: CS_FIGMA.fieldBorder,
  },
  instructionAccent: {
    width: 4,
    backgroundColor: CS_FIGMA.headerGreen,
  },
  instructionInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: isSmallScreen ? 14 : 16,
    paddingVertical: 14,
  },
  instructionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: CS_FIGMA.rowTagRewardBg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: CS_FIGMA.rowTagRewardBorder,
  },
  instructionStripText: {
    flex: 1,
    fontSize: 14,
    color: CS_FIGMA.warningText,
    fontFamily: "Parkinsans_600SemiBold",
    lineHeight: 20,
  },

  cameraContainer: {
    flex: 1,
    position: "relative",
    minHeight: 300,
    backgroundColor: "#000000",
  },
  camera: {
    flex: 1,
    minHeight: 300,
  },
  scanFrame: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 260,
    height: 130,
    marginLeft: -130,
    marginTop: -65,
  },
  corner: {
    position: "absolute",
    width: 28,
    height: 28,
    borderColor: "#FFFFFF",
  },
  cornerTopLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 4 },
  cornerTopRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 4 },
  cornerBottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 4 },
  cornerBottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 4 },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingCard: {
    backgroundColor: CS_FIGMA.screenBg,
    borderRadius: 20,
    paddingHorizontal: 32,
    paddingVertical: 24,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: CS_FIGMA.fieldBorder,
    elevation: 12,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.primaryText,
  },

  bottomContainer: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    paddingTop: 14,
    backgroundColor: CS_FIGMA.screenBg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: CS_FIGMA.fieldBorder,
    elevation: 8,
  },
  primaryBtn: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 15,
    paddingHorizontal: 24,
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: "Parkinsans_600SemiBold",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  manualButtonDisabled: {
    opacity: 0.45,
  },

  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CS_FIGMA.screenBg,
  },
  permissionLoadingText: {
    fontSize: 15,
    color: CS_FIGMA.hint,
    fontFamily: "Parkinsans_400Regular",
  },
  permissionWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: CS_FIGMA.screenBg,
  },
  permissionCard: {
    backgroundColor: CS_FIGMA.screenBg,
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: CS_FIGMA.fieldBorder,
    elevation: 6,
    width: "100%",
    maxWidth: 400,
  },
  permissionIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: CS_FIGMA.rowTagRewardBg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: CS_FIGMA.rowTagRewardBorder,
  },
  permissionTitle: {
    fontSize: 20,
    fontFamily: "Parkinsans_700Bold",
    color: CS_FIGMA.primaryText,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  permissionSubtext: {
    fontSize: 14,
    color: CS_FIGMA.muted,
    textAlign: "center",
    lineHeight: 21,
    fontFamily: "Parkinsans_400Regular",
  },

  modalOverlayWrapper: {
    flex: 1,
    width: "100%",
  },
  modalOverlayBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7, 6, 6, 0.55)",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 16,
  },

  resultModal: {
    backgroundColor: CS_FIGMA.screenBg,
    borderRadius: 26,
    padding: 24,
    paddingTop: 22,
    borderWidth: 1,
    borderColor: CS_FIGMA.fieldBorder,
    overflow: "hidden",
  },
  resultModalTopBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: CS_FIGMA.headerGreen,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  resultModalHeader: {
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  resultModalTitle: {
    fontSize: 22,
    fontFamily: "Parkinsans_700Bold",
    letterSpacing: -0.4,
  },
  resultModalTitleSuccess: {
    color: CS_FIGMA.liveText,
  },
  resultModalTitleError: {
    color: "#B91C1C",
  },
  customerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: CS_FIGMA.livePill,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  customerBadgeText: {
    fontSize: 14,
    color: CS_FIGMA.liveText,
    fontFamily: "Parkinsans_400Regular",
  },
  customerBadgeName: {
    fontFamily: "Parkinsans_700Bold",
  },
  resultMessage: {
    fontSize: 14,
    color: CS_FIGMA.muted,
    lineHeight: 21,
    textAlign: "center",
    fontFamily: "Parkinsans_400Regular",
    marginBottom: 20,
  },
  resultActionButton: {
    paddingVertical: 15,
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  resultActionButtonSuccess: {},
  resultActionButtonError: {
    backgroundColor: CS_FIGMA.primaryText,
  },
  resultActionButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Parkinsans_700Bold",
  },

  manualEntryModal: {
    backgroundColor: CS_FIGMA.screenBg,
    borderRadius: 22,
    padding: 24,
    gap: 12,
    width: "92%",
    maxWidth: 400,
    alignSelf: "center",
    marginTop: "auto",
    marginBottom: "auto",
    borderWidth: 1,
    borderColor: CS_FIGMA.fieldBorder,
  },
  manualEntryTitle: {
    fontSize: 18,
    fontFamily: "Parkinsans_700Bold",
    color: CS_FIGMA.primaryText,
    textAlign: "center",
  },
  manualEntrySubtitle: {
    fontSize: 13,
    color: CS_FIGMA.muted,
    textAlign: "center",
    lineHeight: 19,
    fontFamily: "Parkinsans_400Regular",
  },
  manualEntryInput: {
    backgroundColor: "#FAFAFA",
    borderWidth: 1,
    borderColor: CS_FIGMA.fieldBorder,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 18,
    color: CS_FIGMA.primaryText,
    textAlign: "center",
    letterSpacing: 2,
    fontFamily: "Parkinsans_600SemiBold",
  },
  manualEntryActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  manualEntryCancelButton: {
    flex: 1,
    backgroundColor: "#F5F5F5",
    paddingVertical: 14,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: CS_FIGMA.fieldBorder,
  },
  manualEntryCancelText: {
    fontSize: 16,
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.muted,
  },
  manualEntrySubmitWrap: {
    flex: 1,
    paddingVertical: 14,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  manualEntrySubmitDisabled: {
    backgroundColor: CS_FIGMA.fieldBorder,
  },
  manualEntrySubmitText: {
    fontSize: 16,
    fontFamily: "Parkinsans_700Bold",
    color: "#FFFFFF",
  },
});
