import React, { useCallback, useMemo, useState, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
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
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  Coffee,
  Flame,
  Gift,
  History,
  Scan,
  Settings,
  Sparkles,
  Trophy,
  TrendingUp,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { streakService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import type { OwnerStreakDashboard } from "../../services/streak";
import { COFFEE_STREAK } from "../../styles/coffeeStreakTheme";
import { isSmallScreen } from "../../utils/responsive";
import { SettingsFlowHeader } from "../../components/SettingsFlowHeader";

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
        icon: Coffee,
        title: "Buy at your shop",
        desc: "Coffee or tea.",
        color: "#92400E",
        bg: "#FEF3C7",
      },
      {
        icon: Scan,
        title: "Scan receipt",
        desc: "In Find — once per day.",
        color: "#0E7490",
        bg: "#CFFAFE",
      },
      {
        icon: Flame,
        title: "6 days straight",
        desc: "Then a free drink unlocks.",
        color: "#DC2626",
        bg: "#FEE2E2",
      },
      {
        icon: Gift,
        title: "Day 7: you scan them",
        desc: "They show a barcode — use Scan below.",
        color: "#B45309",
        bg: "#FEF3C7",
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

  const renderHeader = () => (
    <SettingsFlowHeader
      title="Coffee Streak"
      subtitle="7-day streak → free drink"
    />
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        {renderHeader()}

        <View style={styles.loadingWrap}>
          <LinearGradient
            colors={[COFFEE_STREAK.success, "#FFFFFF"]}
            style={styles.loadingIconGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Coffee size={30} color={COFFEE_STREAK.green} strokeWidth={2.2} />
          </LinearGradient>
          <ActivityIndicator
            size="large"
            color={COFFEE_STREAK.green}
            style={{ marginTop: 20 }}
          />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </View>
    );
  }

  const bottomBarReserve =
    BOTTOM_BAR_INNER_HEIGHT + Math.max(insets.bottom, 12) + 12;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      {renderHeader()}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 36 + bottomBarReserve },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#166534"
            colors={["#166534"]}
          />
        }
      >
        <View
          style={[
            styles.programCard,
            isStreakActive
              ? styles.programCardActive
              : styles.programCardInactive,
          ]}
        >
          {isStreakActive ? (
            <LinearGradient
              colors={["rgba(220, 252, 231, 0.9)", "rgba(255,255,255,0)"]}
              style={styles.programCardGlow}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              pointerEvents="none"
            />
          ) : null}
          <View style={styles.programCardTop}>
            <View style={styles.programCardLeft}>
              <View
                style={[
                  styles.programIconWrap,
                  isStreakActive
                    ? styles.programIconActive
                    : styles.programIconInactive,
                ]}
              >
                {isStreakActive ? (
                  <Sparkles size={20} color="#166534" />
                ) : (
                  <Coffee size={20} color="#64748B" />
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
              <ActivityIndicator size="small" color="#166534" />
            ) : (
              <Switch
                value={isStreakActive}
                onValueChange={(enabled) => handleToggle(storeId, enabled)}
                disabled={isApprovalPending}
                trackColor={{ false: "#E2E8F0", true: "#86EFAC" }}
                thumbColor={isStreakActive ? "#166534" : "#FFFFFF"}
                ios_backgroundColor="#E2E8F0"
                style={styles.programSwitch}
              />
            )}
          </View>
        </View>

        {isApprovalPending ? (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingBannerTitle}>{approvalTitle}</Text>
            <Text style={styles.pendingBannerText}>{approvalMessage}</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Stats</Text>
        </View>

        <View style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.82}
            onPress={() =>
              isApprovalPending
                ? Alert.alert(approvalTitle, approvalMessage)
                : navigation.navigate("CoffeeStreakHistory", { initialTab: "active" })
            }
          >
            <View style={[styles.statAccent, { backgroundColor: COFFEE_STREAK.green }]} />
            <View
              style={[styles.statIconBubble, { backgroundColor: "#DCFCE7" }]}
            >
              <Flame size={16} color="#166534" />
            </View>
            <Text style={styles.statValue}>{stats.active ?? 0}</Text>
            <Text style={styles.statLabel}>Active streaks</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.82}
            onPress={() =>
              isApprovalPending
                ? Alert.alert(approvalTitle, approvalMessage)
                : navigation.navigate("CoffeeStreakHistory", { initialTab: "rewards" })
            }
          >
            <View style={[styles.statAccent, { backgroundColor: COFFEE_STREAK.warningIcon }]} />
            <View
              style={[styles.statIconBubble, { backgroundColor: "#FEF3C7" }]}
            >
              <Trophy size={16} color="#B45309" />
            </View>
            <Text style={styles.statValue}>{stats.redeemed ?? 0}</Text>
            <Text style={styles.statLabel}>Rewards</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.82}
            onPress={() =>
              isApprovalPending
                ? Alert.alert(approvalTitle, approvalMessage)
                : navigation.navigate("CoffeeStreakHistory", { initialTab: "scans" })
            }
          >
            <View style={[styles.statAccent, { backgroundColor: COFFEE_STREAK.infoIcon }]} />
            <View
              style={[styles.statIconBubble, { backgroundColor: "#CFFAFE" }]}
            >
              <TrendingUp size={16} color="#0E7490" />
            </View>
            <Text style={styles.statValue}>{stats.today ?? 0}</Text>
            <Text style={styles.statLabel}>Scans today</Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.howItWorksShell,
            expandedHowItWorks && styles.howItWorksShellExpanded,
          ]}
        >
          <TouchableOpacity
            style={styles.howItWorksCard}
            onPress={toggleHowItWorks}
            activeOpacity={0.88}
          >
            <View style={styles.howItWorksHeader}>
              <View style={styles.howItWorksLeft}>
                <View style={styles.sectionIconBadge}>
                  <Sparkles size={16} color="#B45309" />
                </View>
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
                const StepIcon = step.icon;
                return (
                  <View key={index} style={styles.howStep}>
                    <View style={styles.howStepLeft}>
                      <View
                        style={[styles.howStepIcon, { backgroundColor: step.bg }]}
                      >
                        <StepIcon size={18} color={step.color} />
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
        </View>

        {isStreakActive && (
          <View style={styles.aliasCard}>
            <TouchableOpacity
              style={styles.aliasToggle}
              onPress={toggleAliasConfig}
              activeOpacity={0.82}
            >
              <View style={styles.aliasToggleLeft}>
                <View style={styles.sectionIconBadgeGray}>
                  <Settings size={15} color="#64748B" />
                </View>
                <View style={styles.aliasToggleTitleBlock}>
                  <Text style={styles.aliasToggleText}>Receipt names</Text>
                  <Text style={styles.aliasToggleSubtext}>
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
                      <CheckCircle2 size={15} color="#FFFFFF" />
                      <Text style={styles.aliasSaveBtnText}>Save</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <Text style={styles.footerText}>Coffee Streak · FIND</Text>
      </ScrollView>

      <View
        style={[
          styles.bottomActionBar,
          { paddingBottom: Math.max(10, insets.bottom) },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.bottomActionPrimaryWrap,
            isApprovalPending && styles.actionDisabled,
          ]}
          onPress={() =>
            isApprovalPending
              ? Alert.alert(approvalTitle, approvalMessage)
              : navigation.navigate("StreakRewardScanner")
          }
          activeOpacity={0.92}
        >
          <LinearGradient
            colors={[...COFFEE_STREAK.gradientPrimary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bottomActionPrimary}
          >
            <View style={styles.bottomActionIconPrimary}>
              <Camera size={22} color="#FFFFFF" strokeWidth={2.4} />
            </View>
            <Text style={styles.bottomActionLabelPrimary}>Scan reward</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.bottomActionSecondary,
            isApprovalPending && styles.actionDisabled,
          ]}
          onPress={() =>
            isApprovalPending
              ? Alert.alert(approvalTitle, approvalMessage)
              : navigation.navigate("CoffeeStreakHistory", { initialTab: "active" })
          }
          activeOpacity={0.88}
        >
          <View style={styles.bottomActionIconSecondary}>
            <History size={22} color="#166534" strokeWidth={2.2} />
          </View>
          <Text style={styles.bottomActionLabelSecondary}>Activity</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COFFEE_STREAK.pageBg,
  },

  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: isSmallScreen ? 16 : 18,
    paddingTop: 18,
    paddingBottom: 36,
    gap: 18,
  },

  sectionHeader: {
    marginTop: 4,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginLeft: 2,
  },
  pendingBanner: {
    backgroundColor: "#FEF3C7",
    borderColor: "#FDE68A",
    borderWidth: 1,
    borderRadius: 14,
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
    lineHeight: 17,
    fontWeight: "600",
  },

  sectionIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#FEF3C7",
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

  programCard: {
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
    shadowColor: COFFEE_STREAK.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 20,
    elevation: 5,
  },
  programCardGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
  },
  programCardActive: {
    backgroundColor: "#F0FDF4",
    borderColor: COFFEE_STREAK.successBorder,
  },
  programCardInactive: {
    backgroundColor: COFFEE_STREAK.surface,
    borderColor: COFFEE_STREAK.border,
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
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  programIconActive: {
    backgroundColor: "#DCFCE7",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.85)",
    shadowColor: COFFEE_STREAK.green,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  programIconInactive: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: COFFEE_STREAK.border,
  },
  programTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  programTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.4,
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
    backgroundColor: "#22C55E",
    marginRight: 7,
  },
  programStatusText: {
    flex: 1,
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
    lineHeight: 18,
  },
  programStatusTextActive: {
    color: "#15803d",
  },
  programSwitch: {
    marginLeft: 10,
  },

  statsRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: COFFEE_STREAK.surface,
    borderRadius: 18,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COFFEE_STREAK.border,
    shadowColor: COFFEE_STREAK.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
    minHeight: 112,
    overflow: "hidden",
  },
  statAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  statIconBubble: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 6,
    textAlign: "center",
    fontWeight: "700",
    lineHeight: 13,
    letterSpacing: 0.2,
  },

  howItWorksShell: {
    backgroundColor: COFFEE_STREAK.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COFFEE_STREAK.border,
    overflow: "hidden",
    shadowColor: COFFEE_STREAK.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 4,
  },
  howItWorksShellExpanded: {
    shadowOpacity: 0.09,
    shadowRadius: 22,
  },
  howItWorksCard: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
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
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  howItWorksSubtext: {
    marginTop: 3,
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
  },
  howItWorksPreview: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 12,
    fontWeight: "600",
    lineHeight: 19,
  },
  howItWorksExpanded: {
    backgroundColor: COFFEE_STREAK.surfaceMuted,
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
    width: 40,
    height: 40,
    borderRadius: 13,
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
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 3,
    letterSpacing: -0.2,
  },
  howStepDesc: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
    fontWeight: "500",
  },

  aliasCard: {
    backgroundColor: COFFEE_STREAK.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COFFEE_STREAK.border,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  aliasToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  aliasToggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    marginRight: 12,
  },
  aliasToggleTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  aliasToggleText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.2,
  },
  aliasToggleSubtext: {
    marginTop: 3,
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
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
    fontWeight: "800",
    color: "#166534",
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
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#111827",
    fontSize: 14,
    lineHeight: 20,
  },
  aliasSaveBtn: {
    marginTop: 14,
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 22,
    backgroundColor: COFFEE_STREAK.green,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
    alignSelf: "flex-start",
    shadowColor: "#166534",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 7,
    elevation: 3,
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
    backgroundColor: COFFEE_STREAK.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COFFEE_STREAK.border,
    paddingTop: 12,
    paddingHorizontal: isSmallScreen ? 14 : 16,
    gap: 12,
    shadowColor: COFFEE_STREAK.shadow,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 20,
  },
  bottomActionPrimaryWrap: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: COFFEE_STREAK.greenDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  bottomActionPrimary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    minHeight: BOTTOM_BAR_INNER_HEIGHT,
  },
  bottomActionIconPrimary: {
    marginRight: -2,
  },
  bottomActionLabelPrimary: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  bottomActionSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COFFEE_STREAK.surfaceMuted,
    borderRadius: 16,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: COFFEE_STREAK.successBorder,
    minHeight: BOTTOM_BAR_INNER_HEIGHT,
  },
  bottomActionIconSecondary: {
    marginRight: -2,
  },
  bottomActionLabelSecondary: {
    fontSize: 15,
    fontWeight: "800",
    color: "#166534",
    letterSpacing: -0.2,
  },
  actionDisabled: {
    opacity: 0.6,
  },

  footerText: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "600",
    textAlign: "center",
    paddingTop: 8,
    paddingBottom: 4,
    letterSpacing: 0.3,
  },

  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingIconGradient: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    shadowColor: COFFEE_STREAK.green,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  loadingText: {
    marginTop: 14,
    color: "#64748B",
    fontSize: 14,
    fontWeight: "600",
  },
});