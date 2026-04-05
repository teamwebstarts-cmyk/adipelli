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
  ChevronLeft,
  Coffee,
  Eye,
  Flame,
  Gift,
  Heart,
  Info,
  Scan,
  Settings,
  Sparkles,
  Trophy,
  TrendingUp,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { streakService } from "../../services";
import type { OwnerStreakDashboard } from "../../services/streak";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type DashboardState = OwnerStreakDashboard | null;

export default function CoffeeStreakProgramScreen() {
  const navigation = useNavigation<any>();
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
  const headerAnim = useRef(new Animated.Value(0)).current;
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
          "Failed to load Coffee Streak data."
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
      Animated.spring(headerAnim, {
        toValue: 1,
        tension: 55,
        friction: 8,
        useNativeDriver: true,
      }).start();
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

  const howItWorks = useMemo(
    () => [
      {
        icon: Coffee,
        title: "Customer Buys Coffee",
        desc: "Your customer gets coffee from your shop.",
        color: "#92400E",
        bg: "#FEF3C7",
      },
      {
        icon: Scan,
        title: "They Scan the Receipt",
        desc: "They open FIND and scan one receipt per day.",
        color: "#0E7490",
        bg: "#CFFAFE",
      },
      {
        icon: Flame,
        title: "Streak Builds Daily",
        desc: "Each valid daily scan adds to their reward streak.",
        color: "#DC2626",
        bg: "#FEE2E2",
      },
      {
        icon: Gift,
        title: "Reward is Earned",
        desc: "Customer gets a barcode — scan it with the button below to confirm.",
        color: "#7C3AED",
        bg: "#EDE9FE",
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
        "Failed to update store program status."
      );
    } finally {
      setToggleLoading((current) => ({ ...current, [sid]: false }));
    }
  };

  const handleSaveAliases = async (sid: string) => {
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
      Alert.alert("Saved!", "Receipt names updated successfully.");
    } catch (error: any) {
      Alert.alert(
        "Coffee Streak",
        error?.response?.data?.message ||
        error?.message ||
        "Failed to save receipt aliases."
      );
    } finally {
      setConfigLoading((current) => ({ ...current, [sid]: false }));
    }
  };

  if (loading) {
    return (
      <SafeAreaView edges={["top"]} style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#14532D" />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Coffee Streak</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.loadingWrap}>
          <View style={styles.loadingIconWrap}>
            <Coffee size={28} color="#166534" />
          </View>
          <ActivityIndicator
            size="large"
            color="#166534"
            style={{ marginTop: 18 }}
          />
          <Text style={styles.loadingText}>Brewing your dashboard…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#14532D" />

      <Animated.View
        style={[
          styles.header,
          {
            transform: [
              {
                translateY: headerAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-26, 0],
                }),
              },
            ],
            opacity: headerAnim,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Coffee Streak</Text>
          <Text style={styles.headerSubtitle}>Loyalty program for your shop</Text>
        </View>

        <View style={styles.headerSpacer} />
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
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
                  <Coffee size={20} color="#6B7280" />
                )}
              </View>

              <View style={styles.programTextWrap}>
                <Text style={styles.programEyebrow}>Program Status</Text>
                <Text style={styles.programTitle}>
                  {isStreakActive ? "Program is Live" : "Program is Off"}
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
                  >
                    {isStreakActive
                      ? "Customers can see and join your streak program"
                      : "Turn it on to make your loyalty program visible"}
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
                trackColor={{ false: "#D1D5DB", true: "#86EFAC" }}
                thumbColor={isStreakActive ? "#166534" : "#FFFFFF"}
                ios_backgroundColor="#D1D5DB"
                style={styles.programSwitch}
              />
            )}
          </View>

          {isStreakActive && (
            <View style={styles.programLiveBanner}>
              <Eye size={13} color="#166534" />
              <Text style={styles.programLiveBannerText}>
                Visible on FIND app for nearby customers
              </Text>
            </View>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Performance Overview</Text>
          <Text style={styles.sectionSubtitle}>Quick snapshot of your program</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View
              style={[styles.statIconBubble, { backgroundColor: "#DCFCE7" }]}
            >
              <Flame size={16} color="#166534" />
            </View>
            <Text style={styles.statValue}>{stats.active ?? 0}</Text>
            <Text style={styles.statLabel}>Active Streaks</Text>
          </View>

          <View style={styles.statCard}>
            <View
              style={[styles.statIconBubble, { backgroundColor: "#FEF3C7" }]}
            >
              <Trophy size={16} color="#B45309" />
            </View>
            <Text style={styles.statValue}>{stats.redeemed ?? 0}</Text>
            <Text style={styles.statLabel}>Rewards Given</Text>
          </View>

          <View style={styles.statCard}>
            <View
              style={[styles.statIconBubble, { backgroundColor: "#CFFAFE" }]}
            >
              <TrendingUp size={16} color="#0E7490" />
            </View>
            <Text style={styles.statValue}>{stats.today ?? 0}</Text>
            <Text style={styles.statLabel}>Scans Today</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.howItWorksCard}
          onPress={toggleHowItWorks}
          activeOpacity={0.88}
        >
          <View style={styles.howItWorksHeader}>
            <View style={styles.howItWorksLeft}>
              <View style={styles.sectionIconBadge}>
                <Sparkles size={16} color="#7C3AED" />
              </View>
              <View>
                <Text style={styles.howItWorksTitle}>How It Works</Text>
                <Text style={styles.howItWorksSubtext}>
                  Simple flow for you and your customers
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
              <ChevronDown size={18} color="#9CA3AF" />
            </Animated.View>
          </View>

          {!expandedHowItWorks && (
            <Text style={styles.howItWorksPreview}>
              Buy coffee → scan receipt → build streak → unlock reward
            </Text>
          )}
        </TouchableOpacity>

        {expandedHowItWorks && (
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
        )}

        <View style={styles.scanCard}>
          <View style={styles.scanHeader}>
            <View style={styles.sectionIconBadgeBlue}>
              <Scan size={16} color="#0E7490" />
            </View>
            <View>
              <Text style={styles.scanTitle}>Daily Receipt Scan</Text>
              <Text style={styles.scanSubtitle}>
                One scan per day helps customers build momentum
              </Text>
            </View>
          </View>

          <View style={styles.streakVisual}>
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <View key={day} style={styles.streakDayWrap}>
                <View style={styles.streakConnectorWrap}>
                  {day !== 1 && <View style={styles.streakConnector} />}
                  <View
                    style={[
                      styles.streakDay,
                      day <= 5 && styles.streakDayFilled,
                      day === 7 && styles.streakDayReward,
                    ]}
                  >
                    {day === 7 ? (
                      <Gift size={14} color="#7C3AED" />
                    ) : day <= 5 ? (
                      <CheckCircle2 size={13} color="#FFFFFF" />
                    ) : (
                      <Text style={styles.streakDayNum}>{day}</Text>
                    )}
                  </View>
                </View>

                <Text
                  style={[
                    styles.streakDayLabel,
                    day <= 5 && styles.streakDayLabelFilled,
                    day === 7 && styles.streakDayLabelReward,
                  ]}
                >
                  {day === 7 ? "Reward" : `Day ${day}`}
                </Text>
              </View>
            ))}
          </View>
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
                  <Settings size={15} color="#6B7280" />
                </View>
                <View>
                  <Text style={styles.aliasToggleText}>Receipt Name Settings</Text>
                  <Text style={styles.aliasToggleSubtext}>
                    Improve receipt matching accuracy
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
                <View style={styles.aliasInfoRow}>
                  <Info size={14} color="#6B7280" />
                  <Text style={styles.aliasInfoText}>
                    Add shop names exactly as they appear on printed receipts so
                    customer scans can be recognized correctly.
                  </Text>
                </View>

                <TextInput
                  style={styles.aliasInput}
                  value={aliasDrafts[storeId] || ""}
                  onChangeText={(value) =>
                    setAliasDrafts((current) => ({
                      ...current,
                      [storeId]: value,
                    }))
                  }
                  placeholder="e.g. My Coffee Shop, MCS Downtown"
                  placeholderTextColor="#A8AFB8"
                  autoCapitalize="words"
                  multiline
                />

                <TouchableOpacity
                  style={[
                    styles.aliasSaveBtn,
                    configLoading[storeId] && styles.aliasSaveBtnDisabled,
                  ]}
                  onPress={() => handleSaveAliases(storeId)}
                  disabled={configLoading[storeId]}
                  activeOpacity={0.84}
                >
                  {configLoading[storeId] ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <CheckCircle2 size={15} color="#FFFFFF" />
                      <Text style={styles.aliasSaveBtnText}>Save Settings</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          style={styles.scanRewardButton}
          onPress={() => navigation.navigate("StreakRewardScanner")}
          activeOpacity={0.84}
        >
          <View style={styles.scanRewardIconWrap}>
            <Camera size={20} color="#FFFFFF" strokeWidth={2.5} />
          </View>
          <View style={styles.scanRewardTextWrap}>
            <Text style={styles.scanRewardTitle}>Scan Customer Reward</Text>
            <Text style={styles.scanRewardSub}>
              Customer completed their streak? Scan their barcode here.
            </Text>
          </View>
          <Sparkles size={16} color="#7C3AED" strokeWidth={2} />
        </TouchableOpacity>

        <View style={styles.footer}>
          <Heart size={12} color="#CBD5E1" />
          <Text style={styles.footerText}>Powered by FIND Coffee Streak</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F8F7",
  },

  header: {
    backgroundColor: "#14532D",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 7,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 8,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    marginTop: 2,
    fontWeight: "500",
  },
  headerSpacer: {
    width: 42,
  },

  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
    gap: 16,
  },

  sectionHeader: {
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },

  sectionIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F3E8FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sectionIconBadgeBlue: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#ECFEFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sectionIconBadgeGray: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  programCard: {
    borderRadius: 22,
    padding: 18,
    borderWidth: 1.5,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  programCardActive: {
    backgroundColor: "#F0FDF4",
    borderColor: "#86EFAC",
  },
  programCardInactive: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
  },
  programCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  programCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingRight: 10,
  },
  programIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  programIconActive: {
    backgroundColor: "#DCFCE7",
  },
  programIconInactive: {
    backgroundColor: "#F3F4F6",
  },
  programTextWrap: {
    flex: 1,
  },
  programEyebrow: {
    fontSize: 11,
    fontWeight: "700",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  programTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: -0.3,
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
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
    lineHeight: 17,
  },
  programStatusTextActive: {
    color: "#166534",
  },
  programSwitch: {
    marginLeft: 10,
  },
  programLiveBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#DCFCE7",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 14,
  },
  programLiveBannerText: {
    fontSize: 11,
    color: "#166534",
    fontWeight: "700",
  },

  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#EEF2F7",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    minHeight: 116,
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
    fontSize: 24,
    fontWeight: "900",
    color: "#111827",
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 6,
    textAlign: "center",
    fontWeight: "700",
    lineHeight: 14,
  },

  howItWorksCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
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
    marginRight: 12,
  },
  howItWorksTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
  },
  howItWorksSubtext: {
    marginTop: 2,
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },
  howItWorksPreview: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 10,
    fontWeight: "500",
    lineHeight: 18,
  },
  howItWorksExpanded: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    paddingTop: 18,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    marginTop: -8,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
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
    color: "#111827",
    marginBottom: 4,
  },
  howStepDesc: {
    fontSize: 13,
    color: "#6B7280",
    lineHeight: 18,
  },

  scanCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  scanHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  scanTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
  },
  scanSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },
  streakVisual: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingTop: 2,
  },
  streakDayWrap: {
    flex: 1,
    alignItems: "center",
  },
  streakConnectorWrap: {
    width: "100%",
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  streakConnector: {
    position: "absolute",
    left: -18,
    right: "50%",
    top: 18,
    height: 2,
    backgroundColor: "#E5E7EB",
  },
  streakDay: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    zIndex: 2,
  },
  streakDayFilled: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  streakDayReward: {
    backgroundColor: "#F5F3FF",
    borderColor: "#C4B5FD",
  },
  streakDayNum: {
    fontSize: 11,
    fontWeight: "800",
    color: "#9CA3AF",
  },
  streakDayLabel: {
    fontSize: 9,
    color: "#9CA3AF",
    marginTop: 5,
    fontWeight: "700",
    textAlign: "center",
  },
  streakDayLabelFilled: {
    color: "#166534",
  },
  streakDayLabelReward: {
    color: "#7C3AED",
    fontWeight: "800",
  },

  aliasCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#EEF2F7",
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
    marginRight: 12,
  },
  aliasToggleText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#374151",
  },
  aliasToggleSubtext: {
    marginTop: 2,
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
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
    paddingTop: 2,
  },
  aliasInfoRow: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: "flex-start",
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  aliasInfoText: {
    flex: 1,
    fontSize: 12,
    color: "#6B7280",
    lineHeight: 17,
  },
  aliasInput: {
    minHeight: 50,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    backgroundColor: "#FAFAFA",
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#111827",
    fontSize: 14,
    lineHeight: 20,
  },
  aliasSaveBtn: {
    marginTop: 12,
    height: 44,
    borderRadius: 13,
    paddingHorizontal: 18,
    backgroundColor: "#166534",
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

  scanRewardButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#F5F3FF",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: "#C4B5FD",
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  scanRewardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
  },
  scanRewardTextWrap: {
    flex: 1,
  },
  scanRewardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#4C1D95",
    letterSpacing: -0.2,
  },
  scanRewardSub: {
    marginTop: 3,
    fontSize: 11,
    color: "#7C3AED",
    fontWeight: "500",
    lineHeight: 15,
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 4,
    paddingBottom: 8,
    opacity: 0.55,
  },
  footerText: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "700",
  },

  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingIconWrap: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 14,
    color: "#6B7280",
    fontSize: 15,
    fontWeight: "600",
  },
});