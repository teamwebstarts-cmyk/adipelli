import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  StyleSheet,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { PickedFile, pickMultipleImages } from "../../utils/imagePickerHelper";
import { adCampaignService, uploadService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { X } from "lucide-react-native";

type Mode = "upload" | "generate" | "update";

const clampDateOrder = (startAt: Date, endAt: Date) => {
  if (endAt.getTime() <= startAt.getTime()) {
    const next = new Date(startAt.getTime() + 60 * 60 * 1000); // +1 hour fallback
    return next;
  }
  return endAt;
};

export default function StoreAdCreatorScreen() {
  const navigation = useNavigation();
  const { store, user } = useAuth();

  const [mode, setMode] = useState<Mode>("upload");

  // Upload flow
  const [pickedFiles, setPickedFiles] = useState<PickedFile[]>([]);
  const [uploadedImageUrls, setUploadedImageUrls] = useState<string[]>([]);

  // AI flows
  const [prompt, setPrompt] = useState<string>("");
  const [isBusy, setIsBusy] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [sampleCount, setSampleCount] = useState<number>(3);
  const [aspectRatio, setAspectRatio] = useState<string>("3:4");

  // Ad details
  const [adTitle, setAdTitle] = useState<string>("");
  const [adDescription, setAdDescription] = useState<string>("");
  const [startAt, setStartAt] = useState<Date>(new Date());
  const [endAt, setEndAt] = useState<Date>(() => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const effectiveImages = useMemo(() => {
    if (mode === "upload") return imageUrls.length ? imageUrls : uploadedImageUrls;
    return imageUrls;
  }, [mode, imageUrls, uploadedImageUrls]);

  const canCreate = !!store?._id && !!user?._id && effectiveImages.length > 0 && !!startAt && !!endAt;

  const removePreviewImage = (index: number) => {
    if (mode === "upload") {
      if (imageUrls.length > 0) {
        setImageUrls((prev) => prev.filter((_, i) => i !== index));
      } else {
        setUploadedImageUrls((prev) => prev.filter((_, i) => i !== index));
      }
      return;
    }
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const onPickUpload = async () => {
    const files = await pickMultipleImages(10);
    if (!files.length) return;
    setPickedFiles(files);
    setUploadedImageUrls([]);
    setImageUrls([]);
  };

  const runUploadDirect = async () => {
    if (!pickedFiles.length) {
      Alert.alert("Pick photos", "Choose at least one photo to upload.");
      return;
    }
    setIsBusy(true);
    try {
      const uploaded = await uploadService.uploadMultiple(pickedFiles);
      const urls = (uploaded || []).map((u) => u.url).filter(Boolean);
      if (!urls.length) throw new Error("No images uploaded");
      setUploadedImageUrls(urls);
      setImageUrls(urls);
    } catch (e: any) {
      Alert.alert("Upload failed", e?.message || "Could not upload images.");
    } finally {
      setIsBusy(false);
    }
  };

  const runGenerate = async () => {
    if (!prompt.trim()) {
      Alert.alert("Description required", "Write what you want the ad images to look like.");
      return;
    }
    setIsBusy(true);
    try {
      const res = await adCampaignService.generateImages({
        prompt,
        sampleCount: sampleCount,
        aspectRatio,
      });
      const urls = res?.images || [];
      if (!urls.length) throw new Error("No images generated");
      setImageUrls(urls);
      setUploadedImageUrls([]);
      setPickedFiles([]);
    } catch (e: any) {
      Alert.alert("AI generation failed", e?.message || "Could not generate images.");
    } finally {
      setIsBusy(false);
    }
  };

  const runUpdate = async () => {
    if (!pickedFiles.length) {
      Alert.alert("Pick a photo", "Choose at least one photo to update.");
      return;
    }
    if (!prompt.trim()) {
      Alert.alert("Instructions required", "Tell AI how to update the photo.");
      return;
    }
    if (pickedFiles.length > 3) {
      Alert.alert("Too many photos", "For update, please select up to 3 photos.");
      return;
    }

    setIsBusy(true);
    try {
      const uploaded = await uploadService.uploadMultiple(pickedFiles);
      const urls = (uploaded || []).map((u) => u.url).filter(Boolean);
      if (!urls.length) throw new Error("No images uploaded");

      const res = await adCampaignService.editImages({
        prompt,
        imageUrls: urls,
        sampleCount: 1,
      });

      const out = res?.images || [];
      if (!out.length) throw new Error("No images returned by AI");

      setImageUrls(out);
      setUploadedImageUrls(urls);
    } catch (e: any) {
      Alert.alert("AI update failed", e?.message || "Could not update images.");
    } finally {
      setIsBusy(false);
    }
  };

  const onChangeStart = (event: DateTimePickerEvent, date?: Date) => {
    setShowStartPicker(false);
    if (date) setStartAt(date);
  };

  const onChangeEnd = (event: DateTimePickerEvent, date?: Date) => {
    setShowEndPicker(false);
    if (date) setEndAt(date);
  };

  const onCreateAd = async () => {
    if (!store?._id) {
      Alert.alert("No store found", "Your store must be approved to create ads.");
      return;
    }
    const images = effectiveImages.filter(Boolean);
    if (!images.length) {
      Alert.alert("No images", "Create or upload photos first.");
      return;
    }

    const safeEnd = clampDateOrder(startAt, endAt);
    if (safeEnd.getTime() !== endAt.getTime()) setEndAt(safeEnd);

    const fallbackTitle = prompt.trim() ? prompt.trim().slice(0, 40) : "Store Ad";
    const finalTitle = adTitle.trim() ? adTitle.trim() : fallbackTitle;

    const descFallback = prompt.trim() ? prompt.trim().slice(0, 160) : "";
    const finalDesc = adDescription.trim() ? adDescription.trim() : descFallback;

    const regions: string[] = [];
    const loc = store?.location;
    if (loc?.city) regions.push(loc.city);
    if (loc?.state) regions.push(loc.state);
    if (loc?.zip) regions.push(loc.zip);
    // As a fallback, include address string (if available) so find-app token matching can work.
    if (regions.length === 0 && loc?.address) regions.push(loc.address);

    setIsBusy(true);
    try {
      const now = new Date();
      const initialStatus = startAt.getTime() <= now.getTime() ? "running" : "approved";
      const created = await adCampaignService.add({
        name: finalTitle,
        status: initialStatus,
        storeId: store._id,
        target: regions.length ? { audience: ["customers"], regions } : { audience: ["customers"] },
        creatives: images,
        startAt: startAt.toISOString(),
        endAt: safeEnd.toISOString(),
        bannerConfig: {
          title: finalTitle,
          description: finalDesc,
          alignment: "left",
          backgroundImage: images[0],
        },
      });

      if (!created?._id) {
        throw new Error("Ad campaign was not created");
      }
      Alert.alert("Ad created", "Your ad will appear automatically based on the dates.");
      navigation.goBack();
    } catch (e: any) {
      Alert.alert("Create failed", e?.message || "Could not create the ad.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Store Ad Creator</Text>
        <Text style={styles.subtitle}>Create a customer-facing ad for your store</Text>

        {/* Mode Picker */}
        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeChip, mode === "upload" && styles.modeChipActive]}
            onPress={() => setMode("upload")}
          >
            <Text style={[styles.modeChipText, mode === "upload" && styles.modeChipTextActive]}>Upload</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeChip, mode === "generate" && styles.modeChipActive]}
            onPress={() => setMode("generate")}
          >
            <Text style={[styles.modeChipText, mode === "generate" && styles.modeChipTextActive]}>Generate</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeChip, mode === "update" && styles.modeChipActive]}
            onPress={() => setMode("update")}
          >
            <Text style={[styles.modeChipText, mode === "update" && styles.modeChipTextActive]}>Update</Text>
          </TouchableOpacity>
        </View>

        {mode === "upload" && (
          <>
            <Text style={styles.sectionTitle}>1) Choose photos</Text>
            <TouchableOpacity style={styles.primaryButton} onPress={onPickUpload} disabled={isBusy}>
              <Text style={styles.primaryButtonText}>Pick multiple photos</Text>
            </TouchableOpacity>

            {pickedFiles.length > 0 && <Text style={styles.helperText}>{pickedFiles.length} selected</Text>}

            <TouchableOpacity style={styles.secondaryButton} onPress={runUploadDirect} disabled={isBusy}>
              <Text style={styles.secondaryButtonText}>Upload & use photos</Text>
            </TouchableOpacity>
          </>
        )}

        {mode !== "upload" && (
          <>
            <Text style={styles.sectionTitle}>1) Describe your ad</Text>
            <TextInput
              value={prompt}
              onChangeText={setPrompt}
              placeholder={mode === "generate" ? "Describe the banner (e.g. 'fresh bakery discount...')" : "How should AI update your photo?"}
              placeholderTextColor="#9CA3AF"
              style={styles.input}
              multiline
            />
          </>
        )}

        {mode === "generate" && (
          <>
            <Text style={styles.sectionTitle}>2) Generate photos</Text>
            <View style={styles.rowBetween}>
              <Text style={styles.helperText}>How many images?</Text>
              <View style={styles.stepperRow}>
                {[1, 2, 3, 4].map((n) => (
                  <TouchableOpacity
                    key={n}
                    style={[styles.smallChip, sampleCount === n && styles.smallChipActive]}
                    onPress={() => setSampleCount(n)}
                    disabled={isBusy}
                  >
                    <Text style={[styles.smallChipText, sampleCount === n && styles.smallChipTextActive]}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.rowBetween}>
              <Text style={styles.helperText}>Aspect ratio</Text>
              <View style={styles.stepperRow}>
                {(["1:1", "3:4", "4:3", "9:16", "16:9"] as const).map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.smallChip, aspectRatio === r && styles.smallChipActive]}
                    onPress={() => setAspectRatio(r)}
                    disabled={isBusy}
                  >
                    <Text style={[styles.smallChipText, aspectRatio === r && styles.smallChipTextActive]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity style={styles.primaryButton} onPress={runGenerate} disabled={isBusy}>
              {isBusy ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.primaryButtonText}>Generate</Text>}
            </TouchableOpacity>
          </>
        )}

        {mode === "update" && (
          <>
            <Text style={styles.sectionTitle}>2) Choose base photo(s)</Text>
            <TouchableOpacity style={styles.secondaryButton} onPress={onPickUpload} disabled={isBusy}>
              <Text style={styles.secondaryButtonText}>Pick photos to update</Text>
            </TouchableOpacity>
            {pickedFiles.length > 0 && <Text style={styles.helperText}>{pickedFiles.length} selected (max 3)</Text>}

            <TouchableOpacity style={styles.primaryButton} onPress={runUpdate} disabled={isBusy}>
              {isBusy ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.primaryButtonText}>Update with AI</Text>}
            </TouchableOpacity>
          </>
        )}

        {/* Preview */}
        <Text style={styles.sectionTitle}>3) Preview images</Text>
        {effectiveImages.length === 0 ? (
          <Text style={styles.emptyText}>No images yet. Upload or generate to continue.</Text>
        ) : (
          <View style={styles.grid}>
            {effectiveImages.map((u, idx) => (
              <View key={`${u}:${idx}`} style={styles.gridItem}>
                <Image source={{ uri: u }} style={styles.thumb} />
                <TouchableOpacity
                  onPress={() => removePreviewImage(idx)}
                  style={styles.removeImageButton}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  disabled={isBusy}
                >
                  <X size={16} color="#FFFFFF" strokeWidth={3} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Ad Details */}
        <Text style={styles.sectionTitle}>4) Ad details</Text>
        <TextInput
          value={adTitle}
          onChangeText={setAdTitle}
          placeholder="Ad title (optional)"
          placeholderTextColor="#9CA3AF"
          style={styles.input}
        />
        <TextInput
          value={adDescription}
          onChangeText={setAdDescription}
          placeholder="Short description (optional)"
          placeholderTextColor="#9CA3AF"
          style={styles.input}
          multiline
        />

        {/* Dates */}
        <TouchableOpacity style={styles.dateButton} onPress={() => setShowStartPicker(true)} disabled={isBusy}>
          <Text style={styles.dateButtonText}>Start: {startAt.toLocaleString()}</Text>
        </TouchableOpacity>
        {showStartPicker && (
          <DateTimePicker
            value={startAt}
            mode={Platform.OS === "ios" ? "datetime" : "datetime"}
            display={Platform.OS === "ios" ? "inline" : "default"}
            onChange={onChangeStart}
          />
        )}

        <TouchableOpacity style={styles.dateButton} onPress={() => setShowEndPicker(true)} disabled={isBusy}>
          <Text style={styles.dateButtonText}>End: {endAt.toLocaleString()}</Text>
        </TouchableOpacity>
        {showEndPicker && (
          <DateTimePicker
            value={endAt}
            mode={Platform.OS === "ios" ? "datetime" : "datetime"}
            display={Platform.OS === "ios" ? "inline" : "default"}
            onChange={onChangeEnd}
          />
        )}

        <TouchableOpacity style={styles.createButton} onPress={onCreateAd} disabled={!canCreate || isBusy}>
          {isBusy ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.createButtonText}>Create Ad</Text>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  content: { padding: 16, paddingBottom: 60 },
  title: { fontSize: 22, fontWeight: "800", color: "#166534", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#4B5563", marginBottom: 14 },
  modeRow: { flexDirection: "row", marginBottom: 14, flexWrap: "wrap" },
  modeChip: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#ffffff",
    marginRight: 10,
    marginBottom: 10,
  },
  modeChipActive: { backgroundColor: "#166534", borderColor: "#166534" },
  modeChipText: { color: "#111827", fontWeight: "700" },
  modeChipTextActive: { color: "#ffffff" },
  sectionTitle: { marginTop: 16, marginBottom: 8, fontWeight: "800", color: "#111827" },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: "#111827",
    marginBottom: 12,
    backgroundColor: "#ffffff",
    minHeight: 44,
  },
  primaryButton: {
    backgroundColor: "#166534",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  primaryButtonText: { color: "#ffffff", fontWeight: "800" },
  secondaryButton: {
    backgroundColor: "#ECFDF5",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  secondaryButtonText: { color: "#166534", fontWeight: "800" },
  helperText: { color: "#6B7280", fontSize: 12, marginBottom: 8 },
  emptyText: { color: "#6B7280", fontSize: 13, marginBottom: 10 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 8,
  } as any,
  gridItem: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
    marginRight: 10,
    marginBottom: 10,
    position: "relative",
  },
  thumb: { width: "100%", height: "100%" },
  removeImageButton: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(17, 24, 39, 0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  stepperRow: { flexDirection: "row", flexWrap: "wrap" } as any,
  smallChip: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#ffffff",
    marginRight: 8,
    marginBottom: 8,
  },
  smallChipActive: { backgroundColor: "#166534", borderColor: "#166534" },
  smallChipText: { color: "#111827", fontWeight: "800", fontSize: 12 },
  smallChipTextActive: { color: "#ffffff" },
  dateButton: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginTop: 10,
    backgroundColor: "#ffffff",
  },
  dateButtonText: { color: "#111827", fontWeight: "700", fontSize: 13 },
  createButton: {
    backgroundColor: "#15803d",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 16,
    opacity: 1,
  },
  createButtonText: { color: "#ffffff", fontWeight: "900", fontSize: 15 },
});

