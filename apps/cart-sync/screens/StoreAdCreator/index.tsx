import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  SectionList,
  RefreshControl,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { LinearGradient } from "expo-linear-gradient";
import {
  Calendar,
  ChevronRight,
  Clock,
  ImagePlus,
  ListChecks,
  Megaphone,
  Sparkles,
  Tag,
  Trash2,
  Pencil,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { pickImage, PickedFile } from "../../utils/imagePickerHelper";
import { adCampaignService, uploadService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { SettingsFlowHeader } from "../../components/SettingsFlowHeader";
import { IAdCampaign } from "@adipeli/shared-types/src/adCampaign";
import { COFFEE_STREAK } from "../../styles/coffeeStreakTheme";

type MainTab = "create" | "running";
type CreateSubTab = "upload" | "generate";

/** Align with Coffee Streak / settings flows */
const BRAND_GREEN = COFFEE_STREAK.green;
const BRAND_GREEN_DARK = COFFEE_STREAK.greenDark;
const BRAND_GREEN_LIGHT = COFFEE_STREAK.greenMid;
const PAGE_BG = COFFEE_STREAK.pageBg;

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

type DealPhase = "live" | "upcoming" | "ended";

function classifyDeal(c: IAdCampaign): DealPhase {
  if (isDealInWindow(c)) return "live";
  const now = Date.now();
  const start = c.startAt ? new Date(c.startAt as any).getTime() : 0;
  if (start > now) return "upcoming";
  return "ended";
}

function sortDealsForPhase(phase: DealPhase, list: IAdCampaign[]): IAdCampaign[] {
  const copy = [...list];
  if (phase === "live") {
    copy.sort((a, b) => {
      const ae = a.endAt ? new Date(a.endAt as any).getTime() : 0;
      const be = b.endAt ? new Date(b.endAt as any).getTime() : 0;
      return ae - be;
    });
  } else if (phase === "upcoming") {
    copy.sort((a, b) => {
      const as = a.startAt ? new Date(a.startAt as any).getTime() : 0;
      const bs = b.startAt ? new Date(b.startAt as any).getTime() : 0;
      return as - bs;
    });
  } else {
    copy.sort((a, b) => {
      const ae = a.endAt ? new Date(a.endAt as any).getTime() : 0;
      const be = b.endAt ? new Date(b.endAt as any).getTime() : 0;
      return be - ae;
    });
  }
  return copy;
}

export default function StoreAdCreatorScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const headerPadTop =
    Platform.OS === "android"
      ? (StatusBar.currentHeight || 0) + 12
      : Math.max(insets.top, 14) + 8;
  const { store, user } = useAuth();
  const isApprovalPending = !store ? false : !store.verified;
  const approvalTitle = "Pending approval";
  const approvalMessage =
    "Your shop is pending admin approval. This feature unlocks after approval.";

  const [mainTab, setMainTab] = useState<MainTab>("create");
  const [createSubTab, setCreateSubTab] = useState<CreateSubTab>("upload");
  const [editingDeal, setEditingDeal] = useState<IAdCampaign | null>(null);

  // Upload: single image
  const [pickedFile, setPickedFile] = useState<PickedFile | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  // Generate: multiple candidates, pick one
  const [prompt, setPrompt] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [generatedUrls, setGeneratedUrls] = useState<string[]>([]);
  const [selectedGeneratedUrl, setSelectedGeneratedUrl] = useState<string | null>(null);
  const [sampleCount, setSampleCount] = useState(3);

  const [adTitle, setAdTitle] = useState("");
  const [adDescription, setAdDescription] = useState("");
  const [startAt, setStartAt] = useState<Date>(new Date());
  const [endAt, setEndAt] = useState<Date>(() => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

  /**
   * iOS: single modal datetime picker.
   * Android: never use mode="datetime" (crashes RNDateTimePickerAndroid dismiss). Use date → time sequentially.
   */
  const [iosPickerField, setIosPickerField] = useState<null | "start" | "end">(null);
  const [androidPicker, setAndroidPicker] = useState<null | {
    target: "start" | "end";
    phase: "date" | "time";
    value: Date;
  }>(null);

  /** All deals for this store (any status); split in UI into live / upcoming / ended. */
  const [storeDeals, setStoreDeals] = useState<IAdCampaign[]>([]);
  const [loadingRunning, setLoadingRunning] = useState(false);
  const [refreshingRunning, setRefreshingRunning] = useState(false);

  const dealSections = useMemo(() => {
    const live: IAdCampaign[] = [];
    const upcoming: IAdCampaign[] = [];
    const ended: IAdCampaign[] = [];
    for (const c of storeDeals) {
      const p = classifyDeal(c);
      if (p === "live") live.push(c);
      else if (p === "upcoming") upcoming.push(c);
      else ended.push(c);
    }
    const out: { title: string; subtitle?: string; data: IAdCampaign[] }[] = [];
    if (live.length) out.push({ title: "Live", data: sortDealsForPhase("live", live) });
    if (upcoming.length) {
      out.push({
        title: "Upcoming",
        subtitle: "Starts later",
        data: sortDealsForPhase("upcoming", upcoming),
      });
    }
    if (ended.length) {
      out.push({ title: "Ended", subtitle: "Older deals", data: sortDealsForPhase("ended", ended) });
    }
    return out;
  }, [storeDeals]);

  const pickerFieldRef = useRef<"start" | "end">("start");
  /** Delay opening Android time picker after date dialog closes (native teardown). */
  const androidChainTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const androidPickerRef = useRef(androidPicker);
  androidPickerRef.current = androidPicker;

  const clearDatePicker = useCallback(() => {
    if (androidChainTimerRef.current) {
      clearTimeout(androidChainTimerRef.current);
      androidChainTimerRef.current = null;
    }
    setIosPickerField(null);
    setAndroidPicker(null);
  }, []);

  useEffect(
    () => () => {
      if (androidChainTimerRef.current) clearTimeout(androidChainTimerRef.current);
    },
    []
  );

  const goMainTab = useCallback(
    (tab: MainTab) => {
      clearDatePicker();
      setMainTab(tab);
    },
    [clearDatePicker]
  );

  const chosenImageUrl = useMemo(() => {
    if (createSubTab === "upload") return uploadedImageUrl || selectedGeneratedUrl;
    return selectedGeneratedUrl || uploadedImageUrl;
  }, [createSubTab, uploadedImageUrl, selectedGeneratedUrl]);

  const canCreate =
    !!store?._id && !!user?._id && !!chosenImageUrl && !!startAt && !!endAt;

  const loadRunningDeals = useCallback(async () => {
    if (!store?._id) {
      setStoreDeals([]);
      return;
    }
    setLoadingRunning(true);
    try {
      const raw = await adCampaignService.find({
        storeId: String(store._id),
      });
      const list = Array.isArray(raw) ? raw : [];
      setStoreDeals(list);
    } catch {
      setStoreDeals([]);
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
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    clearDatePicker();
    setCreateSubTab(sub);
  };

  const onPickSingleImage = async () => {
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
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
      Alert.alert("Upload failed", e?.message || "Try again.");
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
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    if (!prompt.trim()) {
      Alert.alert("Add a prompt", "Describe the image you want.");
      return;
    }
    clearDatePicker();
    setIsBusy(true);
    setSelectedGeneratedUrl(null);
    try {
      const res = await adCampaignService.generateImages({
        prompt: prompt.trim(),
        sampleCount,
      });
      const urls = (res?.images || []).filter(Boolean);
      if (!urls.length) throw new Error("No images generated");
      setGeneratedUrls(urls);
    } catch (e: any) {
      Alert.alert("Could not generate", e?.message || "Try again.");
      setGeneratedUrls([]);
    } finally {
      setIsBusy(false);
    }
  };

  const openDatePicker = (field: "start" | "end") => {
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    if (isBusy) return;
    pickerFieldRef.current = field;
    if (Platform.OS === "android") {
      setIosPickerField(null);
      setAndroidPicker({
        target: field,
        phase: "date",
        value: new Date(field === "start" ? startAt : endAt),
      });
    } else {
      setAndroidPicker(null);
      setIosPickerField(field);
    }
  };

  const onIosPickerChange = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === "set" && date) {
      if (pickerFieldRef.current === "start") setStartAt(date);
      else setEndAt(date);
    }
    if (event.type === "dismissed" || event.type === "set") {
      setIosPickerField(null);
    }
  };

  const onAndroidPickerChange = (event: DateTimePickerEvent, date?: Date) => {
    const current = androidPickerRef.current;
    if (!current) return;

    if (event.type === "dismissed") {
      clearDatePicker();
      return;
    }
    if (event.type !== "set" || !date) return;

    if (current.phase === "date") {
      const next = new Date(current.value);
      next.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
      const target = current.target;
      setAndroidPicker(null);
      if (androidChainTimerRef.current) clearTimeout(androidChainTimerRef.current);
      androidChainTimerRef.current = setTimeout(() => {
        androidChainTimerRef.current = null;
        setAndroidPicker({ target, phase: "time", value: next });
      }, 450);
      return;
    }

    const final = new Date(current.value);
    final.setHours(date.getHours(), date.getMinutes(), 0, 0);
    if (current.target === "start") setStartAt(final);
    else setEndAt(final);
    setAndroidPicker(null);
  };

  const onCreateDeal = async () => {
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    if (!store?._id) {
      Alert.alert("Store needed", "Finish store setup in Settings first.");
      return;
    }
    const imageUrl = chosenImageUrl;
    if (!imageUrl) {
      if (createSubTab === "upload") {
        Alert.alert("Add an image", "Choose a photo first.");
      } else {
        Alert.alert("Pick an image", "Generate, then tap one option.");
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
      const payload = {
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
      };

      if (editingDeal) {
        await adCampaignService.modify(String((editingDeal as any)._id), payload);
        Alert.alert("Updated", "Deal has been updated successfully.");
      } else {
        await adCampaignService.add(payload);
        Alert.alert("Published", "Shoppers may see it in Find during your dates.");
      }

      setEditingDeal(null);
      setAdTitle("");
      setAdDescription("");
      setPrompt("");
      setPickedFile(null);
      setUploadedImageUrl(null);
      setGeneratedUrls([]);
      setSelectedGeneratedUrl(null);
      goMainTab("running");
      loadRunningDeals();
    } catch (e: any) {
      Alert.alert("Could not create deal", e?.message || "Please try again.");
    } finally {
      setIsBusy(false);
    }
  };

  const confirmDeleteDeal = (deal: IAdCampaign) => {
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    const id = String((deal as any)._id);
    Alert.alert("Delete deal?", "This cannot be undone.", [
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

  const onEditDeal = (deal: IAdCampaign) => {
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    setEditingDeal(deal);
    setAdTitle((deal as any).bannerConfig?.title || deal.name || "");
    setAdDescription((deal as any).bannerConfig?.description || "");
    setStartAt(deal.startAt ? new Date(deal.startAt as any) : new Date());
    setEndAt(deal.endAt ? new Date(deal.endAt as any) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    
    const uri = thumbFromDeal(deal);
    setUploadedImageUrl(uri || null);
    setPickedFile(null);
    setGeneratedUrls([]);
    setSelectedGeneratedUrl(null);
    
    switchCreateSub("upload");
    goMainTab("create");
  };

  const renderRunningItem = ({ item }: { item: IAdCampaign }) => {
    const uri = thumbFromDeal(item);
    const phase = classifyDeal(item);
    const startStr = item.startAt ? new Date(item.startAt as any).toLocaleString() : "—";
    const endStr = item.endAt ? new Date(item.endAt as any).toLocaleString() : "—";
    const metaLine =
      phase === "live"
        ? `Ends ${endStr}`
        : phase === "upcoming"
          ? `Starts ${startStr}`
          : `Ended ${endStr}`;
    const statusLabel = phase === "live" ? "Live" : phase === "upcoming" ? "Scheduled" : "Ended";
    return (
      <View style={styles.dealCard}>
        {uri ? (
          <Image source={{ uri }} style={styles.dealThumb} resizeMode="cover" />
        ) : (
          <View style={[styles.dealThumb, styles.dealThumbPlaceholder]}>
            <Tag size={24} color="#94A3B8" strokeWidth={2} />
          </View>
        )}
        <View style={styles.dealCardBody}>
          <View style={styles.dealTitleStack}>
            <View
              style={[
                styles.statusPill,
                phase === "live" && styles.statusPillLive,
                phase === "upcoming" && styles.statusPillUpcoming,
                phase === "ended" && styles.statusPillEnded,
              ]}
            >
              {phase === "live" ? <View style={styles.liveDot} /> : null}
              <Text
                style={[
                  styles.statusPillText,
                  phase === "live" && styles.statusPillTextLive,
                  phase === "upcoming" && styles.statusPillTextUpcoming,
                  phase === "ended" && styles.statusPillTextEnded,
                ]}
              >
                {statusLabel}
              </Text>
            </View>
            <Text style={styles.dealName} numberOfLines={2}>
              {item.name || "Deal"}
            </Text>
          </View>
          <View style={styles.dealMetaRow}>
            <Clock size={14} color="#64748B" strokeWidth={2.2} />
            <Text style={styles.dealMeta} numberOfLines={2}>
              {metaLine}
            </Text>
          </View>
        </View>
        <View style={styles.dealActionButtons}>
          <TouchableOpacity
            style={styles.dealEditBtn}
            onPress={() => onEditDeal(item)}
            disabled={isBusy || isApprovalPending}
            accessibilityRole="button"
            accessibilityLabel="Edit deal"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Pencil size={20} color={BRAND_GREEN} strokeWidth={2.2} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.dealDeleteBtn}
            onPress={() => confirmDeleteDeal(item)}
            disabled={isBusy || isApprovalPending}
            accessibilityRole="button"
            accessibilityLabel="Delete deal"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Trash2 size={20} color="#DC2626" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderDealSectionHeader = ({
    section,
  }: {
    section: { title: string; subtitle?: string };
  }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderTitle}>{section.title}</Text>
      {section.subtitle ? <Text style={styles.sectionHeaderSub}>{section.subtitle}</Text> : null}
    </View>
  );

  const runningEmpty = (
    <View style={styles.emptyRunningWrap}>
      <View style={styles.emptyIconCircle}>
        <Megaphone size={36} color={BRAND_GREEN} strokeWidth={2} />
      </View>
      <Text style={styles.emptyRunningTitle}>No deals yet</Text>
      <Text style={styles.emptyRunningSub}>
        Published deals show here. Open New deal to create one.
      </Text>
    </View>
  );

  const noStoreRunning = (
    <View style={styles.emptyRunningWrap}>
      <View style={[styles.emptyIconCircle, styles.emptyIconCircleMuted]}>
        <Tag size={32} color={COFFEE_STREAK.textMuted} strokeWidth={2} />
      </View>
      <Text style={styles.emptyRunningTitle}>Finish store setup</Text>
      <Text style={styles.emptyRunningSub}>
        Complete setup in Settings, then come back here.
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND_GREEN} />
      <SettingsFlowHeader
        title="Special deals"
        subtitle="Banners in Find"
        headerStyle={{ paddingTop: headerPadTop }}
      />

      <View style={styles.mainTabShell}>
        <View style={styles.mainTabRow}>
          <TouchableOpacity
            style={[styles.mainTabBtn, mainTab === "create" && styles.mainTabBtnActive]}
            onPress={() => {
              if (mainTab !== "create") {
                goMainTab("create");
              }
            }}
            activeOpacity={0.88}
            accessibilityRole="tab"
            accessibilityState={{ selected: mainTab === "create" }}
            accessibilityLabel={editingDeal ? "Edit deal" : "New deal"}
          >
            <ImagePlus
              size={18}
              color={mainTab === "create" ? "#FFFFFF" : COFFEE_STREAK.textMuted}
              strokeWidth={2.2}
            />
            <Text style={[styles.mainTabText, mainTab === "create" && styles.mainTabTextActive]}>
              {editingDeal ? "Edit deal" : "New deal"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.mainTabBtn, mainTab === "running" && styles.mainTabBtnActive]}
            onPress={() => {
              goMainTab("running");
              loadRunningDeals();
            }}
            activeOpacity={0.88}
            accessibilityRole="tab"
            accessibilityState={{ selected: mainTab === "running" }}
            accessibilityLabel="All deals"
          >
            <ListChecks
              size={18}
              color={mainTab === "running" ? "#FFFFFF" : COFFEE_STREAK.textMuted}
              strokeWidth={2.2}
            />
            <Text style={[styles.mainTabText, mainTab === "running" && styles.mainTabTextActive]}>All deals</Text>
          </TouchableOpacity>
        </View>
      </View>

      {isApprovalPending ? (
        <View style={styles.pendingBanner}>
          <Text style={styles.pendingBannerTitle}>{approvalTitle}</Text>
          <Text style={styles.pendingBannerText}>{approvalMessage}</Text>
        </View>
      ) : null}

      {mainTab === "create" ? (
        <Text style={styles.contextLine} numberOfLines={2}>
          Add an image, optional text, and when the deal runs.
        </Text>
      ) : null}

      {mainTab === "running" ? (
        <View style={styles.runningWrap}>
          {!store?._id ? (
            noStoreRunning
          ) : loadingRunning && !refreshingRunning ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={BRAND_GREEN} />
              <Text style={styles.loadingSub}>Loading…</Text>
            </View>
          ) : (
            <SectionList
              sections={dealSections}
              keyExtractor={(item) => String((item as any)._id)}
              renderItem={renderRunningItem}
              renderSectionHeader={renderDealSectionHeader}
              stickySectionHeadersEnabled={false}
              contentContainerStyle={[
                styles.runningListContent,
                storeDeals.length === 0 && styles.runningListEmpty,
              ]}
              refreshControl={
                <RefreshControl
                  refreshing={refreshingRunning}
                  onRefresh={onRefreshRunning}
                  colors={[BRAND_GREEN]}
                  tintColor={BRAND_GREEN}
                />
              }
              ListEmptyComponent={runningEmpty}
            />
          )}
        </View>
      ) : (
        <>
          <View style={styles.subTabShell}>
            <View style={styles.subTabRow}>
              <TouchableOpacity
                style={[styles.subTabBtn, createSubTab === "upload" && styles.subTabBtnActive]}
                onPress={() => switchCreateSub("upload")}
                activeOpacity={0.88}
                accessibilityLabel="Upload photo from library"
              >
                <ImagePlus size={17} color={createSubTab === "upload" ? "#FFFFFF" : BRAND_GREEN} strokeWidth={2.2} />
                <Text style={[styles.subTabText, createSubTab === "upload" && styles.subTabTextActive]}>Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.subTabBtn, createSubTab === "generate" && styles.subTabBtnActive]}
                onPress={() => switchCreateSub("generate")}
                activeOpacity={0.88}
                accessibilityLabel="Generate with AI"
              >
                <Sparkles size={17} color={createSubTab === "generate" ? "#FFFFFF" : BRAND_GREEN} strokeWidth={2.2} />
                <Text style={[styles.subTabText, createSubTab === "generate" && styles.subTabTextActive]}>AI</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(28, insets.bottom + 24) },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          >
            {createSubTab === "upload" ? (
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardAccent} />
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.cardTitle}>Deal image</Text>
                    <Text style={styles.cardHint}>Wide images look best. You can change it before you publish.</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={onPickSingleImage}
                  disabled={isBusy || isApprovalPending}
                  activeOpacity={0.9}
                >
                  {isBusy && pickedFile && !uploadedImageUrl ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>{uploadedImageUrl ? "Replace" : "Choose photo"}</Text>
                  )}
                </TouchableOpacity>
                {uploadedImageUrl ? (
                  <View style={styles.previewBox}>
                    <View style={styles.previewImageWrap}>
                      <Image source={{ uri: uploadedImageUrl }} style={styles.previewImage} resizeMode="cover" />
                      <LinearGradient
                        colors={["transparent", "rgba(15,23,42,0.55)"]}
                        style={styles.previewGradient}
                      />
                    </View>
                    <TouchableOpacity
                      style={styles.clearPhotoBtn}
                      onPress={clearUploadImage}
                      disabled={isBusy || isApprovalPending}
                      activeOpacity={0.9}
                    >
                      <Text style={styles.clearPhotoText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardAccent, styles.cardAccentSecondary]} />
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.cardTitle}>AI image</Text>
                    <Text style={styles.cardHint}>Mention product, offer, and style. We create wide banners.</Text>
                  </View>
                </View>
                <Text style={styles.fieldLabel}>Prompt</Text>
                <TextInput
                  value={prompt}
                  onChangeText={setPrompt}
                  placeholder="e.g. 20% off pastries, warm morning light"
                  placeholderTextColor="#94A3B8"
                  style={styles.textArea}
                  multiline
                />
                <Text style={styles.fieldLabel}>Versions</Text>
                <View style={styles.chipRow}>
                  {[1, 2, 3, 4].map((n) => (
                    <TouchableOpacity
                      key={n}
                      style={[styles.chip, sampleCount === n && styles.chipActive]}
                      onPress={() => setSampleCount(n)}
                      disabled={isBusy || isApprovalPending}
                    >
                      <Text style={[styles.chipText, sampleCount === n && styles.chipTextActive]}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.cardHintSmall}>
                  Output matches the wide banner shape used on the Find app home feed.
                </Text>
                <TouchableOpacity
                  style={styles.aiBtn}
                  onPress={runGenerate}
                  disabled={isBusy || isApprovalPending}
                  activeOpacity={0.9}
                >
                  {isBusy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Sparkles size={18} color="#FFFFFF" strokeWidth={2.2} />
                      <Text style={styles.aiBtnText}>Generate options</Text>
                    </>
                  )}
                </TouchableOpacity>

                {generatedUrls.length > 0 ? (
                  <>
                    <View style={styles.selectHintRow}>
                      <View style={styles.selectHintDot} />
                      <Text style={styles.selectHint}>Tap one image to use for this deal</Text>
                    </View>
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
              <View style={styles.cardHeaderRow}>
                <View style={[styles.cardAccent, styles.cardAccentAmber]} />
                <View style={styles.cardHeaderText}>
                  <Text style={styles.cardTitle}>Text & schedule</Text>
                  <Text style={styles.cardHint}>Shown on the banner. Pick when the deal is live.</Text>
                </View>
              </View>
              <Text style={styles.fieldLabel}>Title</Text>
              <TextInput
                value={adTitle}
                onChangeText={setAdTitle}
                placeholder="e.g. Weekend breakfast deal"
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />
              <Text style={styles.fieldLabel}>Subtitle</Text>
              <TextInput
                value={adDescription}
                onChangeText={setAdDescription}
                placeholder="Short line under the title"
                placeholderTextColor="#94A3B8"
                style={styles.textArea}
                multiline
              />
              <Text style={styles.scheduleSectionLabel}>Schedule</Text>
              <TouchableOpacity
                style={styles.dateRow}
                onPress={() => openDatePicker("start")}
                disabled={isBusy || isApprovalPending}
                activeOpacity={0.75}
              >
                <View style={styles.dateRowLeft}>
                  <View style={styles.dateIconWrap}>
                    <Calendar size={18} color={BRAND_GREEN} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.dateLabel}>Starts</Text>
                </View>
                <View style={styles.dateRowRight}>
                  <Text style={styles.dateValue} numberOfLines={2}>
                    {startAt.toLocaleString()}
                  </Text>
                  <ChevronRight size={18} color="#94A3B8" strokeWidth={2.2} />
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dateRow, styles.dateRowLast]}
                onPress={() => openDatePicker("end")}
                disabled={isBusy || isApprovalPending}
                activeOpacity={0.75}
              >
                <View style={styles.dateRowLeft}>
                  <View style={styles.dateIconWrap}>
                    <Clock size={18} color={BRAND_GREEN} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.dateLabel}>Ends</Text>
                </View>
                <View style={styles.dateRowRight}>
                  <Text style={styles.dateValue} numberOfLines={2}>
                    {endAt.toLocaleString()}
                  </Text>
                  <ChevronRight size={18} color="#94A3B8" strokeWidth={2.2} />
                </View>
              </TouchableOpacity>
            </View>

            {!canCreate && !isBusy ? (
              <View style={styles.hintBanner}>
                <Text style={styles.hintBannerText}>
                  {createSubTab === "upload"
                    ? "Add a photo and set start and end times."
                    : "Generate, pick one image, then set dates."}
                </Text>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 2 }}>
              {editingDeal && (
                <TouchableOpacity
                  style={[styles.publishBtn, { flex: 1, backgroundColor: '#F1F5F9' }]}
                  onPress={() => {
                    setEditingDeal(null);
                    setAdTitle("");
                    setAdDescription("");
                    setPrompt("");
                    setPickedFile(null);
                    setUploadedImageUrl(null);
                    setGeneratedUrls([]);
                    setSelectedGeneratedUrl(null);
                    setStartAt(new Date());
                    setEndAt(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
                    goMainTab("running");
                  }}
                  activeOpacity={0.92}
                >
                  <View style={[styles.publishBtnGrad, { backgroundColor: '#F1F5F9' }]}>
                    <Text style={[styles.publishBtnText, { color: '#475569' }]}>Cancel</Text>
                  </View>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[
                  styles.publishBtn,
                  (!canCreate || isBusy || isApprovalPending) && styles.publishBtnDisabled,
                  { flex: editingDeal ? 2 : 1 }
                ]}
                onPress={onCreateDeal}
                disabled={!canCreate || isBusy || isApprovalPending}
                activeOpacity={0.92}
              >
                <LinearGradient
                  colors={
                    canCreate && !isBusy
                      ? [BRAND_GREEN_LIGHT, BRAND_GREEN]
                      : ["#94A3B8", "#64748B"]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.publishBtnGrad}
                >
                  {isBusy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Megaphone size={20} color="#FFFFFF" strokeWidth={2.2} />
                      <Text style={styles.publishBtnText}>{editingDeal ? "Update" : "Publish"}</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
          {Platform.OS === "ios" && iosPickerField != null ? (
            <DateTimePicker
              key={iosPickerField}
              value={iosPickerField === "start" ? startAt : endAt}
              mode="datetime"
              display="default"
              onChange={onIosPickerChange}
            />
          ) : null}
          {Platform.OS === "android" && androidPicker != null ? (
            <DateTimePicker
              key={`${androidPicker.target}-${androidPicker.phase}`}
              value={androidPicker.value}
              mode={androidPicker.phase}
              display="default"
              onChange={onAndroidPickerChange}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: PAGE_BG },
  mainTabShell: {
    marginHorizontal: 16,
    marginTop: -12,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 5,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(148,163,184,0.25)",
  },
  mainTabRow: { flexDirection: "row" },
  mainTabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    minHeight: 48,
  },
  mainTabBtnActive: { backgroundColor: BRAND_GREEN },
  mainTabText: { fontSize: 14, fontWeight: "700", color: COFFEE_STREAK.textMuted },
  mainTabTextActive: { color: "#FFFFFF" },
  pendingBanner: {
    backgroundColor: "#FEF3C7",
    borderColor: "#FDE68A",
    borderWidth: 1,
    borderRadius: 14,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pendingBannerTitle: {
    color: "#92400E",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 4,
  },
  pendingBannerText: {
    color: "#92400E",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
  },
  contextLine: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 2,
    fontSize: 13,
    fontWeight: "500",
    color: COFFEE_STREAK.textSecondary,
    lineHeight: 18,
    textAlign: "center",
  },
  subTabShell: { marginHorizontal: 16, marginTop: 12 },
  subTabRow: {
    flexDirection: "row",
    backgroundColor: "#ECFDF5",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(22, 101, 52, 0.12)",
  },
  subTabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 11,
    gap: 8,
    minHeight: 48,
  },
  subTabBtnActive: { backgroundColor: BRAND_GREEN },
  subTabText: { fontSize: 14, fontWeight: "700", color: BRAND_GREEN },
  subTabTextActive: { color: "#FFFFFF" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 14 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(226,232,240,0.9)",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  cardHeaderRow: { flexDirection: "row", marginBottom: 14 },
  cardAccent: {
    width: 4,
    borderRadius: 4,
    backgroundColor: BRAND_GREEN,
    marginRight: 12,
    minHeight: 48,
  },
  cardAccentSecondary: { backgroundColor: BRAND_GREEN_LIGHT },
  cardAccentAmber: { backgroundColor: COFFEE_STREAK.warningIcon },
  cardHeaderText: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A", marginBottom: 6, letterSpacing: -0.3 },
  cardHint: { fontSize: 13, color: "#475569", lineHeight: 19 },
  cardHintSmall: { fontSize: 12, color: "#64748B", marginBottom: 12, lineHeight: 17 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  scheduleSectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    marginTop: 6,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  primaryBtn: {
    backgroundColor: BRAND_GREEN,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
    minHeight: 50,
    justifyContent: "center",
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
  aiBtn: {
    backgroundColor: BRAND_GREEN_DARK,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    minHeight: 50,
  },
  aiBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
  previewBox: { marginTop: 16, borderRadius: 16, overflow: "hidden", backgroundColor: "#E2E8F0" },
  previewImageWrap: { position: "relative", borderRadius: 16, overflow: "hidden" },
  previewImage: { width: "100%", aspectRatio: 16 / 9 },
  previewGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 64,
  },
  clearPhotoBtn: { paddingVertical: 12, alignItems: "center", backgroundColor: "rgba(254,242,242,0.98)" },
  clearPhotoText: { color: "#B91C1C", fontWeight: "700", fontSize: 14 },
  textArea: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 14,
    minHeight: 108,
    textAlignVertical: "top",
    color: "#0F172A",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 14,
    backgroundColor: "#F8FAFC",
  },
  input: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    color: "#0F172A",
    marginBottom: 14,
    backgroundColor: "#F8FAFC",
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", marginBottom: 4 },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: "#FFFFFF",
    minWidth: 48,
    alignItems: "center",
  },
  chipActive: { backgroundColor: BRAND_GREEN, borderColor: BRAND_GREEN },
  chipText: { fontSize: 14, fontWeight: "700", color: "#334155" },
  chipTextActive: { color: "#FFFFFF" },
  selectHintRow: { flexDirection: "row", alignItems: "center", marginTop: 18, marginBottom: 8, gap: 8 },
  selectHintDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: BRAND_GREEN_LIGHT },
  selectHint: { fontSize: 13, fontWeight: "700", color: BRAND_GREEN, flex: 1 },
  genGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 6, marginHorizontal: -4 },
  genCell: { width: "50%", padding: 4 },
  genCellInner: {
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
    borderWidth: 2,
    borderColor: "transparent",
  },
  genCellInnerSelected: { borderColor: BRAND_GREEN },
  genImage: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#E2E8F0" },
  selectedBadge: {
    position: "absolute",
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: "rgba(22, 101, 52, 0.94)",
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
  },
  selectedBadgeText: { color: "#FFFFFF", fontWeight: "800", fontSize: 12 },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  dateRowLast: { borderBottomWidth: 0 },
  dateRowLeft: { flexDirection: "row", alignItems: "center", flexShrink: 0 },
  dateRowRight: { flexDirection: "row", alignItems: "center", flex: 1, justifyContent: "flex-end", marginLeft: 12, gap: 8 },
  dateIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  dateLabel: { fontSize: 15, fontWeight: "600", color: "#334155" },
  dateValue: { fontSize: 13, fontWeight: "600", color: "#0F172A", textAlign: "right", flex: 1 },
  hintBanner: {
    backgroundColor: COFFEE_STREAK.warning,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(180, 83, 9, 0.25)",
  },
  hintBannerText: {
    fontSize: 13,
    color: COFFEE_STREAK.warningIcon,
    lineHeight: 19,
    fontWeight: "600",
    textAlign: "center",
  },
  publishBtn: { borderRadius: 16, overflow: "hidden", marginTop: 2 },
  publishBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 17,
    minHeight: 56,
  },
  publishBtnDisabled: { opacity: 0.55 },
  publishBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 17, letterSpacing: -0.2 },
  runningWrap: { flex: 1 },
  runningListContent: { padding: 16, paddingBottom: 32 },
  runningListEmpty: { flexGrow: 1 },
  sectionHeader: {
    paddingBottom: 10,
    paddingTop: 4,
    marginBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.2,
  },
  sectionHeaderSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 16,
  },
  emptyRunningWrap: { alignItems: "center", paddingHorizontal: 28, paddingTop: 48, paddingBottom: 24 },
  emptyIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyIconCircleMuted: { backgroundColor: "#E2E8F0" },
  emptyRunningTitle: { fontSize: 19, fontWeight: "800", color: "#0F172A", marginBottom: 10, textAlign: "center" },
  emptyRunningSub: { fontSize: 15, color: "#64748B", lineHeight: 22, textAlign: "center" },
  loadingSub: { marginTop: 14, fontSize: 14, color: "#64748B", fontWeight: "600" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 48 },
  dealCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(226,232,240,0.95)",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  dealThumb: { width: 80, height: 80, borderRadius: 14, backgroundColor: "#F1F5F9" },
  dealThumbPlaceholder: {
    backgroundColor: "#EEF2F6",
    alignItems: "center",
    justifyContent: "center",
  },
  dealCardBody: { flex: 1, marginLeft: 14, minWidth: 0 },
  dealTitleStack: {
    gap: 6,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  statusPillLive: { backgroundColor: "#DCFCE7" },
  statusPillUpcoming: { backgroundColor: "#E0F2FE" },
  statusPillEnded: { backgroundColor: "#F1F5F9" },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#16A34A" },
  statusPillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  statusPillTextLive: { color: "#166534" },
  statusPillTextUpcoming: { color: "#0369A1" },
  statusPillTextEnded: { color: "#64748B" },
  dealName: { fontSize: 16, fontWeight: "700", color: "#0F172A", letterSpacing: -0.2 },
  dealMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  dealMeta: { fontSize: 13, color: "#64748B", flex: 1 },
  dealActionButtons: {
    flexDirection: "row",
    gap: 8,
  },
  dealEditBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#F0FDF4",
    alignItems: "center",
    justifyContent: "center",
  },
  dealDeleteBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
  },
});
