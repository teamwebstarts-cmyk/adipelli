import React, { useCallback, useMemo, useState, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  LayoutAnimation,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
  useWindowDimensions,
  Image,
  Pressable,
} from "react-native";
import Alert from "../../utils/figmaAlert";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { CheckCircle2, ChevronDown } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { streakService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import type { OwnerStreakDashboard } from "../../services/streak";
import { FigmaPrimaryButtonFill } from "../../components/FigmaPrimaryButtonFill";
import {
  CoffeeStreakFigmaHeader,
  useCoffeeStreakHeaderMetrics,
} from "./CoffeeStreakFigmaHeader";
import {
  CsBuyAtShopIcon,
  CsDay7ScanIcon,
  CsHowItWorksIcon,
  CsReceiptNamesIcon,
  CsRunningIcon,
  CsSaveIcon,
  CsScanReceiptIcon,
  CsScanReceiptIconBg,
  CsSixDaysStraightIcon,
} from "./coffeeStreakAssets";
import {
  CS_FIGMA,
  CS_FIGMA_ASSETS,
  csSharedStyles as shared,
  csU,
} from "./coffeeStreakFigmaTheme";
import { ProductDetailShadowCard } from "../Inventory/ProductDetailShadowCard";

/** Space for bottom Scan + Activity bar (above safe area) */
const BOTTOM_BAR_INNER_HEIGHT = 56;

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type DashboardState = OwnerStreakDashboard | null;

export default function CoffeeStreakProgramScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const { sx, headerBlockH, headerImgH, insetX, contentW } = useCoffeeStreakHeaderMetrics(
    screenW,
    insets.top,
    { withStats: true }
  );
  const bodyGradH = screenW * (1040 / 428);
  const { store: authStore, isLoading: authLoading } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardState>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toggleLoading, setToggleLoading] = useState<Record<string, boolean>>(
    {}
  );
  const [configLoading, setConfigLoading] = useState<Record<string, boolean>>(
    {}
  );
  const [aliasDrafts, setAliasDrafts] = useState<Record<string, string>>({});
  const [expandedHowItWorks, setExpandedHowItWorks] = useState(false);
  const [showAliasConfig, setShowAliasConfig] = useState(false);
  const howItWorksAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const startPulse = useCallback(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.28,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  const loadDashboard = useCallback(
    async (showSpinner = true) => {
      try {
        if (showSpinner) setLoading(true);
        const data = await streakService.getOwnerDashboard();
        setDashboard(data);
        setAliasDrafts(
          Object.fromEntries(
            (data?.stores || []).map((store) => [
              store._id?.toString() || "",
              (store.streakConfig?.aliases || []).join(", "),
            ])
          )
        );
      } catch (error: any) {
        Alert.alert(
          "Coffee Streak",
          error?.response?.data?.message ||
          error?.message ||
          "Could not load data."
        );
      } finally {
        if (showSpinner) setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useFocusEffect(
    useCallback(() => {
      loadDashboard(true);
      startPulse();
    }, [loadDashboard, startPulse])
  );

  const stats = dashboard?.stats || {
    active: 0,
    today: 0,
    redeemed: 0,
    pending: 0,
  };

  const stores = dashboard?.stores || [];
  const store = stores[0] || null;
  const storeId = store?._id?.toString() || "";
  const isStreakActive = !!store?.isStreakPartner;
  const isApprovalPending = !authLoading && !!authStore && !authStore.verified;
  const approvalTitle = "Pending approval";
  const approvalMessage =
    "Your shop is pending admin approval. This feature unlocks after approval.";

  const howItWorks = useMemo(
    () => [
      {
        title: "Buy at your shop",
        desc: "Coffee or tea.",
        Icon: CsBuyAtShopIcon,
        iconSize: 37,
      },
      {
        title: "Scan receipt",
        desc: "In Find — once per day.",
        Icon: CsScanReceiptIcon,
        IconBg: CsScanReceiptIconBg,
        iconSize: 37,
      },
      {
        title: "6 days straight",
        desc: "Then a free drink unlocks.",
        Icon: CsSixDaysStraightIcon,
        iconSize: 37,
      },
      {
        title: "Day 7: you scan them",
        desc: "They show a barcode — use Scan below.",
        Icon: CsDay7ScanIcon,
        iconSize: 37,
      },
    ],
    []
  );

  const toggleHowItWorks = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const toValue = expandedHowItWorks ? 0 : 1;
    setExpandedHowItWorks(!expandedHowItWorks);
    Animated.spring(howItWorksAnim, {
      toValue,
      tension: 50,
      friction: 9,
      useNativeDriver: false,
    }).start();
  };

  const toggleAliasConfig = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowAliasConfig(!showAliasConfig);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboard(false);
  };

  const handleToggle = async (sid: string, enabled: boolean) => {
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    const previousStores = stores;
    setToggleLoading((current) => ({ ...current, [sid]: true }));
    setDashboard((current) =>
      current
        ? {
          ...current,
          stores: current.stores.map((s) =>
            s._id?.toString() === sid
              ? { ...s, isStreakPartner: enabled }
              : s
          ),
        }
        : current
    );

    try {
      await streakService.toggleStore(sid, enabled);
      await loadDashboard(false);
    } catch (error: any) {
      setDashboard((current) =>
        current ? { ...current, stores: previousStores } : current
      );
      Alert.alert(
        "Coffee Streak",
        error?.response?.data?.message ||
        error?.message ||
        "Could not update program."
      );
    } finally {
      setToggleLoading((current) => ({ ...current, [sid]: false }));
    }
  };

  const handleSaveAliases = async (sid: string) => {
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    const aliases = (aliasDrafts[sid] || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    const currentStore = (dashboard?.stores || []).find(
      (s) => s._id?.toString() === sid
    );
    const currentEnabled = !!currentStore?.isStreakPartner;

    try {
      setConfigLoading((current) => ({ ...current, [sid]: true }));
      await streakService.toggleStore(sid, currentEnabled, { aliases });
      await loadDashboard(false);
      Alert.alert("Saved", "Receipt names updated.");
    } catch (error: any) {
      Alert.alert(
        "Coffee Streak",
        error?.response?.data?.message ||
        error?.message ||
        "Could not save names."
      );
    } finally {
      setConfigLoading((current) => ({ ...current, [sid]: false }));
    }
  };

  const navigateHistory = (tab: "active" | "rewards" | "scans") => {
    if (isApprovalPending) {
      Alert.alert(approvalTitle, approvalMessage);
      return;
    }
    navigation.navigate("CoffeeStreakHistory", { initialTab: tab });
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <CoffeeStreakFigmaHeader
          screenW={screenW}
          sx={sx}
          insetX={insetX}
          contentW={contentW}
          headerBlockH={headerBlockH}
          headerImgH={headerImgH}
          insetsTop={insets.top}
          stats={{
            active: 0,
            redeemed: 0,
            today: 0,
            onActive: () => navigateHistory("active"),
            onRewards: () => navigateHistory("rewards"),
            onScans: () => navigateHistory("scans"),
            disabled: true,
          }}
        />
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={CS_FIGMA.headerGreen} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </View>
    );
  }

  const bottomBarReserve =
    BOTTOM_BAR_INNER_HEIGHT + Math.max(insets.bottom, 12) + 12;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <CoffeeStreakFigmaHeader
        screenW={screenW}
        sx={sx}
        insetX={insetX}
        contentW={contentW}
        headerBlockH={headerBlockH}
        headerImgH={headerImgH}
        insetsTop={insets.top}
        stats={{
          active: stats.active ?? 0,
          redeemed: stats.redeemed ?? 0,
          today: stats.today ?? 0,
          onActive: () => navigateHistory("active"),
          onRewards: () => navigateHistory("rewards"),
          onScans: () => navigateHistory("scans"),
          disabled: isApprovalPending,
        }}
      />

      <View style={styles.bodyWrap}>
        <View style={[styles.bodyGrad, { width: screenW, height: bodyGradH }]} pointerEvents="none">
          <Image
            source={CS_FIGMA_ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
          />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: insetX,
              paddingBottom: 36 + bottomBarReserve,
            },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={CS_FIGMA.headerGreen}
              colors={[CS_FIGMA.headerGreen]}
            />
          }
        >
          <ProductDetailShadowCard
            shadow="soft"
            sx={sx}
            style={{ width: contentW }}
            surfaceStyle={[styles.programCardSurface, { padding: csU(16, sx) }]}
          >
            <View style={styles.programCardTop}>
              <View style={styles.programCardLeft}>
                <View style={styles.programIconWrap}>
                  {isStreakActive ? (
                    <CsRunningIcon width={csU(50, sx)} height={csU(50, sx)} />
                  ) : (
                    <CsBuyAtShopIcon width={csU(37, sx)} height={csU(37, sx)} />
                  )}
                </View>

                <View style={styles.programTextWrap}>
                  <Text style={styles.programTitle}>
                    {isStreakActive ? "Running" : "Paused"}
                  </Text>

                  <View style={styles.programStatusRow}>
                    {isStreakActive && (
                      <Animated.View
                        style={[
                          styles.liveDot,
                          { transform: [{ scale: pulseAnim }] },
                        ]}
                      />
                    )}
                    <Text
                      style={[
                        styles.programStatusText,
                        isStreakActive && styles.programStatusTextActive,
                      ]}
                      numberOfLines={2}
                    >
                      {isStreakActive
                        ? "Listed in Find for customers."
                        : "Not shown in Find. Turn on to start."}
                    </Text>
                  </View>
                </View>
              </View>

              {toggleLoading[storeId] ? (
                <ActivityIndicator size="small" color={CS_FIGMA.headerGreen} />
              ) : (
                <Switch
                  value={isStreakActive}
                  onValueChange={(enabled) => handleToggle(storeId, enabled)}
                  disabled={isApprovalPending}
                  trackColor={{ false: CS_FIGMA.fieldBorder, true: "rgba(4, 193, 41, 0.45)" }}
                  thumbColor={isStreakActive ? CS_FIGMA.headerGreen : "#FFFFFF"}
                  ios_backgroundColor={CS_FIGMA.fieldBorder}
                  style={styles.programSwitch}
                />
              )}
            </View>
          </ProductDetailShadowCard>

          {isApprovalPending ? (
            <View
              style={[
                styles.pendingBanner,
                {
                  width: contentW,
                  borderRadius: csU(10, sx),
                  marginTop: csU(4, sx),
                },
              ]}
            >
              <Text style={[styles.pendingBannerTitle, { fontSize: csU(13, sx) }]}>{approvalTitle}</Text>
              <Text style={[styles.pendingBannerText, { fontSize: csU(12, sx) }]}>{approvalMessage}</Text>
            </View>
          ) : null}

          <ProductDetailShadowCard
            shadow="soft"
            sx={sx}
            style={{ width: contentW, marginTop: csU(16, sx) }}
            surfaceStyle={{ overflow: "hidden" }}
          >
            <TouchableOpacity
              style={styles.howItWorksCard}
              onPress={toggleHowItWorks}
              activeOpacity={0.88}
            >
              <View style={styles.howItWorksHeader}>
                <View style={styles.howItWorksLeft}>
                  <CsHowItWorksIcon
                    width={csU(45, sx)}
                    height={csU(45, sx)}
                    style={{ marginRight: csU(12, sx) }}
                  />
                  <View style={styles.howItWorksTitleBlock}>
                    <Text style={styles.howItWorksTitle}>How it works</Text>
                    <Text style={styles.howItWorksSubtext}>
                      {expandedHowItWorks ? "Tap to close" : "Tap for steps"}
                    </Text>
                  </View>
                </View>

                <Animated.View
                  style={{
                    transform: [
                      {
                        rotate: howItWorksAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0deg", "180deg"],
                        }),
                      },
                    ],
                  }}
                >
                  <ChevronDown size={18} color="#94A3B8" strokeWidth={2.2} />
                </Animated.View>
              </View>

              {!expandedHowItWorks && (
                <Text style={styles.howItWorksPreview} numberOfLines={2}>
                  Visit → scan receipt → 6 days → free drink
                </Text>
              )}
            </TouchableOpacity>

            {expandedHowItWorks ? (
              <View style={styles.howItWorksExpanded}>
                {howItWorks.map((step, index) => {
                  const StepIcon = step.Icon;
                  const StepIconBg = "IconBg" in step ? step.IconBg : undefined;
                  const stepIconSize = csU(step.iconSize, sx);
                  return (
                    <View key={index} style={styles.howStep}>
                      <View style={styles.howStepLeft}>
                        <View style={[styles.howStepIcon, { width: stepIconSize, height: stepIconSize }]}>
                          {StepIconBg ? (
                            <>
                              <StepIconBg width={stepIconSize} height={stepIconSize} />
                              <View style={styles.howStepIconOverlay}>
                                <StepIcon width={csU(17, sx)} height={csU(16, sx)} />
                              </View>
                            </>
                          ) : (
                            <StepIcon width={stepIconSize} height={stepIconSize} />
                          )}
                        </View>
                        {index < howItWorks.length - 1 && (
                          <View style={styles.howStepLine} />
                        )}
                      </View>

                      <View style={styles.howStepContent}>
                        <Text style={styles.howStepTitle}>{step.title}</Text>
                        <Text style={styles.howStepDesc}>{step.desc}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </ProductDetailShadowCard>

          {isStreakActive && (
            <ProductDetailShadowCard
              shadow="soft"
              sx={sx}
              style={{ width: contentW, marginTop: csU(16, sx) }}
              surfaceStyle={{ overflow: "hidden" }}
            >
              <TouchableOpacity
                style={styles.receiptNamesCard}
                onPress={toggleAliasConfig}
                activeOpacity={0.82}
              >
                <View style={styles.howItWorksHeader}>
                  <View style={styles.howItWorksLeft}>
                    <CsReceiptNamesIcon
                      width={csU(45, sx)}
                      height={csU(45, sx)}
                      style={{ marginRight: csU(12, sx) }}
                    />
                    <View style={styles.howItWorksTitleBlock}>
                      <Text style={styles.howItWorksTitle}>Receipt names</Text>
                      <Text style={styles.howItWorksSubtext}>
                        Match printed receipts
                      </Text>
                    </View>
                  </View>

                  <View style={styles.aliasToggleRight}>
                    {(aliasDrafts[storeId] || "").trim().length > 0 && (
                      <View style={styles.aliasConfiguredBadge}>
                        <CheckCircle2 size={10} color="#166534" />
                        <Text style={styles.aliasConfiguredText}>Configured</Text>
                      </View>
                    )}
                    <ChevronDown
                      size={16}
                      color="#9CA3AF"
                      style={
                        showAliasConfig
                          ? { transform: [{ rotate: "180deg" }] }
                          : undefined
                      }
                    />
                  </View>
                </View>
              </TouchableOpacity>

              {showAliasConfig && (
                <View style={styles.aliasContent}>
                  <Text style={styles.aliasHint}>
                    Same names as on receipts. Separate with commas.
                  </Text>

                  <TextInput
                    style={styles.aliasInput}
                    value={aliasDrafts[storeId] || ""}
                    onChangeText={(value) =>
                      setAliasDrafts((current) => ({
                        ...current,
                        [storeId]: value,
                      }))
                    }
                    placeholder="e.g. Joe's Cafe, JOES #104"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="words"
                    multiline
                  />

                  <TouchableOpacity
                    style={[
                      styles.aliasSaveBtn,
                      (configLoading[storeId] || isApprovalPending) &&
                      styles.aliasSaveBtnDisabled,
                    ]}
                    onPress={() => handleSaveAliases(storeId)}
                    disabled={configLoading[storeId] || isApprovalPending}
                    activeOpacity={0.84}
                  >
                    {configLoading[storeId] ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <CsSaveIcon width={csU(19, sx)} height={csU(15, sx)} />
                        <Text style={styles.aliasSaveBtnText}>Save</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </ProductDetailShadowCard>
          )}

          <Text style={[styles.footerText, { fontSize: csU(11, sx), marginTop: csU(12, sx) }]}>
            Coffee Streak · FIND
          </Text>
        </ScrollView>

        <View
          style={[
            styles.bottomActionBar,
            {
              paddingBottom: Math.max(csU(10, sx), insets.bottom),
              paddingHorizontal: insetX,
              gap: csU(12, sx),
            },
          ]}
        >
          <Pressable
            style={({ pressed }) => [
              styles.bottomActionSecondary,
              {
                borderRadius: csU(10, sx),
                minHeight: csU(55, sx),
                borderColor: CS_FIGMA.fieldBorder,
              },
              isApprovalPending && styles.actionDisabled,
              pressed && !isApprovalPending ? { opacity: 0.92 } : null,
            ]}
            onPress={() => navigateHistory("active")}
          >
            <Text style={[shared.secondaryCtaLabel, { fontSize: csU(16, sx) }]}>Activity</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.bottomActionPrimaryWrap,
              { borderRadius: csU(10, sx), minHeight: csU(55, sx) },
              isApprovalPending && styles.actionDisabled,
              pressed && !isApprovalPending ? { opacity: 0.92 } : null,
            ]}
            onPress={() =>
              isApprovalPending
                ? Alert.alert(approvalTitle, approvalMessage)
                : navigation.navigate("StreakRewardScanner")
            }
          >
            <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
            <View style={styles.bottomActionPrimary}>
              <Text style={[shared.ctaLabel, { fontSize: csU(16, sx) }]}>Scan reward</Text>
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CS_FIGMA.screenBg,
  },
  bodyWrap: {
    flex: 1,
    backgroundColor: CS_FIGMA.screenBg,
  },
  bodyGrad: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
  },
  scroll: {
    flex: 1,
    zIndex: 1,
  },
  content: {
    paddingTop: 16,
    gap: 0,
  },
  pendingBanner: {
    backgroundColor: CS_FIGMA.warningBg,
    borderColor: CS_FIGMA.warningBorder,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pendingBannerTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.warningText,
    marginBottom: 4,
  },
  pendingBannerText: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.warningText,
    lineHeight: 17,
  },

  sectionIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(255, 197, 8, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sectionIconBadgeGray: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  programCardSurface: {
    backgroundColor: "#FFFFFF",
  },
  programCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative",
    zIndex: 1,
  },
  programCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
  },
  programIconWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  programTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  programTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    fontSize: 18,
    color: CS_FIGMA.primaryText,
  },
  programStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: CS_FIGMA.liveGreen,
    marginRight: 7,
  },
  programStatusText: {
    flex: 1,
    fontFamily: "Parkinsans_400Regular",
    fontSize: 13,
    color: CS_FIGMA.hint,
    lineHeight: 18,
  },
  programStatusTextActive: {
    color: CS_FIGMA.liveText,
  },
  programSwitch: {
    marginLeft: 10,
  },

  howItWorksCard: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 18,
    minHeight: 88,
  },
  receiptNamesCard: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 18,
    minHeight: 88,
  },
  howItWorksHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  howItWorksLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    marginRight: 12,
  },
  howItWorksTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  howItWorksTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    fontSize: 16,
    color: CS_FIGMA.primaryText,
  },
  howItWorksSubtext: {
    marginTop: 3,
    fontFamily: "Parkinsans_400Regular",
    fontSize: 12,
    color: CS_FIGMA.hint,
  },
  howItWorksPreview: {
    fontFamily: "Parkinsans_400Regular",
    fontSize: 13,
    color: CS_FIGMA.muted,
    marginTop: 12,
    lineHeight: 19,
  },
  howItWorksExpanded: {
    backgroundColor: "rgba(243, 255, 245, 0.6)",
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E2E8F0",
  },
  howStep: {
    flexDirection: "row",
    minHeight: 72,
  },
  howStepLeft: {
    alignItems: "center",
    width: 46,
    marginRight: 12,
  },
  howStepIcon: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  howStepIconOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  howStepLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 6,
    borderRadius: 1,
  },
  howStepContent: {
    flex: 1,
    paddingBottom: 16,
  },
  howStepTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    fontSize: 14,
    color: CS_FIGMA.primaryText,
    marginBottom: 3,
  },
  howStepDesc: {
    fontFamily: "Parkinsans_400Regular",
    fontSize: 13,
    color: CS_FIGMA.hint,
    lineHeight: 18,
  },

  aliasToggleRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  aliasConfiguredBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#DCFCE7",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  aliasConfiguredText: {
    fontSize: 10,
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.liveText,
  },
  aliasContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 0,
  },
  aliasHint: {
    fontSize: 12,
    color: "#64748B",
    lineHeight: 17,
    marginBottom: 12,
    fontWeight: "500",
  },
  aliasInput: {
    minHeight: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CS_FIGMA.fieldBorder,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: CS_FIGMA.primaryText,
    fontFamily: "Parkinsans_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },
  aliasSaveBtn: {
    marginTop: 14,
    height: 48,
    borderRadius: 10,
    paddingHorizontal: 22,
    backgroundColor: CS_FIGMA.headerGreen,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
    alignSelf: "flex-end",
    overflow: "hidden",
  },
  aliasSaveBtnDisabled: {
    opacity: 0.65,
  },
  aliasSaveBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },

  bottomActionBar: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: CS_FIGMA.cardBorder,
    paddingTop: 12,
    zIndex: 2,
    elevation: 12,
  },
  bottomActionPrimaryWrap: {
    flex: 1,
    overflow: "hidden",
  },
  bottomActionPrimary: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  bottomActionSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
    borderWidth: 1,
  },
  actionDisabled: {
    opacity: 0.6,
  },

  footerText: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
    textAlign: "center",
    paddingBottom: 4,
  },

  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  loadingText: {
    marginTop: 14,
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
    fontSize: 14,
  },
});