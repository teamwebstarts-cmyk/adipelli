import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { CameraView, useCameraPermissions } from "expo-camera";
import {
  AlertTriangle,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  Coffee,
  ImageOff,
  RefreshCw,
  ScanLine,
  Send,
  ShieldCheck,
  Store,
  XCircle,
  Sparkles,
} from "lucide-react-native";

import { streakService } from "../../services";

type ScanResultState = {
  kind: "success" | "error";
  title: string;
  message: string;
  helperText?: string;
  errorType?: string;
};

function getFriendlyScanError(rejectionReason?: string, fallbackMessage?: string) {
  switch (rejectionReason) {
    case "STORE_MISMATCH":
      return {
        errorType: "store",
        title: "Wrong Store",
        message: fallbackMessage || "This receipt is from a different store.",
        helperText: "Make sure you're scanning a receipt from the store you selected.",
      };
    case "DATE_MISMATCH":
      return {
        errorType: "date",
        title: "Wrong Date",
        message: fallbackMessage || "This receipt is from a different day.",
        helperText: "Only today's receipts count toward your streak.",
      };
    case "DATE_NOT_FOUND":
      return {
        errorType: "date",
        title: "Date Not Found",
        message: "We couldn't find the date on this receipt.",
        helperText: "Make sure the full receipt including the printed date is visible in the photo.",
      };
    case "COFFEE_NOT_FOUND":
      return {
        errorType: "coffee",
        title: "No Coffee Found",
        message: "We couldn't find a coffee or tea item on this receipt.",
        helperText: "Make sure your coffee purchase is clearly visible.",
      };
    case "ALREADY_SCANNED_TODAY":
      return {
        errorType: "duplicate",
        title: "Already Scanned",
        message: "You already scanned a receipt for this store today.",
        helperText: "Come back tomorrow to continue your streak!",
      };
    case "DUPLICATE_RECEIPT":
      return {
        errorType: "duplicate",
        title: "Receipt Already Used",
        message: "This receipt has already been used for Coffee Streak.",
        helperText: "Each receipt can only be used once.",
      };
    case "STORE_NOT_PARTNER":
      return {
        errorType: "store",
        title: "Store Not Participating",
        message: "This store isn't part of the Coffee Streak program.",
        helperText: "Look for stores with the Coffee Streak badge.",
      };
    case "LOW_IMAGE_QUALITY":
      return {
        errorType: "image",
        title: "Can't Read Receipt",
        message: "The image is too blurry or unclear.",
        helperText: "Try better lighting and hold your phone steady.",
      };
    case "AI_FAILED":
      return {
        errorType: "image",
        title: "Receipt Unreadable",
        message: "We couldn't process this receipt image.",
        helperText: "Make sure the entire receipt is visible and well-lit.",
      };
    default:
      return {
        errorType: "generic",
        title: "Scan Failed",
        message: fallbackMessage || "Something went wrong.",
        helperText: "Please try again with a clearer photo.",
      };
  }
}

function getErrorIcon(errorType?: string, size = 32) {
  const iconProps = { size, strokeWidth: 2.2 };
  
  switch (errorType) {
    case "store":
      return <Store {...iconProps} color="#DC2626" />;
    case "date":
      return <Calendar {...iconProps} color="#DC2626" />;
    case "coffee":
      return <Coffee {...iconProps} color="#DC2626" />;
    case "image":
      return <ImageOff {...iconProps} color="#DC2626" />;
    case "duplicate":
      return <XCircle {...iconProps} color="#DC2626" />;
    default:
      return <AlertTriangle {...iconProps} color="#DC2626" />;
  }
}

function getTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

// Scanning Animation Component
function ScanningOverlay({ step = 0 }: { step?: number }) {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Scan line animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Rotate animation for sparkles
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const translateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 200],
  });

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.scanningOverlay}>
      <View style={styles.scanningCard}>
        {/* Animated scanning icon */}
        <View style={styles.scanningIconContainer}>
          <Animated.View
            style={[
              styles.scanningPulse,
              { opacity: pulseAnim, transform: [{ scale: pulseAnim.interpolate({
                inputRange: [0.3, 1],
                outputRange: [1, 1.3],
              }) }] },
            ]}
          />
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Sparkles size={48} color="#166534" strokeWidth={1.8} />
          </Animated.View>
        </View>

        {/* Scanning text */}
        <Text style={styles.scanningTitle}>Verifying Receipt</Text>
        
        {/* Progress steps */}
        <View style={styles.scanningSteps}>
          <ScanningStep label="Reading receipt" step={0} currentStep={step} />
          <ScanningStep label="Checking store" step={1} currentStep={step} />
          <ScanningStep label="Validating date" step={2} currentStep={step} />
          <ScanningStep label="Finding coffee" step={3} currentStep={step} />
        </View>

        <Text style={styles.scanningHint}>This usually takes 5-10 seconds</Text>
      </View>
    </View>
  );
}

function ScanningStep({ label, step, currentStep }: { label: string; step: number; currentStep: number }) {
  const isCompleted = step < currentStep;
  const isActive = step === currentStep;
  
  return (
    <View style={styles.scanningStepRow}>
      <View style={[
        styles.scanningStepDot, 
        isActive && styles.scanningStepDotActive,
        isCompleted && styles.scanningStepDotCompleted,
      ]}>
        {isActive && <ActivityIndicator size="small" color="#166534" />}
        {isCompleted && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
      </View>
      <Text style={[
        styles.scanningStepLabel, 
        isActive && styles.scanningStepLabelActive,
        isCompleted && styles.scanningStepLabelCompleted,
      ]}>
        {label}
      </Text>
    </View>
  );
}

export default function ScanReceiptScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const storeId = route?.params?.storeId;
  const storeName = route?.params?.storeName;

  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResultState | null>(null);
  const [processingStep, setProcessingStep] = useState(0);
  const cameraRef = useRef<any>(null);

  // Animate through processing steps
  useEffect(() => {
    if (!uploading) {
      setProcessingStep(0);
      return;
    }
    const interval = setInterval(() => {
      setProcessingStep((prev) => (prev < 3 ? prev + 1 : prev));
    }, 2500);
    return () => clearInterval(interval);
  }, [uploading]);

  const goBackToStreak = () => {
    navigation.replace("coffee-streak", {
      storeId,
      storeName,
      refreshToken: Date.now(),
    });
  };

  const handleCapture = async () => {
    try {
      setScanResult(null);
      const result = await cameraRef.current?.takePictureAsync({
        quality: 0.75,
        skipProcessing: false,
      });
      if (result?.uri) {
        setPhotoUri(result.uri);
      }
    } catch (err: any) {
      Alert.alert("Camera error", err?.message || "Unable to capture receipt.");
    }
  };

  const handleSubmit = async () => {
    if (!photoUri || !storeId) return;

    setUploading(true);
    setScanResult(null);
    try {
      const response = await streakService.scanReceipt(
        storeId,
        {
          uri: photoUri,
          name: `receipt-${Date.now()}.jpg`,
          type: "image/jpeg",
        },
        getTimezone()
      );

      if (response.success) {
        setScanResult({
          kind: "success",
          title: "Receipt Counted!",
          message: response.message,
          helperText: "Your streak has been updated.",
        });
        return;
      }

      const friendly = getFriendlyScanError(response.rejectionReason, response.message);
      setScanResult({
        kind: "error",
        title: friendly.title,
        message: friendly.message,
        helperText: friendly.helperText,
        errorType: friendly.errorType,
      });
    } catch (err: any) {
      const backendReason = err?.response?.data?.rejectionReason;
      const fallbackMessage = err?.response?.data?.message || err?.message;
      const friendly = getFriendlyScanError(backendReason, fallbackMessage);
      setScanResult({
        kind: "error",
        title: friendly.title,
        message: friendly.message,
        helperText: friendly.helperText,
        errorType: friendly.errorType,
      });
    } finally {
      setUploading(false);
    }
  };

  if (permission === null) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <ActivityIndicator size="large" color="#166534" />
        <Text style={styles.loadingText}>Checking camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={styles.permissionHeader}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ChevronLeft size={22} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.permissionHeaderTitle}>Scan Receipt</Text>
          <View style={styles.backButtonPlaceholder} />
        </View>

        <View style={styles.permissionCard}>
          <Camera size={44} color="#166534" strokeWidth={2.1} />
          <Text style={styles.permissionTitle}>Camera access needed</Text>
          <Text style={styles.permissionText}>
            We need access to your camera to capture a coffee receipt for {storeName || "this store"}.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ChevronLeft size={22} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Scan Receipt</Text>
          <Text style={styles.headerSubtitle}>{storeName || "Coffee Streak partner"}</Text>
        </View>
        <View style={styles.backButtonPlaceholder} />
      </View>

      {/* Processing Overlay */}
      {uploading && <ScanningOverlay step={processingStep} />}

      {scanResult ? (
        <View style={styles.resultWrap}>
          <View style={styles.resultCard}>
            {/* Verification Status Header */}
            <View
              style={[
                styles.verificationBadge,
                scanResult.kind === "success"
                  ? styles.verificationBadgeSuccess
                  : styles.verificationBadgeError,
              ]}
            >
              {scanResult.kind === "success" ? (
                <ShieldCheck size={16} color="#166534" strokeWidth={2.3} />
              ) : (
                <AlertTriangle size={16} color="#B45309" strokeWidth={2.3} />
              )}
              <Text
                style={[
                  styles.verificationBadgeText,
                  scanResult.kind === "success"
                    ? styles.verificationBadgeTextSuccess
                    : styles.verificationBadgeTextError,
                ]}
              >
                {scanResult.kind === "success" ? "Verified" : "Needs Attention"}
              </Text>
            </View>

            {/* Main Icon */}
            <View
              style={[
                styles.resultIconWrap,
                scanResult.kind === "success"
                  ? styles.resultIconWrapSuccess
                  : styles.resultIconWrapWarning,
              ]}
            >
              {scanResult.kind === "success" ? (
                <Check size={40} color="#166534" strokeWidth={3} />
              ) : (
                getErrorIcon(scanResult.errorType, 40)
              )}
            </View>

            {/* Title */}
            <Text
              style={[
                styles.resultTitle,
                scanResult.kind === "error" && styles.resultTitleWarning,
              ]}
            >
              {scanResult.kind === "success" ? "Receipt Verified!" : scanResult.title}
            </Text>

            {/* Message */}
            <Text style={styles.resultSubtitle}>
              {scanResult.message}
            </Text>

            {/* Checklist for errors */}
            {scanResult.kind === "error" && scanResult.helperText && (
              <View style={styles.tipCard}>
                <View style={styles.tipHeader}>
                  <Sparkles size={16} color="#166534" strokeWidth={2.2} />
                  <Text style={styles.tipTitle}>Quick Tip</Text>
                </View>
                <Text style={styles.tipText}>{scanResult.helperText}</Text>
              </View>
            )}

            {/* Success celebration */}
            {scanResult.kind === "success" && (
              <View style={styles.successCard}>
                <Coffee size={20} color="#166534" strokeWidth={2.2} />
                <Text style={styles.successCardText}>
                  Your streak progress has been updated!
                </Text>
              </View>
            )}

            {/* Actions */}
            <View style={styles.resultActions}>
              {scanResult.kind === "error" && (
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => {
                    setScanResult(null);
                    setPhotoUri(null);
                  }}
                >
                  <RefreshCw size={20} color="#FFFFFF" strokeWidth={2.3} />
                  <Text style={styles.retryButtonText}>Take New Photo</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[
                  styles.resultPrimaryButton,
                  scanResult.kind === "success"
                    ? styles.resultPrimaryButtonSuccess
                    : styles.resultPrimaryButtonOutline,
                ]}
                onPress={goBackToStreak}
              >
                <Text
                  style={[
                    styles.resultPrimaryButtonText,
                    scanResult.kind === "error" && styles.resultPrimaryButtonTextOutline,
                  ]}
                >
                  {scanResult.kind === "success" ? "View My Streak" : "Back to Streak"}
                </Text>
              </TouchableOpacity>

              {scanResult.kind === "success" && (
                <TouchableOpacity
                  style={styles.scanAnotherButton}
                  onPress={() => {
                    setScanResult(null);
                    setPhotoUri(null);
                  }}
                >
                  <Text style={styles.scanAnotherText}>Scan Another Receipt</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      ) : photoUri && !uploading ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="cover" />
          <View style={styles.previewInfoCard}>
            <Text style={styles.previewTitle}>Receipt ready</Text>
            <Text style={styles.previewText}>
              Make sure the store name, date, and coffee item are visible before uploading.
            </Text>
          </View>
          <View style={styles.previewActions}>
            <TouchableOpacity
              style={[styles.secondaryButton, uploading && styles.buttonDisabled]}
              disabled={uploading}
              onPress={() => setPhotoUri(null)}
            >
              <RefreshCw size={18} color="#166534" strokeWidth={2.3} />
              <Text style={styles.secondaryButtonText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryButton, uploading && styles.buttonDisabled]}
              disabled={uploading}
              onPress={handleSubmit}
            >
              {uploading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Send size={18} color="#FFFFFF" strokeWidth={2.3} />
                  <Text style={styles.primaryButtonText}>Upload Receipt</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.cameraWrap}>
          <CameraView ref={cameraRef} style={styles.camera} facing="back" />
          <View style={styles.overlay}>
            <View style={styles.scanHintCard}>
              <Text style={styles.scanHintTitle}>Center the full receipt</Text>
              <Text style={styles.scanHintText}>
                Keep the merchant name and purchase date clear inside the frame.
              </Text>
            </View>

            <View style={styles.scanFrame}>
              <View style={[styles.corner, styles.cornerTopLeft]} />
              <View style={[styles.corner, styles.cornerTopRight]} />
              <View style={[styles.corner, styles.cornerBottomLeft]} />
              <View style={[styles.corner, styles.cornerBottomRight]} />
            </View>

            <TouchableOpacity style={styles.captureButton} onPress={handleCapture}>
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#03120A",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },
  loadingText: {
    marginTop: 12,
    color: "#475569",
    fontSize: 15,
    fontWeight: "600",
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  permissionHeader: {
    backgroundColor: "#166534",
    paddingTop: 54,
    paddingBottom: 18,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
    paddingTop: 54,
    paddingBottom: 18,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  backButtonPlaceholder: {
    width: 42,
    height: 42,
  },
  headerTextWrap: {
    flex: 1,
    marginHorizontal: 14,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
  },
  headerSubtitle: {
    marginTop: 4,
    color: "rgba(255,255,255,0.85)",
    fontSize: 14,
    fontWeight: "500",
  },
  permissionHeaderTitle: {
    flex: 1,
    textAlign: "center",
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    marginHorizontal: 14,
  },
  permissionCard: {
    margin: 20,
    marginTop: 28,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#DCFCE7",
    padding: 24,
    alignItems: "center",
  },
  permissionTitle: {
    marginTop: 16,
    color: "#0F172A",
    fontSize: 20,
    fontWeight: "800",
  },
  permissionText: {
    marginTop: 10,
    color: "#475569",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  permissionButton: {
    marginTop: 20,
    backgroundColor: "#166534",
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  permissionButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  cameraWrap: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "space-between",
    paddingTop: 132,
    paddingBottom: 44,
    paddingHorizontal: 24,
  },
  scanHintCard: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 340,
    backgroundColor: "rgba(3,18,10,0.62)",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  scanHintTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  scanHintText: {
    marginTop: 8,
    color: "rgba(255,255,255,0.82)",
    fontSize: 14,
    lineHeight: 20,
  },
  scanFrame: {
    alignSelf: "center",
    width: "90%",
    maxWidth: 360,
    aspectRatio: 0.72,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  corner: {
    position: "absolute",
    width: 34,
    height: 34,
    borderColor: "#FFFFFF",
  },
  cornerTopLeft: {
    top: -1,
    left: -1,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 24,
  },
  cornerTopRight: {
    top: -1,
    right: -1,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 24,
  },
  cornerBottomLeft: {
    bottom: -1,
    left: -1,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 24,
  },
  cornerBottomRight: {
    bottom: -1,
    right: -1,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 24,
  },
  captureButton: {
    alignSelf: "center",
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    borderColor: "rgba(255,255,255,0.92)",
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  captureButtonInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#FFFFFF",
  },
  previewWrap: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingTop: 118,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  previewImage: {
    flex: 1,
    borderRadius: 28,
    backgroundColor: "#CBD5E1",
  },
  previewInfoCard: {
    marginTop: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#DCFCE7",
    padding: 16,
  },
  previewTitle: {
    color: "#0F172A",
    fontSize: 17,
    fontWeight: "800",
  },
  previewText: {
    marginTop: 8,
    color: "#475569",
    fontSize: 14,
    lineHeight: 21,
  },
  previewActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    backgroundColor: "#ECFDF5",
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    marginLeft: 8,
    color: "#166534",
    fontSize: 15,
    fontWeight: "800",
  },
  primaryButton: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: "#166534",
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    marginLeft: 8,
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  resultWrap: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingTop: 118,
    paddingHorizontal: 16,
    paddingBottom: 24,
    justifyContent: "center",
  },
  resultCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    shadowColor: "#0F172A",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 4,
  },
  resultIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  resultIconWrapSuccess: {
    backgroundColor: "#DCFCE7",
    borderWidth: 4,
    borderColor: "#86EFAC",
  },
  resultTitle: {
    color: "#166534",
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  resultActions: {
    width: "100%",
    gap: 12,
    marginTop: 20,
  },
  retryButton: {
    width: "100%",
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F97316",
  },
  retryButtonText: {
    marginLeft: 8,
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  resultPrimaryButton: {
    width: "100%",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  resultPrimaryButtonSuccess: {
    backgroundColor: "#166534",
  },
  resultPrimaryButtonOutline: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#CBD5E1",
  },
  resultPrimaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  resultPrimaryButtonTextOutline: {
    color: "#475569",
  },
  scanAnotherButton: {
    paddingVertical: 12,
    alignItems: "center",
  },
  scanAnotherText: {
    color: "#166534",
    fontSize: 15,
    fontWeight: "700",
  },
  // Scanning Overlay Styles
  scanningOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(248, 250, 252, 0.97)",
    zIndex: 100,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  scanningCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 28,
    alignItems: "center",
    shadowColor: "#0F172A",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 32,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  scanningIconContainer: {
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  scanningPulse: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#DCFCE7",
  },
  scanningTitle: {
    color: "#0F172A",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 24,
  },
  scanningSteps: {
    width: "100%",
    gap: 16,
    marginBottom: 24,
  },
  scanningStepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  scanningStepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    borderWidth: 2,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  scanningStepDotActive: {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC",
  },
  scanningStepDotCompleted: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  scanningStepLabel: {
    color: "#94A3B8",
    fontSize: 15,
    fontWeight: "600",
  },
  scanningStepLabelActive: {
    color: "#166534",
    fontWeight: "700",
  },
  scanningStepLabelCompleted: {
    color: "#166534",
    fontWeight: "600",
  },
  scanningHint: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "500",
  },
  // Verification Badge Styles
  verificationBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginBottom: 20,
    gap: 6,
  },
  verificationBadgeSuccess: {
    backgroundColor: "#DCFCE7",
  },
  verificationBadgeError: {
    backgroundColor: "#FEF3C7",
  },
  verificationBadgeText: {
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  verificationBadgeTextSuccess: {
    color: "#166534",
  },
  verificationBadgeTextError: {
    color: "#B45309",
  },
  resultIconWrapWarning: {
    backgroundColor: "#FEF3C7",
    borderWidth: 3,
    borderColor: "#FCD34D",
  },
  resultTitleWarning: {
    color: "#B45309",
  },
  resultSubtitle: {
    color: "#475569",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  tipCard: {
    width: "100%",
    backgroundColor: "#F0FDF4",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  tipHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  tipTitle: {
    color: "#166534",
    fontSize: 14,
    fontWeight: "800",
  },
  tipText: {
    color: "#166534",
    fontSize: 14,
    lineHeight: 20,
  },
  successCard: {
    width: "100%",
    backgroundColor: "#DCFCE7",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  successCardText: {
    flex: 1,
    color: "#166534",
    fontSize: 15,
    fontWeight: "600",
  },
});
