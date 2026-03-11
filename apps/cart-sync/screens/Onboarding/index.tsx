import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  BackHandler,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ONBOARDING_COMPLETE_KEY } from "../../constants/storageKeys";
import { useNavigation, CommonActions } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { LinearGradient } from "expo-linear-gradient";
import {
  Package,
  RefreshCw,
  BarChart3,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Bell,
  Zap,
} from "lucide-react-native";

const { width, height } = Dimensions.get("window");
const rs = (s: number, m: number, l?: number) =>
  width < 375 ? s : width >= 414 ? (l ?? m) : m;

type NavProp = NativeStackNavigationProp<RootStackParamList>;

/* ── Mini bar chart for slide 3 ── */
const MiniBarChart = () => {
  const bars = [
    { h: 40, color: "rgba(255,255,255,0.35)" },
    { h: 65, color: "rgba(255,255,255,0.5)" },
    { h: 50, color: "rgba(255,255,255,0.35)" },
    { h: 82, color: "#fff" },
    { h: 70, color: "rgba(255,255,255,0.7)" },
    { h: 55, color: "rgba(255,255,255,0.4)" },
    { h: 90, color: "#4ade80" },
  ];
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: 64 }}>
      {bars.map((b, i) => (
        <View
          key={i}
          style={{
            width: 14,
            height: (b.h / 100) * 64,
            backgroundColor: b.color,
            borderRadius: 4,
          }}
        />
      ))}
    </View>
  );
};

/* ── Slide illustrations ── */
const Slide1Illustration = () => (
  <>
    {/* Top-left: product count card */}
    <View style={[s.floatCard, { top: rs(56, 72, 88), left: rs(20, 28, 36) }]}>
      <Text style={s.floatCardLabel}>TOTAL PRODUCTS</Text>
      <Text style={s.floatCardBig}>124</Text>
      <View style={s.floatCardRow}>
        <View style={[s.statusDot, { backgroundColor: "#4ade80" }]} />
        <Text style={s.floatCardSub}>All synced</Text>
      </View>
    </View>

    {/* Center icon */}
    <View style={s.centerCircleOuter}>
      <View style={s.centerCircleInner}>
        <Package color="#166534" size={rs(52, 60, 68)} strokeWidth={1.5} />
      </View>
    </View>

    {/* Bottom-right: low stock alert */}
    <View style={[s.floatCard, { bottom: rs(64, 80, 96), right: rs(20, 28, 36), alignItems: "flex-end" }]}>
      <View style={[s.floatCardRow, { marginBottom: 4 }]}>
        <AlertTriangle color="#fbbf24" size={12} />
        <Text style={[s.floatCardLabel, { color: "#fde68a" }]}>LOW STOCK</Text>
      </View>
      <Text style={s.floatCardBig}>5 items</Text>
      <Text style={s.floatCardSub}>Need reorder</Text>
    </View>

    {/* Bottom-left: sync pill */}
    <View style={[s.livePill, { bottom: rs(34, 48, 56), left: rs(20, 28, 36) }]}>
      <View style={s.liveDot} />
      <Text style={s.livePillText}>Live sync on</Text>
    </View>
  </>
);

const Slide2Illustration = () => (
  <>
    {/* Top-right: auto-reorder toggle */}
    <View style={[s.floatCard, { top: rs(56, 72, 88), right: rs(20, 28, 36), alignItems: "flex-end" }]}>
      <Text style={s.floatCardLabel}>AUTO REORDER</Text>
      <View style={[s.toggleTrack, { marginVertical: 6 }]}>
        <View style={s.toggleThumb} />
      </View>
      <Text style={[s.floatCardSub, { color: "#4ade80" }]}>Enabled</Text>
    </View>

    {/* Center icon */}
    <View style={s.centerCircleOuter}>
      <View style={s.centerCircleInner}>
        <RefreshCw color="#065f46" size={rs(52, 60, 68)} strokeWidth={1.5} />
      </View>
    </View>

    {/* Bottom-left: restocked card */}
    <View style={[s.floatCard, { bottom: rs(64, 80, 96), left: rs(20, 28, 36) }]}>
      <Text style={s.floatCardLabel}>TODAY</Text>
      <Text style={s.floatCardBig}>3 restocked</Text>
      <View style={s.floatCardRow}>
        <Zap color="#4ade80" size={11} />
        <Text style={[s.floatCardSub, { color: "#4ade80" }]}>Saved 2h</Text>
      </View>
    </View>

    {/* Notification pill */}
    <View style={[s.notifPill, { bottom: rs(34, 48, 56), right: rs(20, 28, 36) }]}>
      <Bell color="#fff" size={11} />
      <Text style={s.livePillText}>Coffee ≤ 10 units</Text>
    </View>
  </>
);

const Slide3Illustration = () => (
  <>
    {/* Top-left: growth card */}
    <View style={[s.floatCard, { top: rs(56, 72, 88), left: rs(20, 28, 36) }]}>
      <Text style={s.floatCardLabel}>THIS WEEK</Text>
      <View style={s.floatCardRow}>
        <TrendingUp color="#4ade80" size={16} />
        <Text style={[s.floatCardBig, { color: "#4ade80" }]}>+23%</Text>
      </View>
      <Text style={s.floatCardSub}>vs last week</Text>
    </View>

    {/* Center: bar chart card */}
    <View style={s.chartCard}>
      <Text style={s.floatCardLabel}>WEEKLY SALES</Text>
      <MiniBarChart />
      <View style={[s.floatCardRow, { marginTop: 8 }]}>
        <View style={[s.statusDot, { backgroundColor: "#4ade80" }]} />
        <Text style={s.floatCardSub}>Mon – Sun</Text>
      </View>
    </View>

    {/* Bottom-right: top product */}
    <View style={[s.floatCard, { bottom: rs(48, 64, 80), right: rs(20, 28, 36), alignItems: "flex-end" }]}>
      <Text style={s.floatCardLabel}>TOP SELLER</Text>
      <Text style={s.floatCardBig}>Latte</Text>
      <View style={[s.floatCardRow, { marginTop: 2 }]}>
        <CheckCircle2 color="#4ade80" size={11} />
        <Text style={s.floatCardSub}>142 sold</Text>
      </View>
    </View>
  </>
);

const SLIDES = [
  {
    id: 1,
    gradient: ["#0d3d20", "#166534"] as [string, string],
    title: "Manage Store\nInventory",
    description: "Track all your products in real-time with smart stock management built for modern stores.",
    illustration: Slide1Illustration,
  },
  {
    id: 2,
    gradient: ["#022c22", "#065f46"] as [string, string],
    title: "Restock with\nOne Tap",
    description: "Quick reorders, automated alerts, and bulk updates so you never miss a sale.",
    illustration: Slide2Illustration,
  },
  {
    id: 3,
    gradient: ["#0f2d18", "#14532d"] as [string, string],
    title: "Data-Driven\nDecisions",
    description: "Intelligent reorder suggestions based on your sales trends and inventory patterns.",
    illustration: Slide3Illustration,
  },
];

// Increase sheet height so long descriptions on first/second slide never get clipped
const SHEET_HEIGHT = rs(280, 310, 340);

const OnboardingScreen = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<any>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const navigation = useNavigation<NavProp>();

  useEffect(() => {
    const backHandler = BackHandler.addEventListener("hardwareBackPress", () => {
      if (currentIndex === 0) {
        BackHandler.exitApp();
        return true;
      }
      goTo(currentIndex - 1);
      return true;
    });
    return () => backHandler.remove();
  }, [currentIndex]);

  const goTo = (idx: number) => {
    Animated.sequence([
      Animated.timing(slideAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
    setCurrentIndex(idx);
    scrollViewRef.current?.scrollTo({ x: idx * width, animated: true });
  };

  const handleScrollEnd = (event: any) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < SLIDES.length) {
      Animated.sequence([
        Animated.timing(slideAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
      setCurrentIndex(newIndex);
    }
  };

  const markDone = () => {
    AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, "true").catch(console.error);
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: "sign-in" }] }));
  };

  const current = SLIDES[currentIndex];
  const isLast = currentIndex === SLIDES.length - 1;
  const sheetOpacity = slideAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.6] });
  const sheetTranslate = slideAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={current.gradient[0]} />

      {/* Horizontal scroll for gradient backgrounds */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        decelerationRate="fast"
        snapToInterval={width}
        scrollEventThrottle={16}
        style={StyleSheet.absoluteFill}
      >
        {SLIDES.map((slide) => {
          const Illustration = slide.illustration;
          return (
            <LinearGradient
              key={slide.id}
              colors={slide.gradient}
              style={[s.gradientPage, { width }]}
            >
              {/* Subtle dot grid pattern */}
              <View style={s.dotGrid} pointerEvents="none">
                {Array.from({ length: 80 }).map((_, i) => (
                  <View key={i} style={s.gridDot} />
                ))}
              </View>
              <Illustration />
            </LinearGradient>
          );
        })}
      </ScrollView>

      {/* Bottom white sheet */}
      <Animated.View
        style={[
          s.sheet,
          { opacity: sheetOpacity, transform: [{ translateY: sheetTranslate }] },
        ]}
      >
        {/* Handle */}
        <View style={s.handle} />

        {/* Slide number */}
        <Text style={s.slideNum}>{String(currentIndex + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}</Text>

        {/* Title */}
        <Text style={s.title}>{current.title}</Text>

        {/* Description */}
        <Text style={s.description}>{current.description}</Text>

        {/* Bottom row */}
        <View style={s.bottomRow}>
          {/* Dots */}
          <View style={s.dotsRow}>
            {SLIDES.map((_, idx) => (
              <TouchableOpacity key={idx} onPress={() => goTo(idx)}>
                <View
                  style={[
                    s.dot,
                    idx === currentIndex
                      ? [s.dotActive, { backgroundColor: current.gradient[1] }]
                      : s.dotInactive,
                  ]}
                />
              </TouchableOpacity>
            ))}
          </View>

          {/* Nav button(s) */}
          {isLast ? (
            <TouchableOpacity onPress={markDone} activeOpacity={0.85} style={s.getStartedWrapper}>
              <LinearGradient colors={current.gradient} style={s.getStartedBtn}>
                <Text style={s.getStartedText}>Get Started</Text>
                <ArrowRight color="#fff" size={18} />
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <View style={s.rightButtons}>
              <TouchableOpacity onPress={markDone} style={s.skipBtn}>
                <Text style={s.skipText}>Skip</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => goTo(currentIndex + 1)} activeOpacity={0.85} style={s.nextWrapper}>
                <LinearGradient colors={current.gradient} style={s.nextBtn}>
                  <ChevronRight color="#fff" size={22} />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0d3d20" },

  /* Full-screen gradient page */
  gradientPage: {
    flex: 1,
    height,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },

  /* Dot grid texture */
  dotGrid: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 28,
    opacity: 0.25,
  },
  gridDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.5)",
  },

  /* Floating cards */
  floatCard: {
    position: "absolute",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backdropFilter: "blur(10px)",
  },
  floatCardLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "rgba(255,255,255,0.6)",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  floatCardBig: {
    fontSize: 22,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  floatCardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  floatCardSub: {
    fontSize: 11,
    color: "rgba(255,255,255,0.65)",
    fontWeight: "600",
  },

  /* Center icon */
  centerCircleOuter: {
    width: rs(130, 156, 176),
    height: rs(130, 156, 176),
    borderRadius: rs(65, 78, 88),
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  centerCircleInner: {
    width: rs(100, 120, 136),
    height: rs(100, 120, 136),
    borderRadius: rs(50, 60, 68),
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },

  /* Live pill */
  livePill: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  liveDot: {
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: "#4ade80",
  },
  livePillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
  },

  /* Notif pill */
  notifPill: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(251,191,36,0.2)",
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.4)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },

  /* Toggle (slide 2) */
  toggleTrack: {
    width: 40,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#4ade80",
    justifyContent: "center",
    alignItems: "flex-end",
    paddingHorizontal: 3,
  },
  toggleThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#fff",
  },

  /* Status dot */
  statusDot: {
    width: 7, height: 7, borderRadius: 4,
  },

  /* Bar chart card (slide 3) */
  chartCard: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
    padding: 16,
  },

  /* White bottom sheet */
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: SHEET_HEIGHT,
    backgroundColor: "#fff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: rs(24, 28, 32),
    paddingTop: 12,
    paddingBottom: rs(24, 32, 40),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 16,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e2e8f0",
    alignSelf: "center",
    marginBottom: 16,
  },
  slideNum: {
    fontSize: 11,
    fontWeight: "800",
    color: "#cbd5e1",
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  title: {
    fontSize: rs(24, 28, 32),
    fontWeight: "800",
    color: "#0f172a",
    letterSpacing: -0.8,
    lineHeight: rs(30, 35, 40),
    marginBottom: rs(6, 8, 10),
  },
  description: {
    fontSize: rs(13, 14, 15),
    color: "#64748b",
    lineHeight: rs(19, 21, 23),
    fontWeight: "500",
    flex: 1,
  },

  /* Bottom row */
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: rs(12, 14, 16),
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: { height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
  dotInactive: { width: 8, backgroundColor: "#e2e8f0" },

  rightButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  skipBtn: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  skipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#94a3b8",
  },
  nextWrapper: {
    borderRadius: 50,
    shadowColor: "#166534",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  nextBtn: {
    width: rs(48, 54, 60),
    height: rs(48, 54, 60),
    borderRadius: rs(24, 27, 30),
    justifyContent: "center",
    alignItems: "center",
  },
  getStartedWrapper: {
    borderRadius: 14,
    shadowColor: "#166534",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  getStartedBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: rs(13, 15, 16),
    borderRadius: 14,
  },
  getStartedText: {
    color: "#fff",
    fontSize: rs(14, 15, 16),
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});

export default OnboardingScreen;
