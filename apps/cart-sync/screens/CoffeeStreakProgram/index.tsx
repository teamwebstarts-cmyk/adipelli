import React, { useCallback, useMemo, useState, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  LayoutAnimation,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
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
import { ChevronDown } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { streakService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { useHardwareBack } from "../../hooks/useHardwareBack";
import type { OwnerStreakDashboard } from "../../services/streak";
import { FigmaPrimaryButtonFill } from "../../components/FigmaPrimaryButtonFill";
import {
  CoffeeStreakFigmaHeader,
  CoffeeStreakStatusBar,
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
import { CsSwitch } from "./components/CsSwitch";
import { ConfiguredBadgeSvg } from "./components/ConfiguredBadgeSvg";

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
  const { width: screenW, height: screenH } = useWindowDimensions();
  const { sx, headerBlockH, headerImgH, insetX, contentW, stickyHeaderH } =
    useCoffeeStreakHeaderMetrics(screenW, insets.top, { withStats: true });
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
  const [expandedHowItWorks, setExpandedHowItWorks] = useState(true);
  const howItWorksAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("AppTabs", { screen: "profile" });
    }
  }, [navigation]);

  useHardwareBack(handleBack);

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
        title: "Scan Receipt",
        desc: "In find- once per day.",
        Icon: CsScanReceiptIcon,
        IconBg: CsScanReceiptIconBg,
        iconSize: 37,
      },
      {
        title: "6 Days Straight",
        desc: "Then a free drink unlocks",
        Icon: CsSixDaysStraightIcon,
        iconSize: 37,
      },
      {
        title: "Day 7- you Scan them",
        desc: "They show a barcode - use Scan below",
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
        <CoffeeStreakStatusBar />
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
          onBack={handleBack}
        />
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={CS_FIGMA.headerGreen} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </View>
    );
  }

  const bottomBarPadBottom = Math.max(csU(10, sx), insets.bottom);
  const bottomBarReserve =
    csU(55, sx) + csU(12, sx) + bottomBarPadBottom;

  return (
    <View style={styles.container}>
      <CoffeeStreakStatusBar />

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
        onBack={handleBack}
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
              paddingBottom: bottomBarReserve + csU(8, sx),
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
            surfaceStyle={[
              styles.programCardSurface,
              { padding: csU(16, sx) },
            ]}
          >
            <View style={styles.programCardTop}>
              <View style={styles.programCardLeft}>
                <View style={styles.programIconWrap}>
                  {isStreakActive ? (
                    <CsRunningIcon width={csU(50, sx)} height={csU(50, sx)} />
                  ) : (
                    <CsBuyAtShopIcon width={csU(50, sx)} height={csU(50, sx)} />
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
                <CsSwitch
                  value={isStreakActive}
                  onValueChange={(enabled: boolean) => handleToggle(storeId, enabled)}
                  disabled={isApprovalPending}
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
            surfaceStyle={[styles.howItWorksCardSurface, { overflow: "hidden" }]}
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
                    <Text style={styles.howItWorksTitle}>How It Works</Text>
                    <Text style={styles.howItWorksSubtext}>
                      {expandedHowItWorks ? "Tap to close" : "Tap to open"}
                    </Text>
                  </View>
                </View>
                <Animated.View
                  style={{
                    transform: [{
                      rotate: howItWorksAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ["0deg", "180deg"],
                      }),
                    }],
                  }}
                >
                  <ChevronDown size={csU(20, sx)} color={CS_FIGMA.hint} strokeWidth={2} />
                </Animated.View>
              </View>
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
              surfaceStyle={[styles.receiptNamesCardSurface, { overflow: "hidden" }]}
            >
              <View style={{ paddingHorizontal: csU(16, sx), paddingTop: csU(18, sx), paddingBottom: csU(16, sx) }}>
                <View style={styles.receiptNamesHeader}>
                  <View style={[styles.receiptNamesHeaderMain, { paddingRight: csU(8, sx) }]}>
                    <CsReceiptNamesIcon
                      width={csU(45, sx)}
                      height={csU(45, sx)}
                      style={{ marginRight: csU(12, sx) }}
                    />
                    <View style={styles.receiptNamesTitleBlock}>
                      <Text style={[styles.receiptNamesTitle, { fontSize: csU(16, sx), lineHeight: csU(22, sx) }]}>
                        Receipt Names
                      </Text>
                      <Text style={[styles.receiptNamesSubtext, { fontSize: csU(12, sx), lineHeight: csU(16, sx), marginTop: csU(3, sx) }]}>
                        Match Printed Receipts
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.receiptNamesBadgeWrap, { marginLeft: csU(8, sx) }]}>
                    <ConfiguredBadgeSvg sx={sx} />
                  </View>
                </View>

                <View style={[styles.aliasContent, { paddingTop: csU(12, sx) }]}>
                  <Text style={[styles.aliasHint, { fontSize: csU(12, sx), lineHeight: csU(17, sx), marginBottom: csU(12, sx) }]}>
                    Same names as on receipts. Separate with commas.
                  </Text>

                  <TextInput
                    style={[
                      styles.aliasInput,
                      {
                        minHeight: csU(52, sx),
                        borderRadius: csU(10, sx),
                        paddingHorizontal: csU(14, sx),
                        paddingVertical: csU(12, sx),
                        fontSize: csU(14, sx),
                        lineHeight: csU(20, sx),
                      },
                    ]}
                    value={aliasDrafts[storeId] || ""}
                    onChangeText={(value) =>
                      setAliasDrafts((current) => ({
                        ...current,
                        [storeId]: value,
                      }))
                    }
                    placeholder="e.g. joe's cafe, joes"
                    placeholderTextColor={CS_FIGMA.hint}
                    autoCapitalize="words"
                    multiline
                  />

                  <TouchableOpacity
                    style={[
                      styles.aliasSaveBtn,
                      {
                        marginTop: csU(14, sx),
                        height: csU(48, sx),
                        borderRadius: csU(10, sx),
                        paddingHorizontal: csU(22, sx),
                        gap: csU(7, sx),
                      },
                      (configLoading[storeId] || isApprovalPending) &&
                      styles.aliasSaveBtnDisabled,
                    ]}
                    onPress={() => handleSaveAliases(storeId)}
                    disabled={configLoading[storeId] || isApprovalPending}
                    activeOpacity={0.84}
                  >
                    <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                    {configLoading[storeId] ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <CsSaveIcon width={csU(19, sx)} height={csU(15, sx)} />
                        <Text style={[styles.aliasSaveBtnText, { fontSize: csU(13, sx), letterSpacing: csU(0.5, sx) }]}>
                          SAVE
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </ProductDetailShadowCard>
          )}
        </ScrollView>

        <View
          style={[
            styles.bottomActionBar,
            {
              paddingBottom: bottomBarPadBottom,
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
                height: csU(55, sx),
                borderColor: CS_FIGMA.fieldBorder,
              },
              isApprovalPending && styles.actionDisabled,
              pressed && !isApprovalPending ? { opacity: 0.92 } : null,
            ]}
            onPress={() => navigateHistory("active")}
          >
            <Text style={[shared.secondaryCtaLabel, { fontSize: csU(16, sx), letterSpacing: csU(1, sx) }]}>
              Activity
            </Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.bottomActionPrimaryWrap,
              {
                borderRadius: csU(10, sx),
                height: csU(55, sx),
              },
              isApprovalPending && styles.actionDisabled,
              pressed && !isApprovalPending ? { opacity: 0.92 } : null,
            ]}
            onPress={() =>
              isApprovalPending
                ? Alert.alert(approvalTitle, approvalMessage)
                : navigation.navigate("StreakRewardScanner")
            }
          >
            <FigmaPrimaryButtonFill fromLeft style={StyleSheet.absoluteFillObject} />
            <Text style={[shared.ctaLabel, { fontSize: csU(16, sx), letterSpacing: csU(1, sx) }]}>
              Scan reward
            </Text>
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
  howItWorksCardSurface: {
    backgroundColor: "#FFFFFF",
  },
  receiptNamesCardSurface: {
    backgroundColor: "#FFFFFF",
  },
  receiptNamesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  receiptNamesHeaderMain: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  receiptNamesTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  receiptNamesBadgeWrap: {
    flexShrink: 0,
  },
  receiptNamesTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.primaryText,
  },
  receiptNamesSubtext: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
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
    color: "#000000",
  },
  programSwitch: {
    marginLeft: 10,
  },

  howItWorksCard: {
    backgroundColor: "rgba(237, 255, 241, 0.85)",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  howItWorksHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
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
    color: CS_FIGMA.primaryText,
  },
  howItWorksExpanded: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(4,193,41,0.15)",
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
    color: CS_FIGMA.primaryText,
    lineHeight: 18,
  },

  aliasContent: {
    paddingTop: 12,
  },
  aliasHint: {
    fontFamily: "Parkinsans_400Regular",
    fontSize: 12,
    color: CS_FIGMA.primaryText,
    lineHeight: 17,
    marginBottom: 12,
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
    fontFamily: "Parkinsans_500Medium",
    color: "#FFFFFF",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.5,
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
    alignItems: "center",
    justifyContent: "center",
  },
  bottomActionSecondary: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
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