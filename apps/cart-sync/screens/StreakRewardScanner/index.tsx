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
  Dimensions,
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
import { streakService } from "../../services";
import type { RedeemBarcodeResult } from "../../services/streak";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const isSmallScreen = SCREEN_WIDTH < 375;

export default function StreakRewardScannerScreen() {
  const navigation = useNavigation<any>();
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
      <View style={styles.container}>
        {renderHeader()}
        <View style={styles.centerWrap}>
          <Text style={styles.permissionLoadingText}>Requesting camera access...</Text>
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        {renderHeader()}
        <View style={styles.permissionWrap}>
          <View style={styles.permissionCard}>
            <View style={styles.permissionIconWrap}>
              <CameraIcon size={48} color="#7C3AED" strokeWidth={1.5} />
            </View>
            <Text style={styles.permissionTitle}>Camera access required</Text>
            <Text style={styles.permissionSubtext}>
              Camera permission is needed to scan customer reward barcodes.
            </Text>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestCameraPermission}
              activeOpacity={0.8}
            >
              <CameraIcon size={20} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.permissionButtonText}>Allow Camera Access</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      {renderHeader()}

      {/* Instruction strip */}
      <View style={styles.instructionStrip}>
        <Coffee size={13} color="#7C3AED" strokeWidth={2.5} />
        <Text style={styles.instructionStripText}>
          Point the camera at the barcode on the customer's phone screen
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
              <Coffee size={28} color="#7C3AED" strokeWidth={2} />
              <Text style={styles.loadingText}>Verifying reward…</Text>
            </View>
          </View>
        )}
      </View>

      {/* Bottom bar */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.manualButton}
          onPress={() => setShowManualEntryModal(true)}
          disabled={scanned && !showResultModal}
        >
          <Text style={styles.manualButtonText}>Enter Code Manually</Text>
        </TouchableOpacity>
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
          <View style={styles.modalOverlay}>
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
                  activeOpacity={0.82}
                >
                  <Text style={styles.resultActionButtonText}>
                    {result?.success ? "Scan Another" : "Try Again"}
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
            style={styles.modalOverlay}
            keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
          >
            <TouchableOpacity
              style={styles.modalOverlay}
              activeOpacity={1}
              onPress={() => setShowManualEntryModal(false)}
            >
              <TouchableOpacity activeOpacity={1}>
                <View style={styles.manualEntryModal}>
                  <Text style={styles.manualEntryTitle}>Enter Reward Code</Text>
                  <Text style={styles.manualEntrySubtitle}>
                    Type the 12-character code shown on the customer's screen below the barcode
                  </Text>
                  <TextInput
                    style={styles.manualEntryInput}
                    value={manualCode}
                    onChangeText={setManualCode}
                    placeholder="e.g. A3K8M2N7P4Q1"
                    placeholderTextColor="#9CA3AF"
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
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },

  /* Header */
  header: {
    backgroundColor: "#7C3AED",
    paddingTop: Platform.OS === "android" ? 10 : 0,
    paddingBottom: isSmallScreen ? 16 : 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: "#7C3AED",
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
    width: isSmallScreen ? 44 : 50,
    height: isSmallScreen ? 44 : 50,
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
    width: isSmallScreen ? 44 : 50,
  },

  /* Instruction strip */
  instructionStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F5F3FF",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EDE9FE",
  },
  instructionStripText: {
    flex: 1,
    fontSize: 12,
    color: "#5B21B6",
    fontWeight: "600",
    lineHeight: 17,
  },

  /* Camera */
  cameraContainer: {
    flex: 1,
    position: "relative",
    minHeight: 300,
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
    borderColor: "#A78BFA",
  },
  cornerTopLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  cornerTopRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  cornerBottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  cornerBottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },

  /* Loading overlay */
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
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
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
  },

  /* Bottom bar */
  bottomContainer: {
    padding: 16,
    paddingBottom: 34,
    backgroundColor: "#000000",
  },
  manualButton: {
    backgroundColor: "#374151",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  manualButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  /* Permission */
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  permissionLoadingText: {
    fontSize: 14,
    color: "#9CA3AF",
  },
  permissionWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#F9FAFB",
  },
  permissionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: "#EDE9FE",
    shadowColor: "#7C3AED",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    width: "100%",
  },
  permissionIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "#F5F3FF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#EDE9FE",
  },
  permissionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#111827",
    textAlign: "center",
  },
  permissionSubtext: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 19,
    fontWeight: "500",
  },
  permissionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#7C3AED",
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 14,
  },
  permissionButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  /* Modal shared */
  modalOverlayWrapper: {
    flex: 1,
    width: "100%",
  },
  modalOverlayBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 16,
    paddingBottom: 34,
  },

  /* Result Modal */
  resultModal: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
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
    color: "#374151",
    lineHeight: 20,
    textAlign: "center",
    fontWeight: "500",
    marginBottom: 20,
  },
  resultActionButton: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  resultActionButtonSuccess: {
    backgroundColor: "#7C3AED",
  },
  resultActionButtonError: {
    backgroundColor: "#374151",
  },
  resultActionButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },

  /* Manual Entry Modal */
  manualEntryModal: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 24,
    gap: 12,
    width: SCREEN_WIDTH - 48,
    alignSelf: "center",
    marginTop: "auto",
    marginBottom: "auto",
  },
  manualEntryTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
    textAlign: "center",
  },
  manualEntrySubtitle: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 18,
    fontWeight: "500",
  },
  manualEntryInput: {
    backgroundColor: "#F3F4F6",
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    color: "#111827",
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
    backgroundColor: "#F3F4F6",
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  manualEntryCancelText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
  },
  manualEntrySubmitButton: {
    flex: 1,
    backgroundColor: "#7C3AED",
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  manualEntrySubmitButtonDisabled: {
    backgroundColor: "#D1D5DB",
  },
  manualEntrySubmitText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
