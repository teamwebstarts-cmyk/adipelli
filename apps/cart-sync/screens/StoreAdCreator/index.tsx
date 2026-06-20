import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
  StyleSheet,
  Platform,
  SectionList,
  RefreshControl,
  Pressable,
  useWindowDimensions,
  KeyboardAvoidingView,
} from "react-native";
import Alert from "../../utils/figmaAlert";
import { getUserFriendlyErrorMessage } from "../../utils/errorHandler";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Calendar } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { pickPhotoForStore, validateFileSize, PickedFile } from "../../utils/imagePickerHelper";
import { adCampaignService, uploadService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { useHardwareBack } from "../../hooks/useHardwareBack";
import { IAdCampaign } from "@adipeli/shared-types/src/adCampaign";
import { FigmaPrimaryButtonFill } from "../../components/FigmaPrimaryButtonFill";
import {
  DEALS_ASSETS,
  DEALS_C,
  dealsSharedStyles as shared,
  fieldShadow,
  formatDealDateTime,
  u,
} from "./storeAdCreatorTheme";
import {
  SpecialDealsStatusBar,
  StoreAdCreatorFigmaHeader,
  useStoreAdCreatorHeaderMetrics,
} from "./StoreAdCreatorFigmaHeader";
import { StoreDealListCard } from "./StoreDealListCard";
import { StoreDealsEmptyState } from "./StoreDealsEmptyState";
import {
  DealsAiTabIcon,
  DealsChoosePhotoIcon,
  DealsPhotoTabIcon,
  FIGMA_DEALS_AI_ICON_H_PT,
  FIGMA_DEALS_AI_ICON_W_PT,
  FIGMA_DEALS_CHOOSE_PHOTO_ICON_PT,
  FIGMA_DEALS_PHOTO_ICON_PT,
} from "./storeAdCreatorSvgAssets";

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

function FigmaCtaButton({
  label,
  onPress,
  disabled,
  busy,
  sx,
  width,
  height = 50,
  stretch,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  sx: number;
  width: number;
  height?: number;
  stretch?: boolean;
}) {
  const h = u(height, sx);
  const r = u(10, sx);
  const isInactive = Boolean(disabled || busy);
  return (
    <Pressable
      onPress={onPress}
      disabled={isInactive}
      style={({ pressed }) => [
        styles.ctaShell,
        {
          width: stretch ? "100%" : width,
          height: h,
          borderRadius: r,
          opacity: pressed && !disabled ? 0.92 : 1,
        },
      ]}
    >
      <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
      {busy ? (
        <ActivityIndicator color="#FFFFFF" size="small" style={{ zIndex: 1 }} />
      ) : (
        <Text style={[shared.ctaLabel, { fontSize: u(16, sx), lineHeight: u(23, sx) }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export default function StoreAdCreatorScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const { sx, headerBlockH, headerImgH, insetX, contentW, stickyHeaderH } =
    useStoreAdCreatorHeaderMetrics(screenW, insets.top);

  const { store, user } = useAuth();
  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      (navigation as any).navigate("AppTabs", { screen: "profile" });
    }
  }, [navigation]);

  useHardwareBack(handleBack);

  const isApprovalPending = !store ? false : !store.verified;
  const approvalTitle = "Pending approval";
  const approvalMessage =
    "Your shop is pending admin approval. This feature unlocks after approval.";

  const [mainTab, setMainTab] = useState<MainTab>("create");
  const [createSubTab, setCreateSubTab] = useState<CreateSubTab>("upload");
  const [editingDeal, setEditingDeal] = useState<IAdCampaign | null>(null);

  const [pickedFile, setPickedFile] = useState<PickedFile | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  const [prompt, setPrompt] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [generatedUrls, setGeneratedUrls] = useState<string[]>([]);
  const [selectedGeneratedUrl, setSelectedGeneratedUrl] = useState<string | null>(null);
  const [sampleCount, setSampleCount] = useState(3);

  const [adTitle, setAdTitle] = useState("");
  const [adDescription, setAdDescription] = useState("");
  const [startAt, setStartAt] = useState<Date>(new Date());
  const [endAt, setEndAt] = useState<Date>(() => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

  const [iosPickerField, setIosPickerField] = useState<null | "start" | "end">(null);
  const [androidPicker, setAndroidPicker] = useState<null | {
    target: "start" | "end";
    phase: "date" | "time";
    value: Date;
  }>(null);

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
    const file = await pickPhotoForStore({
      allowsEditing: true,
      aspect: [16, 9],
    });
    if (!file) return;
    if (!validateFileSize(file, 5)) return;
    setPickedFile(file);
    setUploadedImageUrl(null);
    setIsBusy(true);
    try {
      const up = await uploadService.uploadFile(file);
      if (!up?.url) throw new Error("Upload failed");
      setUploadedImageUrl(up.url);
    } catch (e: any) {
      Alert.alert("Upload failed", getUserFriendlyErrorMessage(e));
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
      Alert.alert("Could not generate", getUserFriendlyErrorMessage(e));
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
      const payload = {
        name: finalTitle,
        // Verified store owners create campaigns that go live immediately.
        // The store.verified gate (isApprovalPending) already ensures only
        // legitimate stores can publish. Admin can always delete/reject later.
        status: "running" as const,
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
      Alert.alert("Could not create deal", getUserFriendlyErrorMessage(e));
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
            Alert.alert("Delete failed", getUserFriendlyErrorMessage(e));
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
    setEndAt(
      deal.endAt ? new Date(deal.endAt as any) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    );

    const uri = thumbFromDeal(deal);
    setUploadedImageUrl(uri || null);
    setPickedFile(null);
    setGeneratedUrls([]);
    setSelectedGeneratedUrl(null);

    switchCreateSub("upload");
    goMainTab("create");
  };

  const resetCreateForm = () => {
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
  };

  const renderRunningItem = ({ item, index }: { item: IAdCampaign; index: number }) => {
    const uri = thumbFromDeal(item);
    const phase = classifyDeal(item);
    const startStr = item.startAt ? formatDealDateTime(new Date(item.startAt as any)) : "—";
    const endStr = item.endAt ? formatDealDateTime(new Date(item.endAt as any)) : "—";
    const metaLine =
      phase === "live"
        ? `Ends ${endStr}`
        : phase === "upcoming"
          ? `Starts ${startStr}`
          : `Ended ${endStr}`;
    return (
      <StoreDealListCard
        item={item}
        phase={phase}
        imageUri={uri}
        metaLine={metaLine}
        sx={sx}
        contentW={contentW}
        marginTop={index === 0 ? u(12, sx) : u(14, sx)}
        disabled={isBusy || isApprovalPending}
        onEdit={() => onEditDeal(item)}
        onDelete={() => confirmDeleteDeal(item)}
      />
    );
  };

  const renderDealSectionHeader = ({
    section,
  }: {
    section: { title: string; subtitle?: string };
  }) => (
    <View
      style={{
        width: contentW,
        alignSelf: "center",
        paddingTop: u(20, sx),
        paddingBottom: u(6, sx),
      }}
    >
      <Text
        style={{
          fontFamily: "Parkinsans_600SemiBold",
          fontSize: u(18, sx),
          lineHeight: u(24, sx),
          color: DEALS_C.primaryText,
          textTransform: "capitalize",
        }}
      >
        {section.title}
      </Text>
      {section.subtitle ? (
        <Text
          style={{
            fontFamily: "Parkinsans_400Regular",
            fontSize: u(12, sx),
            lineHeight: u(17, sx),
            color: DEALS_C.hint,
            marginTop: u(4, sx),
            textTransform: "capitalize",
          }}
        >
          {section.subtitle}
        </Text>
      ) : null}
    </View>
  );

  const validationHint =
    createSubTab === "upload"
      ? "Add a photo and set start and end times."
      : "Generate, pick one image, then set dates.";

  const bodyGradH = screenW * (1040 / 428);
  const scrollMinHeight = Math.max(screenH, headerBlockH + u(600, sx));
  const pendingBannerH = isApprovalPending ? u(12, sx) + u(52, sx) : 0;
  const dealsEmptyMinH = Math.max(
    u(280, sx),
    screenH - stickyHeaderH - pendingBannerH - Math.max(insets.bottom, u(32, sx)),
  );

  const onSelectMainTab = (tab: MainTab) => {
    if (tab === "running") {
      goMainTab("running");
      loadRunningDeals();
    } else if (mainTab !== "create") {
      goMainTab("create");
    }
  };

  const renderCreateSubTabs = () => {
    const halfW = (contentW - u(1, sx)) / 2;
    return (
      <View
        style={[
          styles.subTabOuter,
          {
            width: contentW,
            marginLeft: insetX,
            marginTop: u(16, sx),
            height: u(60, sx),
            borderRadius: u(10, sx),
            borderWidth: 1,
          },
          fieldShadow(0.62),
        ]}
      >
        <Pressable
          onPress={() => switchCreateSub("upload")}
          style={[
            styles.subTabHalf,
            createSubTab === "upload" && styles.subTabHalfActive,
            {
              width: halfW,
              height: u(60, sx),
              borderRadius: u(10, sx),
            },
          ]}
        >
          <DealsPhotoTabIcon
            size={u(FIGMA_DEALS_PHOTO_ICON_PT, sx)}
            active={createSubTab === "upload"}
          />
          <Text
            style={[
              styles.subTabLabel,
              {
                fontSize: u(14, sx),
                color: createSubTab === "upload" ? "#FFFFFF" : DEALS_C.primaryText,
                fontFamily:
                  createSubTab === "upload" ? "Parkinsans_500Medium" : "Parkinsans_400Regular",
              },
            ]}
          >
            Photo
          </Text>
        </Pressable>
        <Pressable
          onPress={() => switchCreateSub("generate")}
          style={[
            styles.subTabHalf,
            createSubTab === "generate" && styles.subTabHalfActive,
            {
              width: halfW,
              height: u(60, sx),
              borderRadius: u(10, sx),
            },
          ]}
        >
          <DealsAiTabIcon
            width={u(FIGMA_DEALS_AI_ICON_W_PT, sx)}
            height={u(FIGMA_DEALS_AI_ICON_H_PT, sx)}
            active={createSubTab === "generate"}
          />
          <Text
            style={[
              styles.subTabLabel,
              {
                fontSize: u(14, sx),
                color: createSubTab === "generate" ? "#FFFFFF" : DEALS_C.tabInactive,
              },
            ]}
          >
            AI
          </Text>
        </Pressable>
      </View>
    );
  };

  const renderUploadZone = () => {
    const zoneH = u(130, sx);
    const uploading = isBusy && pickedFile && !uploadedImageUrl;
    const displayUri = uploadedImageUrl || pickedFile?.uri;
    return (
      <Pressable
        onPress={onPickSingleImage}
        disabled={isBusy || isApprovalPending}
        style={[
          styles.uploadZone,
          {
            width: contentW,
            marginLeft: insetX,
            marginTop: u(14, sx),
            minHeight: zoneH,
            height: zoneH,
            borderRadius: u(10, sx),
            borderWidth: 1,
            paddingVertical: displayUri ? 0 : u(16, sx),
            paddingHorizontal: displayUri ? 0 : u(16, sx),
          },
          fieldShadow(0.62),
        ]}
      >
        {displayUri ? (
          <View style={{ width: "100%", height: "100%", position: "relative", justifyContent: "center", alignItems: "center" }}>
            <Image
              source={{ uri: displayUri }}
              style={{
                width: contentW - 2,
                height: zoneH - 2,
                borderRadius: u(9, sx),
              }}
              resizeMode="cover"
            />
            {uploading && (
              <View
                style={[
                  StyleSheet.absoluteFillObject,
                  {
                    backgroundColor: "rgba(0, 0, 0, 0.4)",
                    justifyContent: "center",
                    alignItems: "center",
                    borderRadius: u(9, sx),
                  },
                ]}
              >
                <ActivityIndicator size="large" color="#ffffff" />
                <Text
                  style={{
                    color: "#ffffff",
                    marginTop: u(8, sx),
                    fontSize: u(12, sx),
                    fontFamily: "Parkinsans_600SemiBold",
                  }}
                >
                  Uploading...
                </Text>
              </View>
            )}
          </View>
        ) : (
          <>
            <DealsChoosePhotoIcon size={u(FIGMA_DEALS_CHOOSE_PHOTO_ICON_PT, sx)} />
            <Text
              style={[
                shared.sectionTitle,
                { fontSize: u(14, sx), marginTop: u(10, sx), textAlign: "center" },
              ]}
            >
              Choose Photo
            </Text>
            <Text
              style={[
                shared.sectionHint,
                {
                  fontSize: u(11, sx),
                  marginTop: u(4, sx),
                  textAlign: "center",
                  color: DEALS_C.tabInactive,
                },
              ]}
            >
              Add a clear and professional photo
            </Text>
          </>
        )}
      </Pressable>
    );
  };

  const renderFormField = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    placeholder: string,
    multiline = false
  ) => (
    <View style={{ marginTop: u(20, sx), paddingHorizontal: insetX }}>
      <Text style={[shared.fieldLabel, { fontSize: u(16, sx), marginBottom: u(10, sx) }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={DEALS_C.placeholder}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        style={[
          shared.input,
          {
            width: contentW,
            minHeight: multiline ? u(120, sx) : u(55, sx),
            borderRadius: u(10, sx),
            paddingHorizontal: u(22, sx),
            paddingTop: multiline ? u(14, sx) : u(14, sx),
            paddingBottom: multiline ? u(14, sx) : u(14, sx),
            fontSize: u(16, sx),
          },
          fieldShadow(0.25),
        ]}
      />
    </View>
  );

  const renderDateField = (label: string, value: Date, field: "start" | "end") => (
    <View style={{ marginTop: u(20, sx), paddingHorizontal: insetX }}>
      <Text style={[shared.fieldLabel, { fontSize: u(16, sx), marginBottom: u(10, sx) }]}>{label}</Text>
      <Pressable
        onPress={() => openDatePicker(field)}
        disabled={isBusy || isApprovalPending}
        style={[
          shared.input,
          styles.dateField,
          {
            width: contentW,
            height: u(55, sx),
            borderRadius: u(10, sx),
            paddingHorizontal: u(22, sx),
          },
          fieldShadow(0.25),
        ]}
      >
        <Text style={{ fontFamily: "Parkinsans_400Regular", fontSize: u(16, sx), color: DEALS_C.primaryText, flex: 1 }}>
          {formatDealDateTime(value)}
        </Text>
        <Calendar size={u(18, sx)} color={DEALS_C.tabInactive} strokeWidth={2} />
      </Pressable>
    </View>
  );

  return (
    <View style={styles.screen}>
      <SpecialDealsStatusBar />

      <StoreAdCreatorFigmaHeader
        screenW={screenW}
        sx={sx}
        insetX={insetX}
        headerBlockH={headerBlockH}
        headerImgH={headerImgH}
        insetsTop={insets.top}
        mainTab={mainTab}
        editingDeal={!!editingDeal}
        onBack={handleBack}
        onSelectTab={onSelectMainTab}
      />

      {isApprovalPending ? (
        <View
          style={[
            styles.pendingBanner,
            { marginHorizontal: insetX, marginTop: u(12, sx), borderRadius: u(10, sx) },
          ]}
        >
          <Text style={[styles.pendingBannerTitle, { fontSize: u(13, sx) }]}>{approvalTitle}</Text>
          <Text style={[styles.pendingBannerText, { fontSize: u(12, sx) }]}>{approvalMessage}</Text>
        </View>
      ) : null}

      {mainTab === "running" ? (
        <View style={styles.runningWrap}>
          <View style={[styles.runningGrad, { width: screenW }]} pointerEvents="none">
            <Image
              source={DEALS_ASSETS.bodyGradientBg}
              style={{ width: screenW, height: bodyGradH }}
              resizeMode="cover"
            />
          </View>
          {!store?._id ? (
            <StoreDealsEmptyState
              sx={sx}
              minHeight={dealsEmptyMinH}
              maxWidth={contentW}
              variant="finishSetup"
            />
          ) : loadingRunning && !refreshingRunning ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={DEALS_C.headerGreen} />
              <Text style={[styles.loadingSub, { fontSize: u(14, sx), marginTop: u(12, sx) }]}>
                Loading…
              </Text>
            </View>
          ) : (
            <SectionList
              sections={dealSections}
              keyExtractor={(item) => String((item as any)._id)}
              renderItem={renderRunningItem}
              renderSectionHeader={renderDealSectionHeader}
              stickySectionHeadersEnabled={false}
              style={{ flex: 1 }}
              contentContainerStyle={[
                styles.runningListContent,
                {
                  paddingTop: u(8, sx),
                  paddingBottom: Math.max(insets.bottom, u(32, sx)),
                },
                storeDeals.length === 0 && styles.runningListEmpty,
              ]}
              refreshControl={
                <RefreshControl
                  refreshing={refreshingRunning}
                  onRefresh={onRefreshRunning}
                  colors={[DEALS_C.headerGreen]}
                  tintColor={DEALS_C.headerGreen}
                />
              }
              ListEmptyComponent={
                <StoreDealsEmptyState sx={sx} minHeight={dealsEmptyMinH} maxWidth={contentW} />
              }
            />
          )}
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
        >
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              minHeight: scrollMinHeight,
              paddingBottom: Math.max(insets.bottom, u(32, sx)),
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          >
            <View style={{ height: bodyGradH, width: screenW, position: "absolute", top: 0, left: 0 }} pointerEvents="none">
              <Image
                source={DEALS_ASSETS.bodyGradientBg}
                style={{ width: screenW, height: bodyGradH }}
                resizeMode="cover"
              />
            </View>

            <Text
              style={[
                styles.contextLine,
                {
                  fontSize: u(14, sx),
                  marginTop: u(14, sx),
                  paddingHorizontal: insetX,
                  lineHeight: u(20, sx),
                },
              ]}
            >
              Add an image, optional text, and when the deal runs.
            </Text>

            {renderCreateSubTabs()}

            {createSubTab === "upload" ? (
              <>
                <View style={{ paddingHorizontal: insetX, marginTop: u(24, sx) }}>
                  <Text style={[shared.sectionTitle, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>
                    Deal Image
                  </Text>
                  <Text
                    style={[
                      shared.sectionHint,
                      { fontSize: u(12, sx), lineHeight: u(17, sx), marginTop: u(6, sx) },
                    ]}
                  >
                    Wide image look best. You can change it before you publish.
                  </Text>
                </View>
                {renderUploadZone()}
                {uploadedImageUrl ? (
                  <View style={{ alignItems: "center", marginTop: u(12, sx) }}>
                    <FigmaCtaButton
                      label="Replace Photo"
                      onPress={onPickSingleImage}
                      disabled={isBusy || isApprovalPending}
                      busy={isBusy && !!pickedFile}
                      sx={sx}
                      width={contentW}
                    />
                    <Pressable onPress={clearUploadImage} style={{ marginTop: u(10, sx) }} disabled={isBusy}>
                      <Text
                        style={{
                          fontFamily: "Parkinsans_500Medium",
                          fontSize: u(13, sx),
                          color: "#DC2626",
                        }}
                      >
                        Remove
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </>
            ) : (
              <>
                <View style={{ paddingHorizontal: insetX, marginTop: u(24, sx) }}>
                  <Text style={[shared.sectionTitle, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>
                    AI Image
                  </Text>
                  <Text
                    style={[
                      shared.sectionHint,
                      { fontSize: u(12, sx), lineHeight: u(17, sx), marginTop: u(6, sx) },
                    ]}
                  >
                    Mention product, offer, and style. We create wide banners.
                  </Text>
                </View>
                <View style={{ marginTop: u(14, sx), paddingHorizontal: insetX }}>
                  <Text style={[shared.fieldLabel, { fontSize: u(16, sx), marginBottom: u(10, sx) }]}>
                    Prompt
                  </Text>
                  <TextInput
                    value={prompt}
                    onChangeText={setPrompt}
                    placeholder="e.g. 20% off pastries, warm morning light"
                    placeholderTextColor={DEALS_C.placeholder}
                    multiline
                    textAlignVertical="top"
                    style={[
                      shared.input,
                      {
                        width: contentW,
                        minHeight: u(108, sx),
                        borderRadius: u(10, sx),
                        paddingHorizontal: u(22, sx),
                        paddingTop: u(14, sx),
                        fontSize: u(16, sx),
                      },
                      fieldShadow(0.25),
                    ]}
                  />
                </View>
                <View style={{ marginTop: u(16, sx), paddingHorizontal: insetX }}>
                  <Text style={[shared.fieldLabel, { fontSize: u(16, sx), marginBottom: u(10, sx) }]}>
                    Versions
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: u(8, sx) }}>
                    {[1, 2, 3, 4].map((n) => {
                      const active = sampleCount === n;
                      return (
                        <Pressable
                          key={n}
                          onPress={() => setSampleCount(n)}
                          disabled={isBusy || isApprovalPending}
                          style={[
                            styles.versionChip,
                            {
                              minWidth: u(48, sx),
                              paddingVertical: u(10, sx),
                              paddingHorizontal: u(16, sx),
                              borderRadius: u(999, sx),
                              borderWidth: 1,
                              borderColor: active ? DEALS_C.headerGreen : DEALS_C.fieldBorder,
                              backgroundColor: active ? DEALS_C.headerGreen : "#FFFFFF",
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontFamily: "Parkinsans_600SemiBold",
                              fontSize: u(14, sx),
                              color: active ? "#FFFFFF" : DEALS_C.primaryText,
                            }}
                          >
                            {n}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Text
                    style={[
                      shared.sectionHint,
                      { fontSize: u(12, sx), marginTop: u(10, sx), lineHeight: u(17, sx) },
                    ]}
                  >
                    Output matches the wide banner shape used on the Find app home feed.
                  </Text>
                </View>
                <View style={{ alignItems: "center", marginTop: u(14, sx) }}>
                  <FigmaCtaButton
                    label="Generate Options"
                    onPress={runGenerate}
                    disabled={isApprovalPending}
                    busy={isBusy}
                    sx={sx}
                    width={contentW}
                  />
                </View>
                {generatedUrls.length > 0 ? (
                  <View style={{ paddingHorizontal: insetX, marginTop: u(18, sx) }}>
                    <Text
                      style={{
                        fontFamily: "Parkinsans_600SemiBold",
                        fontSize: u(13, sx),
                        color: DEALS_C.headerGreen,
                        marginBottom: u(10, sx),
                      }}
                    >
                      Tap one image to use for this deal
                    </Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -u(4, sx) }}>
                      {generatedUrls.map((url) => {
                        const selected = selectedGeneratedUrl === url;
                        return (
                          <View key={url} style={{ width: "50%", padding: u(4, sx) }}>
                            <Pressable
                              onPress={() => setSelectedGeneratedUrl(url)}
                              style={[
                                styles.genCell,
                                {
                                  borderRadius: u(10, sx),
                                  borderWidth: selected ? 2 : 0,
                                  borderColor: DEALS_C.uploadBorder,
                                },
                              ]}
                            >
                              <Image
                                source={{ uri: url }}
                                style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: u(8, sx) }}
                                resizeMode="cover"
                              />
                              {selected ? (
                                <View
                                  style={[
                                    styles.selectedBadge,
                                    {
                                      bottom: u(8, sx),
                                      left: u(8, sx),
                                      right: u(8, sx),
                                      borderRadius: u(8, sx),
                                      paddingVertical: u(6, sx),
                                    },
                                  ]}
                                >
                                  <Text
                                    style={{
                                      fontFamily: "Parkinsans_600SemiBold",
                                      fontSize: u(12, sx),
                                      color: "#FFFFFF",
                                    }}
                                  >
                                    Selected
                                  </Text>
                                </View>
                              ) : null}
                            </Pressable>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </>
            )}

            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: DEALS_C.divider,
                marginTop: u(28, sx),
                marginHorizontal: 0,
              }}
            />

            <View style={{ paddingHorizontal: insetX, marginTop: u(24, sx) }}>
              <Text style={[shared.sectionTitle, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>
                Text & Schedule
              </Text>
              <Text
                style={[
                  shared.sectionHint,
                  { fontSize: u(12, sx), lineHeight: u(17, sx), marginTop: u(6, sx) },
                ]}
              >
                Shown on the banner. Pick when the deal is live.
              </Text>
            </View>

            {renderFormField("Title", adTitle, setAdTitle, "e.g. weekend breakfast deal")}
            {renderFormField("Subtitle", adDescription, setAdDescription, "short line under the title", true)}
            {renderDateField("Starts", startAt, "start")}
            {renderDateField("Ends", endAt, "end")}

            {!canCreate && !isBusy ? (
              <View
                style={[
                  styles.validationBanner,
                  {
                    width: contentW,
                    marginLeft: insetX,
                    marginTop: u(16, sx),
                    borderRadius: u(10, sx),
                    paddingVertical: u(14, sx),
                    paddingHorizontal: u(16, sx),
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: "Parkinsans_400Regular",
                    fontSize: u(16, sx),
                    color: DEALS_C.warningText,
                    textAlign: "center",
                  }}
                >
                  {validationHint}
                </Text>
              </View>
            ) : null}

            <View
              style={{
                flexDirection: "row",
                gap: u(12, sx),
                paddingHorizontal: insetX,
                marginTop: u(20, sx),
                alignItems: "center",
              }}
            >
              {editingDeal ? (
                <Pressable
                  onPress={() => {
                    resetCreateForm();
                    goMainTab("running");
                  }}
                  style={[
                    styles.secondaryBtn,
                    {
                      flex: 1,
                      height: u(50, sx),
                      borderRadius: u(10, sx),
                      borderWidth: 1,
                      borderColor: "rgba(8, 59, 48, 0.17)",
                    },
                  ]}
                >
                  <Text style={[shared.secondaryCtaLabel, { fontSize: u(14, sx) }]}>Cancel</Text>
                </Pressable>
              ) : null}
              <View style={{ flex: editingDeal ? 2 : 1 }}>
                <FigmaCtaButton
                  label={editingDeal ? "Update" : "Publish"}
                  onPress={onCreateDeal}
                  disabled={!canCreate || isApprovalPending}
                  busy={isBusy}
                  sx={sx}
                  width={contentW}
                  height={55}
                  stretch
                />
              </View>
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
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: DEALS_C.screenBg },
  contextLine: {
    fontFamily: "Parkinsans_400Regular",
    color: DEALS_C.context,
    textAlign: "center",
  },
  subTabOuter: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderColor: DEALS_C.divider,
    overflow: "hidden",
  },
  subTabHalf: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
  },
  subTabHalfActive: {
    backgroundColor: DEALS_C.headerGreen,
  },
  subTabLabel: { fontFamily: "Parkinsans_400Regular" },
  uploadZone: {
    backgroundColor: "#FFFFFF",
    borderColor: DEALS_C.uploadBorder,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  uploadIconBox: {
    backgroundColor: DEALS_C.uploadIconBg,
    borderWidth: 1,
    borderColor: DEALS_C.uploadIconBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaShell: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  dateField: {
    flexDirection: "row",
    alignItems: "center",
  },
  validationBanner: {
    backgroundColor: DEALS_C.warningBg,
    borderColor: DEALS_C.warningBorder,
  },
  secondaryBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  versionChip: { alignItems: "center" },
  genCell: { overflow: "hidden", position: "relative" },
  selectedBadge: {
    position: "absolute",
    backgroundColor: "rgba(8, 59, 48, 0.94)",
    alignItems: "center",
  },
  pendingBanner: {
    backgroundColor: DEALS_C.warningBg,
    borderColor: DEALS_C.warningBorder,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pendingBannerTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: DEALS_C.warningText,
    marginBottom: 4,
  },
  pendingBannerText: {
    fontFamily: "Parkinsans_400Regular",
    color: DEALS_C.warningText,
    lineHeight: 17,
  },
  runningWrap: { flex: 1, backgroundColor: DEALS_C.screenBg },
  runningGrad: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  runningListContent: { zIndex: 1 },
  runningListEmpty: { flexGrow: 1, justifyContent: 'center' },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 48, zIndex: 1 },
  loadingSub: { fontFamily: "Parkinsans_400Regular", color: DEALS_C.tabInactive },
});
