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
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  Gift,
  Share2,
  Copy,
  Check,
  Wallet,
  ChevronRight,
  ChevronDown,
  UserPlus,
  DollarSign,
  Lock,
  Unlock,
  Receipt,
  Hash,
  Sparkles,
} from "lucide-react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";

import { referralService, type ReferralStats, type ReferralRecord } from "../../services";
import { styles } from "./styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const HEADER_RADIUS = 28;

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

// Milestone reward card — clean bordered tiles
function MilestoneCard({
  amount,
  description,
  isUnlocked,
  index,
}: {
  amount: string;
  description: string;
  isUnlocked: boolean;
  index: number;
}) {
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacityAnim, {
      toValue: 1,
      duration: 340,
      delay: index * 70,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [index, opacityAnim]);

  return (
    <Animated.View
      style={[
        styles.milestoneWrap,
        { opacity: opacityAnim },
      ]}
    >
      <View
        style={[
          styles.milestoneCard,
          isUnlocked ? styles.milestoneCardActive : styles.milestoneCardIdle,
        ]}
      >
        <View style={styles.milestoneLockContainer}>
          {isUnlocked ? (
            <Unlock size={14} color="#166534" strokeWidth={2.5} />
          ) : (
            <Lock size={14} color="#A8A29E" strokeWidth={2.5} />
          )}
        </View>
        <View
          style={[
            styles.milestoneIconContainer,
            isUnlocked ? styles.milestoneIconOn : styles.milestoneIconOff,
          ]}
        >
          <DollarSign
            size={22}
            color={isUnlocked ? "#166534" : "#A8A29E"}
            strokeWidth={2}
          />
        </View>
        <Text
          style={[
            styles.milestoneAmount,
            isUnlocked ? styles.milestoneAmountOn : styles.milestoneAmountOff,
          ]}
        >
          {amount}
        </Text>
        <Text
          style={[
            styles.milestoneDescription,
            isUnlocked ? styles.milestoneDescriptionOn : styles.milestoneDescriptionOff,
          ]}
        >
          {description}
        </Text>
      </View>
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

  const avatarBg = rewardCredited
    ? "#166534"
    : step1Complete
      ? "#CA8A04"
      : "#78716C";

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
      <View style={[styles.referralAvatar, { backgroundColor: avatarBg }]}>
        <Text style={styles.referralAvatarText}>{initial}</Text>
      </View>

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
          <Text style={styles.referralReward}>
            +$
            {typeof referral.rewardAmount === "number" && referral.rewardAmount % 1 === 0
              ? referral.rewardAmount
              : Number(referral.rewardAmount ?? 0).toFixed(2)}
          </Text>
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
function AnimatedEmptyState({
  nested,
  rewardPerReferral,
}: {
  nested?: boolean;
  rewardPerReferral: number;
}) {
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
      nested ? styles.emptyStateNested : styles.emptyState,
      { transform: [{ scale: scaleAnim }], opacity: opacityAnim }
    ]}>
      <View style={styles.emptyIconContainer}>
        <Gift size={32} color="#166534" strokeWidth={1.8} />
      </View>
      <Text style={styles.emptyTitle}>No referrals yet</Text>
      <Text style={styles.emptySubtitle}>
        Share your code from below. When a friend signs up and completes their first scan, you each get $
        {rewardPerReferral % 1 === 0 ? rewardPerReferral : rewardPerReferral.toFixed(2)}.
      </Text>
    </Animated.View>
  );
}

// FAQ Item Component
function FAQItem({
  question,
  answer,
  isLast,
}: {
  question: string;
  answer: string;
  isLast?: boolean;
}) {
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
    <TouchableOpacity
      style={[styles.faqItem, isLast && styles.faqItemLast]}
      onPress={toggleExpand}
      activeOpacity={0.7}
    >
      <View style={styles.faqHeader}>
        <Text style={styles.faqQuestion}>{question}</Text>
        <View style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }}>
          <ChevronDown size={20} color="#64748B" strokeWidth={2} />
        </View>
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
    const welcome = stats.welcomeBonus ?? 5;
    try {
      await Share.share({
        message: `Join FIND and get $${welcome}. Use my referral code: ${stats.referralCode}\n\nEnter this code when you sign up to claim your bonus.`,
        title: "Your FIND Referral Code",
      });
    } catch (err) {
      console.error("[Referral] Share failed:", err);
    }
  };

  const rewardPer = stats?.rewardPerReferral ?? 5;
  const totalEarned = stats?.totalEarned || 0;
  const milestones = [
    { amount: "$5", description: "First reward", target: 5, color: "#166534" },
    { amount: "$20", description: "$20 total", target: 20, color: "#15803D" },
    { amount: "$50", description: "$50 total", target: 50, color: "#EA580C" },
  ];

  // Loading state - show same layout with skeleton loaders (no full green screen)
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        
        <View style={[styles.headerShell, { borderBottomLeftRadius: HEADER_RADIUS, borderBottomRightRadius: HEADER_RADIUS }]}>
          <LinearGradient
            colors={["#082818", "#14532D", "#166534"]}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={["transparent", "rgba(251, 191, 36, 0.2)"]}
            locations={[0.55, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
              </TouchableOpacity>
              <View style={{ flex: 1 }} />
              <View style={styles.walletBadge}>
                <ShimmerSkeleton width={60} height={24} style={{ borderRadius: 12 }} />
              </View>
            </View>
            <View style={{ alignItems: "center", paddingTop: 8, paddingBottom: 20 }}>
              <ShimmerSkeleton width={140} height={22} style={{ borderRadius: 11, marginBottom: 14 }} />
              <ShimmerSkeleton width={220} height={28} style={{ borderRadius: 8, marginBottom: 10 }} />
            </View>
          </View>
        </View>
        
        {/* White content area with skeleton cards */}
        <View style={{ flex: 1, backgroundColor: "#F4F4F5", padding: 16 }}>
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
      
      <View style={[styles.headerShell, { borderBottomLeftRadius: HEADER_RADIUS, borderBottomRightRadius: HEADER_RADIUS }]}>
        <LinearGradient
          colors={["#082818", "#14532D", "#166534"]}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={["transparent", "rgba(251, 191, 36, 0.22)"]}
          locations={[0.5, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={styles.headerContent}>
          <Animated.View style={[styles.headerTop, { transform: [{ translateY: headerAnim }] }]}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
            <View style={{ flex: 1 }} />
            <TouchableOpacity
              style={styles.walletBadge}
              onPress={() => navigation.navigate("wallet")}
              activeOpacity={0.8}
            >
              <DollarSign size={14} color="#FCD34D" strokeWidth={2.5} />
              <Text style={styles.walletBadgeText}>${totalEarned.toFixed(2)}</Text>
              <ChevronRight size={14} color="rgba(255,255,255,0.6)" strokeWidth={2} />
            </TouchableOpacity>
          </Animated.View>

          <Animated.View
            style={[
              styles.heroSection,
              { opacity: contentOpacity, transform: [{ translateY: contentAnim }] },
            ]}
          >
            <Text style={styles.heroKicker}>Referral rewards</Text>
            <Text style={styles.heroTitle}>Refer & earn</Text>
            <View style={styles.heroChipsRow}>
              <View style={styles.heroChipGoldWrap}>
                <LinearGradient
                  colors={["#FDE68A", "#FBBF24", "#F59E0B"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.heroChipGoldInner}
                >
                  <Text style={styles.heroChipGoldText}>${rewardPer} each</Text>
                </LinearGradient>
              </View>
              <View style={styles.heroChipGlass}>
                <Sparkles size={14} color="#FDE68A" strokeWidth={2.2} />
                <Text style={styles.heroChipGlassText}>You + friend</Text>
              </View>
            </View>
            <Text style={styles.heroSubtitle}>
              Share your code. When they complete their first scan, you each get{" "}
              <Text style={styles.heroSubtitleEm}>${rewardPer}</Text> in your wallet.
            </Text>
          </Animated.View>
        </View>
      </View>

        {/* Scrollable content on light background */}
        <ScrollView
          style={{ flex: 1, backgroundColor: "#F4F4F5" }}
          contentContainerStyle={{ paddingBottom: 100, paddingTop: 12 }}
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
          {/* How it works */}
          <Animated.View
            style={[
              styles.howItWorksCard,
              {
                opacity: contentOpacity,
                transform: [{ translateY: contentAnim }],
              },
            ]}
          >
            <Text style={styles.blockTitle}>How it works</Text>
            <Text style={styles.blockSubtitle}>
              Three steps. Rewards are credited when your friend completes their first scan.
            </Text>
            <View style={styles.progressTiers}>
              <View style={styles.progressTier}>
                <View style={styles.tierStepNumber}>
                  <Text style={styles.tierStepNumberText}>1</Text>
                </View>
                <View style={styles.tierIconContainer}>
                  <UserPlus size={22} color="#166534" strokeWidth={2} />
                </View>
                <Text style={styles.tierDescription}>Friend signs up with your code</Text>
              </View>
              <View style={styles.progressLine}>
                <View style={styles.progressLineFill} />
              </View>
              <View style={styles.progressTier}>
                <View style={styles.tierStepNumber}>
                  <Text style={styles.tierStepNumberText}>2</Text>
                </View>
                <View style={styles.tierIconContainer}>
                  <Receipt size={22} color="#166534" strokeWidth={2} />
                </View>
                <Text style={styles.tierDescription}>They scan a qualifying receipt</Text>
              </View>
              <View style={styles.progressLine}>
                <View style={styles.progressLineFill} />
              </View>
              <View style={styles.progressTier}>
                <View style={styles.tierStepNumber}>
                  <Text style={styles.tierStepNumberText}>3</Text>
                </View>
                <View style={[styles.tierIconContainer, styles.tierIconFinal]}>
                  <Gift size={22} color="#166534" strokeWidth={2} />
                </View>
                <Text style={styles.tierDescription}>You both receive ${rewardPer}</Text>
              </View>
            </View>
          </Animated.View>

          {/* Referral code */}
          <Animated.View
            style={[
              styles.codeCardOuter,
              { opacity: contentOpacity, transform: [{ translateY: contentAnim }] },
            ]}
          >
            <View style={styles.codeCard}>
              <View style={styles.codeHeader}>
                <View style={styles.codeLabelRow}>
                  <View style={styles.codeLabelIcon}>
                    <Hash size={17} color="#166534" strokeWidth={2.2} />
                  </View>
                  <Text style={styles.codeLabel}>Your referral code</Text>
                </View>
                <TouchableOpacity
                  style={styles.copyButton}
                  onPress={handleCopyCode}
                  activeOpacity={0.7}
                >
                  {copied ? (
                    <>
                      <Check size={16} color="#166534" strokeWidth={2.5} />
                      <Text style={[styles.copyText, { color: "#166534" }]}>Copied</Text>
                    </>
                  ) : (
                    <>
                      <Copy size={16} color="#404040" strokeWidth={2} />
                      <Text style={styles.copyText}>Copy</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.codeDisplay}>
                <Text style={styles.codeText}>{stats?.referralCode || "—"}</Text>
                <Text style={styles.codeHint}>Ask your friend to enter this code when they create an account.</Text>
              </View>

              <TouchableOpacity
                onPress={handleShare}
                activeOpacity={0.88}
                style={styles.shareButtonWrap}
              >
                <LinearGradient
                  colors={["#4ADE80", "#22C55E", "#166534"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.shareButtonGradient}
                >
                  <Share2 size={20} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.shareButtonText}>Share your invite</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Milestones */}
          <View style={styles.milestonesSection}>
            <View style={styles.sectionCard}>
              <Text style={styles.blockTitle}>Milestone outlook</Text>
              <Text style={[styles.blockSubtitleSmall, styles.sectionCardSubtitle]}>
                Based on total rewards earned from referrals.
              </Text>
              <View style={styles.milestonesRow}>
                {milestones.map((milestone, index) => (
                  <MilestoneCard
                    key={milestone.amount}
                    amount={milestone.amount}
                    description={milestone.description}
                    isUnlocked={totalEarned >= milestone.target}
                    index={index}
                  />
                ))}
              </View>
            </View>
          </View>

          {/* Stats */}
          {stats && (stats.totalSignups > 0 || stats.successfulReferrals > 0) && (
            <LinearGradient
              colors={["#FFFFFF", "#F0FDF4", "#ECFDF5"]}
              locations={[0, 0.55, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.statsBanner}
            >
              <View style={styles.statBannerItem}>
                <Text style={styles.statBannerValue}>{stats.totalSignups}</Text>
                <Text style={styles.statBannerLabel}>Sign ups</Text>
              </View>
              <View style={styles.statBannerDivider} />
              <View style={styles.statBannerItem}>
                <Text style={styles.statBannerValue}>{stats.successfulReferrals}</Text>
                <Text style={styles.statBannerLabel}>Completed</Text>
              </View>
              <View style={styles.statBannerDivider} />
              <View style={styles.statBannerItem}>
                <Text style={[styles.statBannerValue, styles.statBannerValueAccent]}>
                  ${Number(stats.totalEarned ?? 0).toFixed(2)}
                </Text>
                <Text style={styles.statBannerLabel}>Earned</Text>
              </View>
            </LinearGradient>
          )}

          {/* Recent referrals */}
          <View style={styles.referralsSection}>
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionHeaderText}>
                  <Text style={styles.blockTitle}>Recent referrals</Text>
                  <Text style={[styles.blockSubtitleSmall, styles.sectionCardSubtitle]}>
                    Latest activity from your invites.
                  </Text>
                </View>
                {referrals.length > 2 && (
                  <TouchableOpacity
                    style={styles.viewAllButton}
                    onPress={() => navigation.navigate("ReferralHistory")}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.viewAllText}>View All</Text>
                  </TouchableOpacity>
                )}
              </View>

              {referrals.length === 0 ? (
                <AnimatedEmptyState nested rewardPerReferral={rewardPer} />
              ) : (
                <View style={styles.referralsListInCard}>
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
          </View>

          {/* FAQ Section */}
          <View style={styles.faqSection}>
              <View style={styles.sectionCard}>
                <Text style={styles.blockTitle}>Questions</Text>
                <Text style={[styles.blockSubtitleSmall, styles.sectionCardSubtitle]}>
                  Tap a row to read the answer.
                </Text>
                <View style={styles.faqListInCard}>
                  <FAQItem
                    question="How does the referral program work?"
                    answer={`Share your unique code. When a friend signs up and completes their first scan, you each get $${rewardPer}.`}
                  />
                  <FAQItem
                    question="How many friends can I invite?"
                    answer="Invite as many friends as you like. Each successful referral pays the current reward to both of you when your friend finishes the steps."
                  />
                  <FAQItem
                    question="When will I receive my reward?"
                    answer="Rewards are credited instantly once your friend completes both steps: signing up with your code AND scanning their first receipt."
                  />
                  <FAQItem
                    question="Where will my rewards be credited?"
                    answer="All rewards go directly to your in-app wallet. You can view and withdraw them from the Wallet section."
                    isLast
                  />
                </View>
              </View>
            </View>

          {/* Wallet CTA */}
          <TouchableOpacity
            style={styles.walletCTA}
            onPress={() => navigation.navigate("wallet")}
            activeOpacity={0.85}
          >
            <View style={styles.walletCTALeft}>
              <View style={styles.walletCTAIcon}>
                <Wallet size={22} color="#FFFFFF" strokeWidth={2} />
              </View>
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
