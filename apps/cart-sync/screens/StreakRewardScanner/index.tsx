import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";
import {
  Camera as CameraIcon,
  CheckCircle,
  XCircle,
  ChevronLeft,
  Coffee,
  Gift,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { streakService } from "../../services";
import type { RedeemBarcodeResult } from "../../services/streak";
import { isSmallScreen, SCREEN_W } from "../../utils/responsive";

/** Cart-sync store app primary (matches Settings / Coffee Streak) */
const BRAND_GREEN = "#166534";
const BRAND_GREEN_DARK = "#14532D";
/** Warm coffee / reward accent (replaces purple — ties to “coffee reward”) */
const COFFEE_AMBER = "#B45309";
const COFFEE_CREAM = "#FFFBEB";

export default function StreakRewardScannerScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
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
    <View style={styles.header}>
      <View style={styles.headerPattern}>
        <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
        <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
        <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
      </View>
      <View style={styles.headerContent}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <ChevronLeft size={isSmallScreen ? 20 : 24} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Scan Reward</Text>
          <Text style={styles.headerSubtitle}>Confirm customer streak reward</Text>
        </View>
        <View style={styles.placeholder} />
      </View>
    </View>
  );

  if (permission === null) {
    return (
      <View style={styles.screenRoot}>
        <StatusBar barStyle="light-content" backgroundColor={BRAND_GREEN} />
        {renderHeader()}
        <View style={styles.centerWrap}>
          <Text style={styles.permissionLoadingText}>Requesting camera access…</Text>
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.screenRoot}>
        <StatusBar barStyle="light-content" backgroundColor={BRAND_GREEN} />
        {renderHeader()}
        <View style={styles.permissionWrap}>
          <View style={styles.permissionCard}>
            <View style={styles.permissionIconWrap}>
              <CameraIcon size={48} color={BRAND_GREEN} strokeWidth={1.5} />
            </View>
            <Text style={styles.permissionTitle}>Camera access required</Text>
            <Text style={styles.permissionSubtext}>
              Camera permission is needed to scan customer reward barcodes.
            </Text>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestCameraPermission}
              activeOpacity={0.85}
            >
              <CameraIcon size={20} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.permissionButtonText}>Allow camera access</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const bottomPad = Math.max(insets.bottom + 12, 24);

  return (
    <View style={styles.screenRoot}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND_GREEN} />
      {renderHeader()}

      <View style={styles.scannerBody}>
        {/* Instruction strip */}
        <View style={styles.instructionStrip}>
          <View style={styles.instructionIconWrap}>
            <Coffee size={16} color={COFFEE_AMBER} strokeWidth={2.5} />
          </View>
          <Text style={styles.instructionStripText}>
            Point the camera at the barcode on the customer&apos;s phone screen
          </Text>
        </View>

        {/* Camera View */}
        <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{ barcodeTypes: ["code128"] }}
        />

        {/* Scan Frame */}
        <View style={styles.scanFrame}>
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
        </View>

        {loading && (
          <View style={styles.loadingOverlay}>
            <View style={styles.loadingCard}>
              <Coffee size={28} color={COFFEE_AMBER} strokeWidth={2} />
              <Text style={styles.loadingText}>Verifying reward…</Text>
            </View>
          </View>
        )}
      </View>

      {/* Bottom bar */}
      <View style={[styles.bottomContainer, { paddingBottom: bottomPad }]}>
        <TouchableOpacity
          style={[
            styles.manualButton,
            scanned && !showResultModal && styles.manualButtonDisabled,
          ]}
          onPress={() => setShowManualEntryModal(true)}
          disabled={scanned && !showResultModal}
          activeOpacity={0.88}
        >
          <Text style={styles.manualButtonText}>Enter code manually</Text>
        </TouchableOpacity>
      </View>
      </View>

      {/* Result Modal */}
      <Modal
        visible={showResultModal}
        transparent
        animationType="slide"
        onRequestClose={resetScanner}
        statusBarTranslucent
      >
        <View style={styles.modalOverlayWrapper}>
          <View style={styles.modalOverlayBg} />
          <View
            style={[
              styles.modalOverlay,
              { paddingBottom: Math.max(16, insets.bottom + 12) },
            ]}
          >
            <View style={styles.resultModal}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 24 }}
              >
                <View style={styles.resultModalHeader}>
                  {result?.success ? (
                    <CheckCircle size={52} color="#16A34A" strokeWidth={1.5} />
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
                    <Gift size={16} color="#16A34A" strokeWidth={2} />
                    <Text style={styles.customerBadgeText}>
                      Free coffee given to{" "}
                      <Text style={styles.customerBadgeName}>
                        {result.customerName}
                      </Text>
                    </Text>
                  </View>
                )}

                <Text style={styles.resultMessage}>{result?.message}</Text>

                <TouchableOpacity
                  style={[
                    styles.resultActionButton,
                    result?.success
                      ? styles.resultActionButtonSuccess
                      : styles.resultActionButtonError,
                  ]}
                  onPress={resetScanner}
                  activeOpacity={0.85}
                >
                  <Text style={styles.resultActionButtonText}>
                    {result?.success ? "Scan another" : "Try again"}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>

      {/* Manual Entry Modal */}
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
                    placeholderTextColor="#94A3B8"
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
                    <TouchableOpacity
                      style={[
                        styles.manualEntrySubmitButton,
                        !manualCode.trim() && styles.manualEntrySubmitButtonDisabled,
                      ]}
                      onPress={handleManualSubmit}
                      disabled={!manualCode.trim()}
                    >
                      <Text style={styles.manualEntrySubmitText}>Confirm</Text>
                    </TouchableOpacity>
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
  /** Matches Settings / Coffee Streak (page chrome) */
  screenRoot: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  scannerBody: {
    flex: 1,
    backgroundColor: "#000000",
  },

  /* Header — same as Settings/styles.ts */
  header: {
    backgroundColor: BRAND_GREEN,
    paddingTop: 50,
    paddingBottom: isSmallScreen ? 16 : 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: BRAND_GREEN,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    position: "relative",
    overflow: "hidden",
  },
  headerPattern: {
    position: "absolute",
    width: "100%",
    height: "100%",
    top: 0,
    left: 0,
  },
  headerCircle: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative",
    zIndex: 2,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
    marginHorizontal: 12,
  },
  headerTitle: {
    fontSize: isSmallScreen ? 22 : 26,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 4,
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    fontSize: isSmallScreen ? 12 : 13,
    color: "rgba(255, 255, 255, 0.92)",
    fontWeight: "500",
  },
  placeholder: {
    width: isSmallScreen ? 36 : 40,
  },

  instructionStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COFFEE_CREAM,
    paddingHorizontal: isSmallScreen ? 14 : 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#FEF3C7",
  },
  instructionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  instructionStripText: {
    flex: 1,
    fontSize: 13,
    color: "#78350F",
    fontWeight: "600",
    lineHeight: 18,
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
    width: 32,
    height: 32,
    borderColor: "#F59E0B",
  },
  cornerTopLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  cornerTopRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  cornerBottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  cornerBottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingHorizontal: 28,
    paddingVertical: 22,
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
  },

  bottomContainer: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    paddingTop: 14,
    backgroundColor: "#F8FAFC",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E2E8F0",
  },
  manualButton: {
    backgroundColor: BRAND_GREEN,
    paddingVertical: 15,
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: BRAND_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  manualButtonDisabled: {
    opacity: 0.45,
  },
  manualButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },

  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },
  permissionLoadingText: {
    fontSize: 15,
    color: "#64748B",
    fontWeight: "500",
  },
  permissionWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#F8FAFC",
  },
  permissionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: BRAND_GREEN,
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    width: "100%",
    maxWidth: 400,
  },
  permissionIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#FCD34D",
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
    textAlign: "center",
  },
  permissionSubtext: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 21,
    fontWeight: "500",
  },
  permissionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: BRAND_GREEN,
    paddingVertical: 14,
    paddingHorizontal: 24,
    minHeight: 52,
    borderRadius: 14,
    justifyContent: "center",
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  modalOverlayWrapper: {
    flex: 1,
    width: "100%",
  },
  modalOverlayBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 16,
  },

  resultModal: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  resultModalHeader: {
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  resultModalTitle: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  resultModalTitleSuccess: {
    color: "#15803D",
  },
  resultModalTitleError: {
    color: "#B91C1C",
  },
  customerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#DCFCE7",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  customerBadgeText: {
    fontSize: 14,
    color: "#166534",
    fontWeight: "600",
  },
  customerBadgeName: {
    fontWeight: "800",
  },
  resultMessage: {
    fontSize: 14,
    color: "#334155",
    lineHeight: 21,
    textAlign: "center",
    fontWeight: "500",
    marginBottom: 20,
  },
  resultActionButton: {
    paddingVertical: 15,
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  resultActionButtonSuccess: {
    backgroundColor: BRAND_GREEN,
  },
  resultActionButtonError: {
    backgroundColor: "#1E293B",
  },
  resultActionButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  manualEntryModal: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 24,
    gap: 12,
    width: SCREEN_W - 48,
    alignSelf: "center",
    marginTop: "auto",
    marginBottom: "auto",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  manualEntryTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
    textAlign: "center",
  },
  manualEntrySubtitle: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 19,
    fontWeight: "500",
  },
  manualEntryInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 18,
    color: "#0F172A",
    textAlign: "center",
    letterSpacing: 2,
    fontWeight: "700",
  },
  manualEntryActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  manualEntryCancelButton: {
    flex: 1,
    backgroundColor: "#F1F5F9",
    paddingVertical: 14,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  manualEntryCancelText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#475569",
  },
  manualEntrySubmitButton: {
    flex: 1,
    backgroundColor: BRAND_GREEN,
    paddingVertical: 14,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  manualEntrySubmitButtonDisabled: {
    backgroundColor: "#CBD5E1",
  },
  manualEntrySubmitText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
