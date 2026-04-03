import React, { useCallback, useMemo, useState } from "react";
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
  StatusBar,
  FlatList,
  RefreshControl,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronLeft, Trash2, ImagePlus, Sparkles } from "lucide-react-native";
import { pickImage, PickedFile } from "../../utils/imagePickerHelper";
import { adCampaignService, uploadService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { IAdCampaign } from "@adipeli/shared-types/src/adCampaign";

type MainTab = "create" | "running";
type CreateSubTab = "upload" | "generate";

const clampDateOrder = (startAt: Date, endAt: Date) => {
  if (endAt.getTime() <= startAt.getTime()) {
    return new Date(startAt.getTime() + 60 * 60 * 1000);
  }
  return endAt;
};

function isDealInWindow(c: IAdCampaign): boolean {
  const now = Date.now();
  const start = c.startAt ? new Date(c.startAt as any).getTime() : 0;
  const end = c.endAt ? new Date(c.endAt as any).getTime() : Number.POSITIVE_INFINITY;
  return start <= now && end >= now;
}

export default function StoreAdCreatorScreen() {
  const navigation = useNavigation();
  const headerPadTop =
    Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 10 : 52;
  const { store, user } = useAuth();

  const [mainTab, setMainTab] = useState<MainTab>("create");
  const [createSubTab, setCreateSubTab] = useState<CreateSubTab>("upload");

  // Upload: single image
  const [pickedFile, setPickedFile] = useState<PickedFile | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  // Generate: multiple candidates, pick one
  const [prompt, setPrompt] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [generatedUrls, setGeneratedUrls] = useState<string[]>([]);
  const [selectedGeneratedUrl, setSelectedGeneratedUrl] = useState<string | null>(null);
  const [sampleCount, setSampleCount] = useState(3);
  const [aspectRatio, setAspectRatio] = useState("3:4");

  const [adTitle, setAdTitle] = useState("");
  const [adDescription, setAdDescription] = useState("");
  const [startAt, setStartAt] = useState<Date>(new Date());
  const [endAt, setEndAt] = useState<Date>(() => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const [runningDeals, setRunningDeals] = useState<IAdCampaign[]>([]);
  const [loadingRunning, setLoadingRunning] = useState(false);
  const [refreshingRunning, setRefreshingRunning] = useState(false);

  const chosenImageUrl = useMemo(() => {
    if (createSubTab === "upload") return uploadedImageUrl;
    return selectedGeneratedUrl;
  }, [createSubTab, uploadedImageUrl, selectedGeneratedUrl]);

  const canCreate =
    !!store?._id && !!user?._id && !!chosenImageUrl && !!startAt && !!endAt;

  const loadRunningDeals = useCallback(async () => {
    if (!store?._id) {
      setRunningDeals([]);
      return;
    }
    setLoadingRunning(true);
    try {
      const raw = await adCampaignService.find({
        status: "running",
        storeId: String(store._id),
      });
      const list = Array.isArray(raw) ? raw : [];
      setRunningDeals(list.filter(isDealInWindow));
    } catch {
      setRunningDeals([]);
    } finally {
      setLoadingRunning(false);
      setRefreshingRunning(false);
    }
  }, [store?._id]);

  useFocusEffect(
    useCallback(() => {
      if (mainTab === "running") {
        loadRunningDeals();
      }
    }, [mainTab, loadRunningDeals])
  );

  const onRefreshRunning = () => {
    setRefreshingRunning(true);
    loadRunningDeals();
  };

  const switchCreateSub = (sub: CreateSubTab) => {
    setCreateSubTab(sub);
    if (sub === "upload") {
      setGeneratedUrls([]);
      setSelectedGeneratedUrl(null);
    } else {
      setPickedFile(null);
      setUploadedImageUrl(null);
    }
  };

  const onPickSingleImage = async () => {
    const file = await pickImage();
    if (!file) return;
    setPickedFile(file);
    setUploadedImageUrl(null);
    setIsBusy(true);
    try {
      const up = await uploadService.uploadFile(file);
      if (!up?.url) throw new Error("Upload failed");
      setUploadedImageUrl(up.url);
    } catch (e: any) {
      Alert.alert("Upload failed", e?.message || "Could not upload image.");
      setPickedFile(null);
    } finally {
      setIsBusy(false);
    }
  };

  const clearUploadImage = () => {
    setPickedFile(null);
    setUploadedImageUrl(null);
  };

  const runGenerate = async () => {
    if (!prompt.trim()) {
      Alert.alert("Description required", "Describe the deal image you want.");
      return;
    }
    setIsBusy(true);
    setSelectedGeneratedUrl(null);
    try {
      const res = await adCampaignService.generateImages({
        prompt: prompt.trim(),
        sampleCount,
        aspectRatio,
      });
      const urls = (res?.images || []).filter(Boolean);
      if (!urls.length) throw new Error("No images generated");
      setGeneratedUrls(urls);
    } catch (e: any) {
      Alert.alert("Generation failed", e?.message || "Could not generate images.");
      setGeneratedUrls([]);
    } finally {
      setIsBusy(false);
    }
  };

  const onChangeStart = (_event: DateTimePickerEvent, date?: Date) => {
    setShowStartPicker(false);
    if (date) setStartAt(date);
  };

  const onChangeEnd = (_event: DateTimePickerEvent, date?: Date) => {
    setShowEndPicker(false);
    if (date) setEndAt(date);
  };

  const onCreateDeal = async () => {
    if (!store?._id) {
      Alert.alert("No store", "Your store must be set up to create deals.");
      return;
    }
    const imageUrl = chosenImageUrl;
    if (!imageUrl) {
      if (createSubTab === "upload") {
        Alert.alert("No image", "Upload a photo first.");
      } else {
        Alert.alert("Select an image", "Generate images, then tap one to select it for this deal.");
      }
      return;
    }

    const safeEnd = clampDateOrder(startAt, endAt);
    if (safeEnd.getTime() !== endAt.getTime()) setEndAt(safeEnd);

    const fallbackTitle = prompt.trim() ? prompt.trim().slice(0, 40) : "Store deal";
    const finalTitle = adTitle.trim() ? adTitle.trim() : fallbackTitle;
    const descFallback = prompt.trim() ? prompt.trim().slice(0, 160) : "";
    const finalDesc = adDescription.trim() ? adDescription.trim() : descFallback;

    const regions: string[] = [];
    const loc = store?.location as any;
    if (loc?.city) regions.push(loc.city);
    if (loc?.state) regions.push(loc.state);
    if (loc?.zip) regions.push(loc.zip);
    if (regions.length === 0 && loc?.address) regions.push(loc.address);

    setIsBusy(true);
    try {
      const now = new Date();
      const initialStatus = startAt.getTime() <= now.getTime() ? "running" : "approved";
      await adCampaignService.add({
        name: finalTitle,
        status: initialStatus,
        storeId: store._id,
        target: regions.length ? { audience: ["customers"], regions } : { audience: ["customers"] },
        creatives: [imageUrl],
        startAt: startAt.toISOString(),
        endAt: safeEnd.toISOString(),
        bannerConfig: {
          title: finalTitle,
          description: finalDesc,
          alignment: "left",
          backgroundImage: imageUrl,
        },
      });
      Alert.alert("Deal created", "Your deal will show to customers based on the dates you set.");
      setAdTitle("");
      setAdDescription("");
      setPrompt("");
      setPickedFile(null);
      setUploadedImageUrl(null);
      setGeneratedUrls([]);
      setSelectedGeneratedUrl(null);
      setMainTab("running");
      loadRunningDeals();
    } catch (e: any) {
      Alert.alert("Could not create deal", e?.message || "Please try again.");
    } finally {
      setIsBusy(false);
    }
  };

  const confirmDeleteDeal = (deal: IAdCampaign) => {
    const id = String((deal as any)._id);
    Alert.alert("Delete deal", "Remove this running deal? This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            setIsBusy(true);
            await adCampaignService.delete(id);
            await loadRunningDeals();
          } catch (e: any) {
            Alert.alert("Delete failed", e?.message || "Could not delete.");
          } finally {
            setIsBusy(false);
          }
        },
      },
    ]);
  };

  const thumbFromDeal = (c: IAdCampaign) => {
    const cr = (c as any).creatives;
    if (Array.isArray(cr) && cr[0]) return cr[0] as string;
    const bg = (c as any).bannerConfig?.backgroundImage;
    return typeof bg === "string" ? bg : "";
  };

  const renderRunningItem = ({ item }: { item: IAdCampaign }) => {
    const uri = thumbFromDeal(item);
    const end = item.endAt ? new Date(item.endAt as any).toLocaleString() : "—";
    return (
      <View style={styles.dealCard}>
        {uri ? (
          <Image source={{ uri }} style={styles.dealThumb} resizeMode="cover" />
        ) : (
          <View style={[styles.dealThumb, styles.dealThumbPlaceholder]} />
        )}
        <View style={styles.dealCardBody}>
          <Text style={styles.dealName} numberOfLines={2}>
            {item.name || "Deal"}
          </Text>
          <Text style={styles.dealMeta} numberOfLines={1}>
            Ends {end}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.dealDeleteBtn}
          onPress={() => confirmDeleteDeal(item)}
          disabled={isBusy}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Trash2 size={20} color="#B91C1C" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      <LinearGradient colors={["#15803d", "#166534", "#14532d"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.headerGradient, { paddingTop: headerPadTop }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.headerBack} onPress={() => navigation.goBack()} activeOpacity={0.85}>
            <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerTitleBlock}>
            <Text style={styles.headerTitle}>Store deals</Text>
            <Text style={styles.headerSubtitle}>Promote your store in the Find app</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
      </LinearGradient>

      <View style={styles.mainTabRow}>
        <TouchableOpacity
          style={[styles.mainTabBtn, mainTab === "create" && styles.mainTabBtnActive]}
          onPress={() => setMainTab("create")}
          activeOpacity={0.85}
        >
          <Text style={[styles.mainTabText, mainTab === "create" && styles.mainTabTextActive]}>Create deal</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.mainTabBtn, mainTab === "running" && styles.mainTabBtnActive]}
          onPress={() => {
            setMainTab("running");
            loadRunningDeals();
          }}
          activeOpacity={0.85}
        >
          <Text style={[styles.mainTabText, mainTab === "running" && styles.mainTabTextActive]}>Running deals</Text>
        </TouchableOpacity>
      </View>

      {mainTab === "running" ? (
        <View style={styles.runningWrap}>
          {!store?._id ? (
            <Text style={styles.emptyRunning}>Set up your store before managing deals.</Text>
          ) : loadingRunning && !refreshingRunning ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color="#166534" />
            </View>
          ) : (
            <FlatList
              data={runningDeals}
              keyExtractor={(item) => String((item as any)._id)}
              renderItem={renderRunningItem}
              contentContainerStyle={styles.runningListContent}
              refreshControl={<RefreshControl refreshing={refreshingRunning} onRefresh={onRefreshRunning} colors={["#166534"]} tintColor="#166534" />}
              ListEmptyComponent={
                <Text style={styles.emptyRunning}>No deals are running right now. Create one in the other tab.</Text>
              }
            />
          )}
        </View>
      ) : (
        <>
          <View style={styles.subTabRow}>
            <TouchableOpacity
              style={[styles.subTabBtn, createSubTab === "upload" && styles.subTabBtnActive]}
              onPress={() => switchCreateSub("upload")}
              activeOpacity={0.85}
            >
              <ImagePlus size={16} color={createSubTab === "upload" ? "#FFFFFF" : "#166534"} strokeWidth={2.2} />
              <Text style={[styles.subTabText, createSubTab === "upload" && styles.subTabTextActive]}>Upload</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.subTabBtn, createSubTab === "generate" && styles.subTabBtnActive]}
              onPress={() => switchCreateSub("generate")}
              activeOpacity={0.85}
            >
              <Sparkles size={16} color={createSubTab === "generate" ? "#FFFFFF" : "#166534"} strokeWidth={2.2} />
              <Text style={[styles.subTabText, createSubTab === "generate" && styles.subTabTextActive]}>Generate</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {createSubTab === "upload" ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Deal image</Text>
                <Text style={styles.cardHint}>One photo per deal. You can change it before publishing.</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={onPickSingleImage} disabled={isBusy}>
                  {isBusy && pickedFile && !uploadedImageUrl ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>{uploadedImageUrl ? "Change photo" : "Choose photo"}</Text>
                  )}
                </TouchableOpacity>
                {uploadedImageUrl ? (
                  <View style={styles.previewBox}>
                    <Image source={{ uri: uploadedImageUrl }} style={styles.previewImage} resizeMode="cover" />
                    <TouchableOpacity style={styles.clearPhotoBtn} onPress={clearUploadImage} disabled={isBusy}>
                      <Text style={styles.clearPhotoText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Describe the image</Text>
                <TextInput
                  value={prompt}
                  onChangeText={setPrompt}
                  placeholder="e.g. Fresh coffee promo, 20% off pastries, bright morning light"
                  placeholderTextColor="#94A3B8"
                  style={styles.textArea}
                  multiline
                />
                <Text style={styles.cardTitleSmall}>How many options?</Text>
                <View style={styles.chipRow}>
                  {[1, 2, 3, 4].map((n) => (
                    <TouchableOpacity
                      key={n}
                      style={[styles.chip, sampleCount === n && styles.chipActive]}
                      onPress={() => setSampleCount(n)}
                      disabled={isBusy}
                    >
                      <Text style={[styles.chipText, sampleCount === n && styles.chipTextActive]}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.cardTitleSmall}>Aspect ratio</Text>
                <View style={styles.chipRow}>
                  {(["1:1", "3:4", "4:3", "9:16", "16:9"] as const).map((r) => (
                    <TouchableOpacity
                      key={r}
                      style={[styles.chip, aspectRatio === r && styles.chipActive]}
                      onPress={() => setAspectRatio(r)}
                      disabled={isBusy}
                    >
                      <Text style={[styles.chipText, aspectRatio === r && styles.chipTextActive]}>{r}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={runGenerate} disabled={isBusy}>
                  {isBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryBtnText}>Generate options</Text>}
                </TouchableOpacity>

                {generatedUrls.length > 0 ? (
                  <>
                    <Text style={styles.selectHint}>Tap one image to use for this deal</Text>
                    <View style={styles.genGrid}>
                      {generatedUrls.map((url) => {
                        const selected = selectedGeneratedUrl === url;
                        return (
                          <View key={url} style={styles.genCell}>
                            <TouchableOpacity
                              style={[styles.genCellInner, selected && styles.genCellInnerSelected]}
                              onPress={() => setSelectedGeneratedUrl(url)}
                              activeOpacity={0.88}
                            >
                              <Image source={{ uri: url }} style={styles.genImage} resizeMode="cover" />
                              {selected ? (
                                <View style={styles.selectedBadge}>
                                  <Text style={styles.selectedBadgeText}>Selected</Text>
                                </View>
                              ) : null}
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                    </View>
                  </>
                ) : null}
              </View>
            )}

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Deal details</Text>
              <TextInput
                value={adTitle}
                onChangeText={setAdTitle}
                placeholder="Title (optional)"
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />
              <TextInput
                value={adDescription}
                onChangeText={setAdDescription}
                placeholder="Short description (optional)"
                placeholderTextColor="#94A3B8"
                style={styles.textArea}
                multiline
              />
              <TouchableOpacity style={styles.dateRow} onPress={() => setShowStartPicker(true)} disabled={isBusy}>
                <Text style={styles.dateLabel}>Starts</Text>
                <Text style={styles.dateValue}>{startAt.toLocaleString()}</Text>
              </TouchableOpacity>
              {showStartPicker ? (
                <DateTimePicker value={startAt} mode="datetime" display={Platform.OS === "ios" ? "inline" : "default"} onChange={onChangeStart} />
              ) : null}
              <TouchableOpacity style={styles.dateRow} onPress={() => setShowEndPicker(true)} disabled={isBusy}>
                <Text style={styles.dateLabel}>Ends</Text>
                <Text style={styles.dateValue}>{endAt.toLocaleString()}</Text>
              </TouchableOpacity>
              {showEndPicker ? (
                <DateTimePicker value={endAt} mode="datetime" display={Platform.OS === "ios" ? "inline" : "default"} onChange={onChangeEnd} />
              ) : null}
            </View>

            <TouchableOpacity
              style={[styles.publishBtn, (!canCreate || isBusy) && styles.publishBtnDisabled]}
              onPress={onCreateDeal}
              disabled={!canCreate || isBusy}
            >
              {isBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.publishBtnText}>Publish deal</Text>}
            </TouchableOpacity>
            <View style={{ height: 40 }} />
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F8FAFC" },
  headerGradient: { paddingBottom: 16, paddingHorizontal: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerBack: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleBlock: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#FFFFFF", letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 12, color: "rgba(255,255,255,0.85)", marginTop: 4, fontWeight: "500" },
  mainTabRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: -8,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  mainTabBtn: { flex: 1, paddingVertical: 12, borderRadius: 11, alignItems: "center" },
  mainTabBtnActive: { backgroundColor: "#166534" },
  mainTabText: { fontSize: 14, fontWeight: "700", color: "#64748B" },
  mainTabTextActive: { color: "#FFFFFF" },
  subTabRow: { flexDirection: "row", marginHorizontal: 16, marginTop: 14, marginBottom: 8 },
  subTabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    marginHorizontal: 4,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  subTabBtnActive: { backgroundColor: "#166534", borderColor: "#166534" },
  subTabText: { marginLeft: 6, fontSize: 14, fontWeight: "700", color: "#166534" },
  subTabTextActive: { color: "#FFFFFF" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#E2E8F0",
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A", marginBottom: 6 },
  cardTitleSmall: { fontSize: 13, fontWeight: "700", color: "#334155", marginTop: 12, marginBottom: 8 },
  cardHint: { fontSize: 13, color: "#64748B", marginBottom: 12, lineHeight: 18 },
  primaryBtn: {
    backgroundColor: "#166534",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
  previewBox: { marginTop: 14, borderRadius: 14, overflow: "hidden", backgroundColor: "#F1F5F9" },
  previewImage: { width: "100%", aspectRatio: 16 / 9 },
  clearPhotoBtn: { paddingVertical: 10, alignItems: "center", backgroundColor: "#FEF2F2" },
  clearPhotoText: { color: "#B91C1C", fontWeight: "700", fontSize: 14 },
  textArea: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 12,
    minHeight: 100,
    textAlignVertical: "top",
    color: "#0F172A",
    fontSize: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
    marginBottom: 10,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", marginBottom: 4 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: "#F8FAFC",
  },
  chipActive: { backgroundColor: "#166534", borderColor: "#166534" },
  chipText: { fontSize: 13, fontWeight: "700", color: "#334155" },
  chipTextActive: { color: "#FFFFFF" },
  selectHint: { marginTop: 16, fontSize: 13, fontWeight: "600", color: "#166534" },
  genGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 10, marginHorizontal: -4 },
  genCell: {
    width: "50%",
    padding: 4,
  },
  genCellInner: {
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
    borderWidth: 2,
    borderColor: "transparent",
  },
  genCellInnerSelected: {
    borderColor: "#166534",
  },
  genImage: { width: "100%", aspectRatio: 1, backgroundColor: "#E2E8F0" },
  selectedBadge: {
    position: "absolute",
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: "rgba(22, 101, 52, 0.92)",
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
  },
  selectedBadgeText: { color: "#FFFFFF", fontWeight: "800", fontSize: 12 },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  dateLabel: { fontSize: 14, fontWeight: "600", color: "#64748B" },
  dateValue: { fontSize: 14, fontWeight: "700", color: "#0F172A", flex: 1, textAlign: "right" },
  publishBtn: {
    backgroundColor: "#15803d",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 4,
  },
  publishBtnDisabled: { opacity: 0.45 },
  publishBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 16 },
  runningWrap: { flex: 1 },
  runningListContent: { padding: 16, paddingBottom: 32 },
  emptyRunning: { textAlign: "center", color: "#64748B", fontSize: 15, marginTop: 32, paddingHorizontal: 24, lineHeight: 22 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 48 },
  dealCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#E2E8F0",
  },
  dealThumb: { width: 64, height: 64, borderRadius: 10, backgroundColor: "#F1F5F9" },
  dealThumbPlaceholder: { backgroundColor: "#E2E8F0" },
  dealCardBody: { flex: 1, marginLeft: 12 },
  dealName: { fontSize: 15, fontWeight: "700", color: "#0F172A" },
  dealMeta: { fontSize: 12, color: "#64748B", marginTop: 4 },
  dealDeleteBtn: { padding: 10 },
});
