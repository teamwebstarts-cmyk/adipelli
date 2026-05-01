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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { ScanLine, Camera, Images, X, ChevronRight, Package, RefreshCw } from "lucide-react-native";
import { purchaseService } from "../../services";
import { getUserFriendlyErrorMessage } from "../../utils/errorHandler";

type Step = "pick" | "preview" | "processing" | "done";

type PickedAsset = {
  uri: string;
  base64: string;
  mimeType: string;
};

const BRAND = "#166534";
const BRAND_LIGHT = "#15803d";
const PAGE_BG = "#F8FAFC";

export type ReceiptScanModalProps = {
  visible: boolean;
  storeId: string | undefined;
  onClose: () => void;
  onCompleted: () => void;
};

export function ReceiptScanModal({ visible, storeId, onClose, onCompleted }: ReceiptScanModalProps) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>("pick");
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState<{
    linesParsed: number;
    matchedCatalog: number;
    inventoryAdded: number;
    inventoryUpdated: number;
    manualOnly: number;
    receiptOutcome?: 'created' | 'replaced' | 'merged';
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

  const bottomPad = Math.max(insets.bottom + 20, 28);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={handleClose}>
      <View style={styles.safe}>
        <StatusBar barStyle="light-content" />
        <View style={styles.heroWrap}>
          <LinearGradient
            colors={[BRAND_LIGHT, BRAND, "#14532D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: insets.top + 12 }]}
          >
            <View style={styles.heroGlow} pointerEvents="none" />
            <View style={styles.heroRow}>
              <View style={styles.heroTitleBlock}>
                <View style={styles.heroIconWrap}>
                  <ScanLine color="#fff" size={24} strokeWidth={2.2} />
                </View>
                <View style={styles.heroTextCol}>
                  <Text style={styles.heroTitle}>Receipt scan</Text>
                  <Text style={styles.heroSubtitle}>Read line items · update stock · save to history</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={handleClose}
                style={styles.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <X color="#fff" size={22} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        <ScrollView
          style={styles.body}
          contentContainerStyle={[styles.bodyContent, { paddingBottom: bottomPad }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <View style={styles.errorBanner}>
              <View style={styles.errorIconWrap}>
                <Ionicons name="alert-circle" size={22} color="#B45309" />
              </View>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {step === "pick" && (
            <>
              <View style={styles.introCard}>
                <Text style={styles.introEyebrow}>How it works</Text>
                <Text style={styles.introTitle}>Clear photo, best results</Text>
                <Text style={styles.lead}>
                  We read your receipt, match products to your catalog when possible, and record the purchase. Blurry or dark
                  photos may fail.
                </Text>
              </View>

              <Text style={styles.actionsHeading}>Add image</Text>

              <TouchableOpacity style={styles.optionCard} onPress={pickFromLibrary} activeOpacity={0.88}>
                <View style={[styles.optionIconCircle, styles.optionIconLib]}>
                  <Images color={BRAND} size={22} strokeWidth={2.2} />
                </View>
                <View style={styles.optionTextCol}>
                  <Text style={styles.optionTitle}>Choose from library</Text>
                  <Text style={styles.optionSub}>Pick an existing photo of your receipt</Text>
                </View>
                <ChevronRight color="#94A3B8" size={22} strokeWidth={2.2} />
              </TouchableOpacity>

              <TouchableOpacity style={styles.optionCard} onPress={pickFromCamera} activeOpacity={0.88}>
                <View style={[styles.optionIconCircle, styles.optionIconCam]}>
                  <Camera color={BRAND} size={22} strokeWidth={2.2} />
                </View>
                <View style={styles.optionTextCol}>
                  <Text style={styles.optionTitle}>Take a photo</Text>
                  <Text style={styles.optionSub}>Use the camera for a new receipt</Text>
                </View>
                <ChevronRight color="#94A3B8" size={22} strokeWidth={2.2} />
              </TouchableOpacity>
            </>
          )}

          {step === "preview" && asset && (
            <>
              <View style={styles.previewHeader}>
                <Text style={styles.previewEyebrow}>Review</Text>
                <Text style={styles.previewTitle}>Confirm receipt</Text>
                <Text style={styles.previewHint}>Check that text is readable before extracting.</Text>
              </View>
              <View style={styles.previewFrame}>
                <Image source={{ uri: asset.uri }} style={styles.preview} resizeMode="contain" />
              </View>
              <View style={styles.previewActions}>
                <TouchableOpacity
                  style={styles.ghostBtn}
                  onPress={() => {
                    setAsset(null);
                    setStep("pick");
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.ghostLabel}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtnFlat} onPress={processReceipt} activeOpacity={0.9}>
                  <Text style={styles.primaryLabelFlat}>Extract items</Text>
                  <Ionicons name="document-text-outline" size={18} color="#fff" />
                </TouchableOpacity>
              </View>
            </>
          )}

          {step === "processing" && (
            <View style={styles.processingCard}>
              <View style={styles.processingRing}>
                <ActivityIndicator size="large" color={BRAND} />
              </View>
              <Text style={styles.processingText}>Reading receipt…</Text>
              <Text style={styles.processingHint}>This can take up to a minute. Keep the app open.</Text>
            </View>
          )}

          {step === "done" && resultSummary && (
            <>
              <View style={styles.successCard}>
                <View style={styles.successAccent} />
                <View style={styles.successIconWrap}>
                  <Ionicons name="checkmark-circle" size={40} color="#16a34a" />
                </View>
                <Text style={styles.successTitle}>
                  {resultSummary.receiptOutcome === 'merged'
                    ? 'Purchase updated (same supplier)'
                    : resultSummary.receiptOutcome === 'replaced'
                      ? 'Purchase refreshed'
                      : 'Purchase saved'}
                </Text>
                <Text style={styles.successBody}>
                  {resultSummary.receiptOutcome === 'merged' ?
                    `Items were merged into your existing slip for this supplier (same warehouse name match). Matching products had quantities combined; new lines were added. `
                  : resultSummary.receiptOutcome === 'replaced' ?
                    `This scan matched an already-imported receipt (same line items & totals fingerprint). Lines and totals were replaced with what we read here. `
                  : null}
                  {resultSummary.linesParsed} line{resultSummary.linesParsed === 1 ? '' : 's'} from this scan.{' '}
                  {resultSummary.matchedCatalog} matched your catalog
                  {resultSummary.manualOnly > 0
                    ? `; ${resultSummary.manualOnly} saved as name/price only (not in catalog).`
                    : '.'}
                </Text>
                <View style={styles.statGrid}>
                  <View style={styles.statCell}>
                    <View style={styles.statIconRow}>
                      <Package size={16} color={BRAND} strokeWidth={2.2} />
                    </View>
                    <Text style={styles.statVal}>{resultSummary.inventoryAdded}</Text>
                    <Text style={styles.statLbl}>New in inventory</Text>
                  </View>
                  <View style={styles.statCell}>
                    <View style={styles.statIconRow}>
                      <RefreshCw size={16} color={BRAND} strokeWidth={2.2} />
                    </View>
                    <Text style={styles.statVal}>{resultSummary.inventoryUpdated}</Text>
                    <Text style={styles.statLbl}>Stock increased</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity style={styles.primaryBtn} onPress={finishDone} activeOpacity={0.9}>
                <LinearGradient colors={[BRAND_LIGHT, BRAND]} style={styles.primaryGradient}>
                  <Text style={styles.primaryLabel}>Done</Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PAGE_BG },
  heroWrap: {
    overflow: "hidden",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    ...Platform.select({
      ios: {
        shadowColor: BRAND,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
      },
      android: { elevation: 8 },
    }),
  },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 20,
  },
  heroGlow: {
    position: "absolute",
    top: -60,
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  heroRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  heroTitleBlock: { flexDirection: "row", alignItems: "flex-start", gap: 14, flex: 1, paddingRight: 8 },
  heroTextCol: { flex: 1, minWidth: 0 },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  heroTitle: { fontSize: 22, fontWeight: "800", color: "#fff", letterSpacing: -0.5 },
  heroSubtitle: { fontSize: 13, color: "rgba(255,255,255,0.92)", marginTop: 6, lineHeight: 18 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  body: { flex: 1 },
  bodyContent: { padding: 20 },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#FFFBEB",
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.35)",
  },
  errorIconWrap: { marginTop: 1 },
  errorText: { flex: 1, color: "#92400E", fontSize: 14, lineHeight: 21, fontWeight: "500" },
  introCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 18,
    marginBottom: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#E2E8F0",
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
      },
      android: { elevation: 2 },
    }),
  },
  introEyebrow: {
    fontSize: 11,
    fontWeight: "800",
    color: BRAND,
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  introTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A", marginBottom: 10, letterSpacing: -0.3 },
  lead: {
    fontSize: 14,
    lineHeight: 21,
    color: "#475569",
  },
  actionsHeading: {
    fontSize: 12,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 10,
    textTransform: "uppercase",
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 14,
    minHeight: 72,
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: { elevation: 1 },
    }),
  },
  optionIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  optionIconLib: { backgroundColor: "#ECFDF5" },
  optionIconCam: { backgroundColor: "#EFF6FF" },
  optionTextCol: { flex: 1, minWidth: 0 },
  optionTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A", marginBottom: 6 },
  optionSub: { fontSize: 13, color: "#64748B", lineHeight: 18 },
  previewHeader: { marginBottom: 14 },
  previewEyebrow: {
    fontSize: 11,
    fontWeight: "800",
    color: BRAND,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  previewTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A", marginBottom: 6 },
  previewHint: { fontSize: 14, color: "#64748B", lineHeight: 20 },
  previewFrame: {
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    marginBottom: 18,
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
      },
      android: { elevation: 4 },
    }),
  },
  preview: {
    width: "100%",
    height: 300,
    backgroundColor: "#F1F5F9",
  },
  previewActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  ghostBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  ghostLabel: { fontSize: 15, fontWeight: "700", color: "#334155" },
  primaryBtnFlat: {
    flex: 1.35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: BRAND,
    minHeight: 52,
  },
  primaryLabelFlat: { color: "#fff", fontSize: 15, fontWeight: "800" },
  processingCard: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingVertical: 40,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 8,
  },
  processingRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#ECFDF5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  processingText: { fontSize: 17, fontWeight: "800", color: "#0F172A", textAlign: "center" },
  processingHint: { fontSize: 14, color: "#64748B", textAlign: "center", marginTop: 10, lineHeight: 20 },
  primaryBtn: { borderRadius: 16, overflow: "hidden", marginTop: 4 },
  primaryGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 24,
    minHeight: 54,
  },
  primaryLabel: { color: "#fff", fontSize: 16, fontWeight: "800" },
  successCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 22,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    position: "relative",
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.07,
        shadowRadius: 14,
      },
      android: { elevation: 3 },
    }),
  },
  successAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: BRAND,
  },
  successIconWrap: { alignItems: "center", marginBottom: 8, marginTop: 4 },
  successTitle: { fontSize: 21, fontWeight: "800", color: "#0F172A", textAlign: "center", marginBottom: 10 },
  successBody: { fontSize: 15, lineHeight: 22, color: "#64748B", textAlign: "center", marginBottom: 22 },
  statGrid: { flexDirection: "row", gap: 12 },
  statCell: {
    flex: 1,
    backgroundColor: "#F0FDF4",
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  statIconRow: { marginBottom: 6 },
  statVal: { fontSize: 24, fontWeight: "800", color: BRAND },
  statLbl: { fontSize: 12, color: "#64748B", marginTop: 4, textAlign: "center", fontWeight: "600" },
});
