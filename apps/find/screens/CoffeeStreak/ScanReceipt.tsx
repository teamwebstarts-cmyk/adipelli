import React, { useState, useRef } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
  ActivityIndicator, DeviceEventEmitter, Platform,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowLeft, Camera, CheckCircle, XCircle, AlertTriangle } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import * as ImageManipulator from "expo-image-manipulator";
import { colors } from "../../theme/colors";
import { streakService } from "../../services/streak";

type UIState = "tips" | "camera" | "processing" | "success" | "failure";

interface ScanResultData {
  success: boolean;
  message: string;
  streakDay?: number;
  totalDays?: number;
  streakCompleted?: boolean;
  rejectionReason?: string;
  flaggedForReview?: boolean;
}

export default function ScanReceiptScreen() {
  const navigation = useNavigation<any>();
  const [permission, requestPermission] = useCameraPermissions();
  const [uiState, setUiState] = useState<UIState>("tips");
  const [result, setResult] = useState<ScanResultData | null>(null);
  const cameraRef = useRef<any>(null);

  const openCamera = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert("Camera Permission", "Camera access is needed to scan receipts.");
        return;
      }
    }
    setUiState("camera");
  };

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });

      // Pre-process: resize and compress
      const manipulated = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 1600 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );

      setUiState("processing");

      const formData = new FormData();
      formData.append("receipt", {
        uri: manipulated.uri,
        type: "image/jpeg",
        name: "receipt.jpg",
      } as any);
      formData.append("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone);
      formData.append("platform", Platform.OS);
      formData.append("appVersion", "1.0.0");

      const scanResult = await streakService.scanReceipt(formData);
      setResult(scanResult);
      setUiState(scanResult.success ? "success" : "failure");

      if (scanResult.success) {
        DeviceEventEmitter.emit("streak_updated");
      }
    } catch (err: any) {
      console.error("[ScanReceipt] Error:", err);
      setResult({ success: false, message: "Something went wrong. Please try again." });
      setUiState("failure");
    }
  };

  const getFailureMessage = (): string => {
    if (!result) return "";
    switch (result.rejectionReason) {
      case "ALREADY_SCANNED_TODAY":
        return "You already scanned a receipt today.\nCome back tomorrow to keep your streak!";
      case "DUPLICATE_RECEIPT":
        return "This receipt has already been used.\nEach receipt can only be scanned once.";
      case "STORE_NOT_PARTNER":
        return "This store isn't in the program yet.";
      case "DATE_MISMATCH":
        return "This receipt is from a different day.\nOnly today's receipts count.";
      case "COFFEE_NOT_FOUND":
        return "We couldn't find a coffee item here.\nMake sure your coffee is on the receipt.";
      default:
        return result.message || "Could not process the receipt.";
    }
  };

  // Tips screen
  if (uiState === "tips") {
    return (
      <View style={s.container}>
        <LinearGradient colors={[colors.primary, colors.primaryDark]} style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <ArrowLeft size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Scan Receipt</Text>
        </LinearGradient>
        <View style={s.tipsContent}>
          <Camera size={48} color={colors.primary} style={{ alignSelf: "center", marginBottom: 16 }} />
          <Text style={s.tipsTitle}>Tips for a good scan</Text>
          <Text style={s.tip}>• Place receipt on a flat surface</Text>
          <Text style={s.tip}>• Make sure the full receipt is visible</Text>
          <Text style={s.tip}>• Good lighting, no shadows</Text>
          <Text style={s.tip}>• Include the store name and items</Text>
          <TouchableOpacity style={s.primaryBtn} onPress={openCamera} activeOpacity={0.8}>
            <Camera size={18} color="#fff" />
            <Text style={s.primaryBtnText}> Open Camera</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Camera view
  if (uiState === "camera") {
    return (
      <View style={s.cameraContainer}>
        <CameraView ref={cameraRef} style={s.camera} facing="back">
          <View style={s.cameraOverlay}>
            <TouchableOpacity onPress={() => setUiState("tips")} style={s.cameraBack}>
              <ArrowLeft size={22} color="#fff" />
            </TouchableOpacity>
            <Text style={s.cameraHint}>Position receipt within the frame</Text>
            <View style={s.frameGuide} />
          </View>
        </CameraView>
        <TouchableOpacity style={s.captureBtn} onPress={takePhoto} activeOpacity={0.7}>
          <View style={s.captureBtnInner} />
        </TouchableOpacity>
      </View>
    );
  }

  // Processing
  if (uiState === "processing") {
    return (
      <View style={[s.container, s.centerContent]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.processingText}>Analyzing your receipt...</Text>
        <Text style={s.processingSubtext}>This may take a few seconds</Text>
      </View>
    );
  }

  // Success
  if (uiState === "success" && result) {
    return (
      <View style={[s.container, s.centerContent]}>
        <CheckCircle size={64} color="#16a34a" />
        <Text style={s.resultTitle}>
          {result.streakCompleted ? "🎉 Streak Complete!" : `Day ${result.streakDay} of ${result.totalDays}`}
        </Text>
        <Text style={s.resultMessage}>{result.message}</Text>
        {result.flaggedForReview && (
          <View style={s.flagBanner}>
            <AlertTriangle size={16} color="#92400e" />
            <Text style={s.flagText}> Your receipt is under review. We'll notify you in a few hours.</Text>
          </View>
        )}
        <TouchableOpacity style={s.primaryBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Text style={s.primaryBtnText}>Continue</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Failure
  return (
    <View style={[s.container, s.centerContent]}>
      <XCircle size={64} color="#dc2626" />
      <Text style={s.resultTitle}>Scan Failed</Text>
      <Text style={s.resultMessage}>{getFailureMessage()}</Text>
      <TouchableOpacity style={s.primaryBtn} onPress={() => setUiState("tips")} activeOpacity={0.8}>
        <Text style={s.primaryBtnText}>Try Again</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.secondaryBtn} onPress={() => navigation.goBack()}>
        <Text style={s.secondaryBtnText}>Go Back</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  centerContent: { justifyContent: "center", alignItems: "center", paddingHorizontal: 32 },
  header: { flexDirection: "row", alignItems: "center", paddingTop: 48, paddingBottom: 16, paddingHorizontal: 16 },
  backBtn: { marginRight: 12 },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  tipsContent: { flex: 1, justifyContent: "center", paddingHorizontal: 32 },
  tipsTitle: { fontSize: 20, fontWeight: "700", color: "#111", textAlign: "center", marginBottom: 16 },
  tip: { fontSize: 14, color: "#374151", marginBottom: 8 },
  primaryBtn: {
    backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 14, marginTop: 24,
    flexDirection: "row", justifyContent: "center", alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  secondaryBtn: { marginTop: 12, paddingVertical: 10 },
  secondaryBtnText: { color: "#6b7280", fontSize: 14, fontWeight: "600" },
  cameraContainer: { flex: 1, backgroundColor: "#000" },
  camera: { flex: 1 },
  cameraOverlay: { flex: 1, justifyContent: "space-between", padding: 20 },
  cameraBack: { marginTop: 28 },
  cameraHint: { color: "#fff", fontSize: 14, textAlign: "center", fontWeight: "600" },
  frameGuide: {
    alignSelf: "center", width: "85%", height: "50%",
    borderWidth: 2, borderColor: "rgba(255,255,255,0.5)", borderRadius: 12, borderStyle: "dashed",
  },
  captureBtn: {
    position: "absolute", bottom: 40, alignSelf: "center",
    width: 72, height: 72, borderRadius: 36, backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center", alignItems: "center",
  },
  captureBtnInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#fff" },
  processingText: { fontSize: 18, fontWeight: "700", color: "#111", marginTop: 16 },
  processingSubtext: { fontSize: 13, color: "#9ca3af", marginTop: 4 },
  resultTitle: { fontSize: 22, fontWeight: "700", color: "#111", marginTop: 16, textAlign: "center" },
  resultMessage: { fontSize: 14, color: "#6b7280", marginTop: 8, textAlign: "center", lineHeight: 20 },
  flagBanner: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#fef3c7", borderRadius: 10,
    padding: 12, marginTop: 16, borderWidth: 1, borderColor: "#fde68a",
  },
  flagText: { fontSize: 12, color: "#92400e", flex: 1 },
});
