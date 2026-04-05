import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  Share,
  Dimensions,
  Animated,
  Easing,
  Platform,
  ImageBackground,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  Gift,
  Users,
  Share2,
  Copy,
  Check,
  Wallet,
  ChevronRight,
  ChevronDown,
  Sparkles,
  UserPlus,
  DollarSign,
  Award,
  Star,
  Zap,
  Lock,
  Unlock,
  HelpCircle,
  Clock,
  Receipt,
} from "lucide-react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";

import { referralService, type ReferralStats, type ReferralRecord } from "../../services";
import { styles } from "./styles";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Floating coin animation component
function FloatingElement({ 
  delay = 0, 
  duration = 3000,
  translateY = 15,
  children 
}: { 
  delay?: number; 
  duration?: number;
  translateY?: number;
  children: React.ReactNode;
}) {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, {
            toValue: 1,
            duration: duration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(floatAnim, {
            toValue: 0,
            duration: duration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      ).start();
    }, delay);
    return () => clearTimeout(timeout);
  }, [delay, duration]);

  const translateYAnim = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -translateY],
  });

  return (
    <Animated.View style={{ transform: [{ translateY: translateYAnim }] }}>
      {children}
    </Animated.View>
  );
}

// Shimmer skeleton component
function ShimmerSkeleton({ width, height, style }: { width: number | string; height: number; style?: any }) {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmer = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    shimmer.start();
    return () => shimmer.stop();
  }, []);

  const translateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_WIDTH, SCREEN_WIDTH],
  });

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: height / 2,
          backgroundColor: "rgba(255,255,255,0.1)",
          overflow: "hidden",
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          transform: [{ translateX }],
        }}
      >
        <LinearGradient
          colors={["transparent", "rgba(255,255,255,0.2)", "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1, width: SCREEN_WIDTH * 0.5 }}
        />
      </Animated.View>
    </View>
  );
}

// Pulse animation for share button
function PulseAnimation({ children }: { children: React.ReactNode }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.03,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  return (
    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
      {children}
    </Animated.View>
  );
}

// Milestone reward card component
function MilestoneCard({ 
  amount, 
  description, 
  isUnlocked, 
  index,
  color = "#166534"
}: { 
  amount: string; 
  description: string; 
  isUnlocked: boolean;
  index: number;
  color?: string;
}) {
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, index * 100);
    return () => clearTimeout(timeout);
  }, [index]);

  return (
    <Animated.View style={{
      transform: [{ scale: scaleAnim }],
      opacity: opacityAnim,
      flex: 1,
      marginHorizontal: 6,
    }}>
      <LinearGradient
        colors={isUnlocked ? [color, `${color}DD`] : ["#374151", "#1F2937"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.milestoneCard}
      >
        {/* Lock icon */}
        <View style={styles.milestoneLockContainer}>
          {isUnlocked ? (
            <Unlock size={14} color="#16A34A" strokeWidth={2.5} />
          ) : (
            <Lock size={14} color="#64748B" strokeWidth={2.5} />
          )}
        </View>
        
        {/* Icon */}
        <View style={[
          styles.milestoneIconContainer,
          { backgroundColor: isUnlocked ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.1)" }
        ]}>
          <DollarSign size={24} color={isUnlocked ? "#FFFFFF" : "#9CA3AF"} strokeWidth={2} />
        </View>
        
        {/* Amount */}
        <Text style={[
          styles.milestoneAmount,
          { color: isUnlocked ? "#FFFFFF" : "#9CA3AF" }
        ]}>{amount}</Text>
        
        {/* Description */}
        <Text style={[
          styles.milestoneDescription,
          { color: isUnlocked ? "rgba(255,255,255,0.8)" : "#64748B" }
        ]}>{description}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

// Referral Item Component
function ReferralItem({ referral, index }: { referral: ReferralRecord; index: number }) {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }, index * 60);
    return () => clearTimeout(timeout);
  }, [index]);

  const step1Complete = referral.step1Complete ?? 
    ["signed_up", "scan_completed", "reward_credited", "SIGNED_UP", "SCAN_COMPLETED", "REWARD_CREDITED"].includes(referral.status);
  const step2Complete = referral.step2Complete ?? 
    ["scan_completed", "reward_credited", "SCAN_COMPLETED", "REWARD_CREDITED"].includes(referral.status);
  const rewardCredited = referral.rewardCredited ?? 
    ["reward_credited", "REWARD_CREDITED"].includes(referral.status);

  const initial = referral.referredUserName?.charAt(0)?.toUpperCase() || "?";

  return (
    <Animated.View
      style={[
        styles.referralItem,
        {
          transform: [{ translateX: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <LinearGradient
        colors={rewardCredited ? ["#16A34A", "#15803D"] : step1Complete ? ["#F59E0B", "#D97706"] : ["#64748B", "#4B5563"]}
        style={styles.referralAvatar}
      >
        <Text style={styles.referralAvatarText}>{initial}</Text>
      </LinearGradient>

      <View style={styles.referralInfo}>
        <Text style={styles.referralName} numberOfLines={1}>
          {referral.referredUserName || "Unknown User"}
        </Text>
        <View style={styles.referralStepsRow}>
          <View style={[styles.referralStepDot, step1Complete && styles.referralStepDotComplete]}>
            {step1Complete && <Check size={8} color="#FFF" strokeWidth={3} />}
          </View>
          <View style={[styles.referralStepLine, step1Complete && styles.referralStepLineComplete]} />
          <View style={[styles.referralStepDot, step2Complete && styles.referralStepDotComplete]}>
            {step2Complete && <Check size={8} color="#FFF" strokeWidth={3} />}
          </View>
        </View>
      </View>

      <View style={styles.referralRight}>
        {rewardCredited && (
          <Text style={styles.referralReward}>+$20</Text>
        )}
        <View style={[
          styles.referralStatusBadge,
          { backgroundColor: rewardCredited ? "#DCFCE7" : step2Complete ? "#FEF3C7" : "#F3F4F6" }
        ]}>
          <Text style={[
            styles.referralStatusText,
            { color: rewardCredited ? "#166534" : step2Complete ? "#92400E" : "#64748B" }
          ]}>
            {rewardCredited ? "Complete" : step2Complete ? "Pending" : step1Complete ? "Scan Needed" : "Pending"}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

// Empty state with animation
function AnimatedEmptyState() {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[
      styles.emptyState,
      { transform: [{ scale: scaleAnim }], opacity: opacityAnim }
    ]}>
      <View style={styles.emptyIconContainer}>
        <Users size={36} color="#94A3B8" strokeWidth={1.5} />
      </View>
      <Text style={styles.emptyTitle}>No Referrals Yet</Text>
      <Text style={styles.emptySubtitle}>
        Share your code to start earning rewards!
      </Text>
    </Animated.View>
  );
}

// FAQ Item Component
function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [expanded, setExpanded] = useState(false);
  const heightAnim = useRef(new Animated.Value(0)).current;

  const toggleExpand = () => {
    Animated.timing(heightAnim, {
      toValue: expanded ? 0 : 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    setExpanded(!expanded);
  };

  return (
    <TouchableOpacity style={styles.faqItem} onPress={toggleExpand} activeOpacity={0.7}>
      <View style={styles.faqHeader}>
        <Text style={styles.faqQuestion}>{question}</Text>
        <Animated.View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
          <ChevronDown size={20} color="#64748B" strokeWidth={2} />
        </Animated.View>
      </View>
      {expanded && (
        <Text style={styles.faqAnswer}>{answer}</Text>
      )}
    </TouchableOpacity>
  );
}

// Main Component
export default function ReferralScreen() {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showFAQ, setShowFAQ] = useState(false);

  // Animations
  const headerAnim = useRef(new Animated.Value(-50)).current;
  const contentAnim = useRef(new Animated.Value(30)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [statsRes, referralsRes] = await Promise.all([
        referralService.getStats(),
        referralService.getMyReferrals(1, 10),
      ]);
      setStats(statsRes);
      setReferrals(referralsRes.referrals);
    } catch (err: any) {
      console.error("[Referral] Failed to fetch data:", err);
      setError(err?.message || "Failed to load referral data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerAnim, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentAnim, {
        toValue: 0,
        duration: 600,
        delay: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 600,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleCopyCode = async () => {
    if (!stats?.referralCode) return;
    try {
      await Share.share({
        message: stats.referralCode,
        title: "Your Referral Code",
      });
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {}
  };

  const handleShare = async () => {
    if (!stats) return;
    try {
      await Share.share({
        message: `🎉 Join FIND App and get $20! Use my referral code: ${stats.referralCode}\n\nDownload the app and enter this code during signup to claim your bonus!`,
        title: "Your FIND Referral Code",
      });
    } catch (err) {
      console.error("[Referral] Share failed:", err);
    }
  };

  // Calculate milestones - using brand colors
  const totalEarned = stats?.totalEarned || 0;
  const milestones = [
    { amount: "$20", description: "First Referral", target: 20, color: "#166534" },
    { amount: "$100", description: "5 Friends", target: 100, color: "#15803D" },
    { amount: "$500+", description: "Unlimited!", target: 500, color: "#EA580C" },
  ];

  // Loading state - show same layout with skeleton loaders (no full green screen)
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        
        {/* Green header - same as main */}
        <LinearGradient
          colors={["#166534", "#15803D", "#14532D"]}
          style={{ paddingBottom: 20 }}
        >
          <View style={styles.headerTop}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
            <View style={{ flex: 1 }} />
            <View style={styles.walletBadge}>
              <ShimmerSkeleton width={60} height={24} style={{ borderRadius: 12 }} />
            </View>
          </View>
          
          {/* Hero skeleton */}
          <View style={{ alignItems: "center", paddingTop: 10, paddingBottom: 24 }}>
            <ShimmerSkeleton width={180} height={32} style={{ borderRadius: 8, marginBottom: 12 }} />
            <ShimmerSkeleton width={120} height={60} style={{ borderRadius: 8 }} />
          </View>
        </LinearGradient>
        
        {/* White content area with skeleton cards */}
        <View style={{ flex: 1, backgroundColor: "#F6F8F7", padding: 16 }}>
          <ShimmerSkeleton width="100%" height={160} style={{ borderRadius: 20, marginBottom: 16 }} />
          <ShimmerSkeleton width="100%" height={140} style={{ borderRadius: 16, marginBottom: 16 }} />
          <ShimmerSkeleton width="100%" height={100} style={{ borderRadius: 16 }} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      
      {/* Green gradient header section */}
      <LinearGradient
        colors={["#166534", "#15803D", "#14532D"]}
        style={{ paddingBottom: 20 }}
      >
          {/* Header */}
          <Animated.View style={[styles.headerTop, { transform: [{ translateY: headerAnim }] }]}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
            
            <View style={{ flex: 1 }} />
            
            {/* Wallet Badge */}
            <TouchableOpacity 
              style={styles.walletBadge}
              onPress={() => navigation.navigate("wallet")}
              activeOpacity={0.8}
            >
              <DollarSign size={14} color="#FCD34D" strokeWidth={2.5} />
              <Text style={styles.walletBadgeText}>${totalEarned.toFixed(2)}</Text>
              <ChevronRight size={14} color="rgba(255,255,255,0.6)" strokeWidth={2} />
            </TouchableOpacity>
            
            {/* Help Button */}
            <TouchableOpacity 
              style={styles.helpButton}
              onPress={() => setShowFAQ(!showFAQ)}
              activeOpacity={0.7}
            >
              <HelpCircle size={22} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
          </Animated.View>

          {/* Hero Section with floating elements */}
          <Animated.View style={[
            styles.heroSection,
            { opacity: contentOpacity, transform: [{ translateY: contentAnim }] }
          ]}>
            {/* Floating decorative elements */}
            <View style={styles.floatingElements}>
              <FloatingElement delay={0} duration={3000} translateY={12}>
                <View style={[styles.floatingCoin, { left: 20, top: 10 }]}>
                  <DollarSign size={16} color="#FFFFFF" strokeWidth={2.5} />
                </View>
              </FloatingElement>
              <FloatingElement delay={500} duration={3500} translateY={15}>
                <View style={[styles.floatingCoin, { right: 30, top: 0 }]}>
                  <Sparkles size={18} color="#FFFFFF" strokeWidth={2} />
                </View>
              </FloatingElement>
              <FloatingElement delay={800} duration={2800} translateY={10}>
                <View style={[styles.floatingCoin, { left: 50, top: 60 }]}>
                  <Star size={14} color="#FFFFFF" strokeWidth={2} />
                </View>
              </FloatingElement>
              <FloatingElement delay={300} duration={3200} translateY={14}>
                <View style={[styles.floatingCoin, { right: 50, top: 50 }]}>
                  <Gift size={16} color="#FFFFFF" strokeWidth={2} />
                </View>
              </FloatingElement>
            </View>

            {/* Main Hero Text */}
            <Text style={styles.heroTitle}>Refer & Earn</Text>
            <View style={styles.heroAmountContainer}>
              <Text style={styles.heroAmountText}>$</Text>
              <Text style={styles.heroAmountNumber}>20</Text>
              <View style={styles.heroAmountCircle}>
                <Text style={styles.heroAmountCircleText}>per friend!</Text>
              </View>
            </View>
          </Animated.View>
        </LinearGradient>

        {/* Scrollable content on light background */}
        <ScrollView
          style={{ flex: 1, backgroundColor: "#F6F8F7" }}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={["#166534"]}
              tintColor="#166534"
            />
          }
        >
          {/* How It Works Card */}
          <Animated.View style={[
            styles.howItWorksCard,
            { opacity: contentOpacity, transform: [{ translateY: contentAnim }], marginTop: 16 }
          ]}>
            <Text style={styles.howItWorksTitle}>How it works?</Text>
            
            <View style={styles.progressTiers}>
              {/* Tier 1 */}
              <View style={styles.progressTier}>
                <View style={styles.tierBadge}>
                  <Text style={styles.tierBadgeText}>Earn $20</Text>
                </View>
                <View style={styles.tierIconContainer}>
                  <UserPlus size={24} color="#166534" strokeWidth={2} />
                </View>
                <Text style={styles.tierLabel}>Friend</Text>
                <Text style={styles.tierDescription}>Signs Up</Text>
              </View>

              {/* Progress Line */}
              <View style={styles.progressLine}>
                <View style={styles.progressLineFill} />
              </View>

              {/* Tier 2 */}
              <View style={styles.progressTier}>
                <View style={styles.tierBadge}>
                  <Text style={styles.tierBadgeText}>+ Scan</Text>
                </View>
                <View style={styles.tierIconContainer}>
                  <Receipt size={24} color="#166534" strokeWidth={2} />
                </View>
                <Text style={styles.tierLabel}>First</Text>
                <Text style={styles.tierDescription}>Receipt</Text>
              </View>

              {/* Progress Line */}
              <View style={styles.progressLine}>
                <View style={styles.progressLineFill} />
              </View>

              {/* Tier 3 */}
              <View style={styles.progressTier}>
                <View style={[styles.tierBadge, { backgroundColor: "#16A34A" }]}>
                  <Text style={styles.tierBadgeText}>🎉 Done!</Text>
                </View>
                <View style={styles.tierIconContainer}>
                  <Gift size={24} color="#166534" strokeWidth={2} />
                </View>
                <Text style={styles.tierLabel}>Both Get</Text>
                <Text style={styles.tierDescription}>$20!</Text>
              </View>
            </View>
          </Animated.View>

          {/* Referral Code Card */}
          <Animated.View style={[
            styles.codeCard,
            { opacity: contentOpacity, transform: [{ translateY: contentAnim }] }
          ]}>
            <View style={styles.codeHeader}>
              <Text style={styles.codeLabel}>YOUR REFERRAL CODE</Text>
              <TouchableOpacity
                style={styles.copyButton}
                onPress={handleCopyCode}
                activeOpacity={0.7}
              >
                {copied ? (
                  <>
                    <Check size={14} color="#16A34A" strokeWidth={2.5} />
                    <Text style={[styles.copyText, { color: "#16A34A" }]}>Copied!</Text>
                  </>
                ) : (
                  <>
                    <Copy size={14} color="#166534" strokeWidth={2} />
                    <Text style={[styles.copyText, { color: "#166534" }]}>Copy</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.codeDisplay}>
              <Text style={styles.codeText}>{stats?.referralCode || "---"}</Text>
            </View>

            {/* Share Button - Green like WhatsApp */}
            <PulseAnimation>
              <TouchableOpacity
                style={styles.shareButton}
                onPress={handleShare}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={["#22C55E", "#16A34A"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.shareButtonGradient}
                >
                  <Share2 size={20} color="#FFFFFF" strokeWidth={2.5} />
                  <Text style={styles.shareButtonText}>Share with Friends</Text>
                </LinearGradient>
              </TouchableOpacity>
            </PulseAnimation>
          </Animated.View>

          {/* Milestone Rewards Section */}
          <View style={styles.milestonesSection}>
            <Text style={styles.sectionTitle}>Milestone Rewards</Text>
            <View style={styles.milestonesRow}>
              {milestones.map((milestone, index) => (
                <MilestoneCard
                  key={milestone.amount}
                  amount={milestone.amount}
                  description={milestone.description}
                  isUnlocked={totalEarned >= milestone.target}
                  index={index}
                  color={milestone.color}
                />
              ))}
            </View>
          </View>

          {/* Stats Banner */}
          {stats && (stats.totalSignups > 0 || stats.successfulReferrals > 0) && (
            <View style={styles.statsBanner}>
              <View style={styles.statBannerItem}>
                <Text style={styles.statBannerValue}>{stats.totalSignups}</Text>
                <Text style={styles.statBannerLabel}>Sign Ups</Text>
              </View>
              <View style={styles.statBannerDivider} />
              <View style={styles.statBannerItem}>
                <Text style={styles.statBannerValue}>{stats.successfulReferrals}</Text>
                <Text style={styles.statBannerLabel}>Completed</Text>
              </View>
              <View style={styles.statBannerDivider} />
              <View style={styles.statBannerItem}>
                <Text style={[styles.statBannerValue, { color: "#16A34A" }]}>${stats.totalEarned}</Text>
                <Text style={styles.statBannerLabel}>Earned</Text>
              </View>
            </View>
          )}

          {/* Recent Referrals */}
          <View style={styles.referralsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Referrals</Text>
              {referrals.length > 2 && (
                <TouchableOpacity 
                  onPress={() => navigation.navigate("ReferralHistory")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.viewAllText}>View All</Text>
                </TouchableOpacity>
              )}
            </View>

            {referrals.length === 0 ? (
              <AnimatedEmptyState />
            ) : (
              <View style={styles.referralsList}>
                {referrals.slice(0, 2).map((referral, index) => (
                  <ReferralItem key={referral._id} referral={referral} index={index} />
                ))}
                {referrals.length > 2 && (
                  <TouchableOpacity 
                    style={styles.viewMoreButton}
                    onPress={() => navigation.navigate("ReferralHistory")}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.viewMoreText}>
                      +{referrals.length - 2} more referrals
                    </Text>
                    <ChevronRight size={16} color="#166534" strokeWidth={2} />
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* FAQ Section */}
          {showFAQ && (
            <View style={styles.faqSection}>
              <Text style={styles.sectionTitle}>FAQs</Text>
              <View style={styles.faqContainer}>
                <FAQItem 
                  question="How does the referral program work?"
                  answer="Share your unique code with friends. When they sign up and scan their first receipt, you both get $20!"
                />
                <FAQItem 
                  question="How many friends can I invite?"
                  answer="There's no limit! Invite as many friends as you want and earn $20 for each successful referral."
                />
                <FAQItem 
                  question="When will I receive my reward?"
                  answer="Rewards are credited instantly once your friend completes both steps: signing up with your code AND scanning their first receipt."
                />
                <FAQItem 
                  question="Where will my rewards be credited?"
                  answer="All rewards go directly to your in-app wallet. You can view and withdraw them from the Wallet section."
                />
              </View>
            </View>
          )}

          {/* Wallet CTA */}
          <TouchableOpacity
            style={styles.walletCTA}
            onPress={() => navigation.navigate("wallet")}
            activeOpacity={0.85}
          >
            <View style={styles.walletCTALeft}>
              <LinearGradient
                colors={["#166534", "#15803D"]}
                style={styles.walletCTAIcon}
              >
                <Wallet size={22} color="#FFFFFF" strokeWidth={2} />
              </LinearGradient>
              <View>
                <Text style={styles.walletCTATitle}>Your Wallet</Text>
                <Text style={styles.walletCTASubtitle}>View balance & history</Text>
              </View>
            </View>
            <ChevronRight size={22} color="#64748B" strokeWidth={2} />
          </TouchableOpacity>
        </ScrollView>
    </View>
  );
}
