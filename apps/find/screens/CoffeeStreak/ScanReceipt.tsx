import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Camera, ChevronLeft, RefreshCw, Send } from "lucide-react-native";

import { streakService } from "../../services";

function getTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export default function ScanReceiptScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const storeId = route?.params?.storeId;
  const storeName = route?.params?.storeName;

  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const cameraRef = useRef<any>(null);

  const goBackToStreak = () => {
    navigation.replace("coffee-streak", {
      storeId,
      storeName,
      refreshToken: Date.now(),
    });
  };

  const handleCapture = async () => {
    try {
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
        Alert.alert("Receipt counted", response.message, [
          { text: "Back to Streak", onPress: goBackToStreak },
        ]);
        return;
      }

      Alert.alert("Receipt not counted", response.message, [
        { text: "Retake", onPress: () => setPhotoUri(null) },
        { text: "Back to Streak", onPress: goBackToStreak },
      ]);
    } catch (err: any) {
      Alert.alert(
        "Upload failed",
        err?.response?.data?.message || err?.message || "Unable to upload your receipt right now."
      );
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

      {photoUri ? (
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
});
