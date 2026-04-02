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
  ActivityIndicator,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  Gift,
  Users,
  TrendingUp,
  Share2,
  Copy,
  Check,
  Wallet,
  ChevronRight,
  Sparkles,
  UserPlus,
  DollarSign,
  Target,
  Award,
  Zap,
  Heart,
} from "lucide-react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";

import { referralService, type ReferralStats, type ReferralRecord } from "../../services";
import { styles } from "./styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Shimmer skeleton component for loading states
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
          backgroundColor: "#E2E8F0",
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
          colors={["transparent", "rgba(255,255,255,0.4)", "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1, width: SCREEN_WIDTH * 0.5 }}
        />
      </Animated.View>
    </View>
  );
}

// Animated pulse component for the share button
function PulseAnimation({ children }: { children: React.ReactNode }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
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

// Animated counter for stats
function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  duration = 1000,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setDisplayValue(Math.floor(easeOutQuart * value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return (
    <Text style={styles.statValue}>
      {prefix}
      {displayValue}
      {suffix}
    </Text>
  );
}

// Stat Card Component
function StatCard({
  icon: Icon,
  label,
  value,
  prefix = "",
  suffix = "",
  color,
  delay = 0,
}: {
  icon: any;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  color: string;
  delay?: number;
}) {
  const slideAnim = useRef(new Animated.Value(50)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, delay);
    return () => clearTimeout(timeout);
  }, [delay]);

  return (
    <Animated.View
      style={[
        styles.statCard,
        {
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={[styles.statIconContainer, { backgroundColor: color + "20" }]}>
        <Icon size={20} color={color} strokeWidth={2.5} />
      </View>
      <AnimatedCounter value={value} prefix={prefix} suffix={suffix} />
      <Text style={styles.statLabel}>{label}</Text>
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

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "REWARD_CREDITED":
        return { color: "#16A34A", label: "Completed", icon: Check };
      case "SCAN_COMPLETED":
        return { color: "#F59E0B", label: "Pending Reward", icon: Zap };
      case "SIGNED_UP":
        return { color: "#3B82F6", label: "Signed Up", icon: UserPlus };
      default:
        return { color: "#94A3B8", label: "Pending", icon: Target };
    }
  };

  const statusConfig = getStatusConfig(referral.status);
  const StatusIcon = statusConfig.icon;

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
      <View style={styles.referralItemLeft}>
        <View style={[styles.referralAvatar, { backgroundColor: statusConfig.color + "20" }]}>
          <StatusIcon size={18} color={statusConfig.color} strokeWidth={2} />
        </View>
        <View style={styles.referralInfo}>
          <Text style={styles.referralName}>
            {referral.referredUserName || "Friend"}
          </Text>
          <Text style={styles.referralDate}>
            {new Date(referral.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </Text>
        </View>
      </View>
      <View style={styles.referralItemRight}>
        {referral.status === "REWARD_CREDITED" && (
          <Text style={styles.referralReward}>+${referral.rewardAmount}</Text>
        )}
        <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + "15" }]}>
          <Text style={[styles.statusText, { color: statusConfig.color }]}>
            {statusConfig.label}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

// Animated Empty State with floating effect
function AnimatedEmptyState() {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entry animation
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Continuous floating animation
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    float.start();

    return () => float.stop();
  }, []);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  return (
    <Animated.View
      style={[
        styles.emptyState,
        {
          transform: [{ scale: scaleAnim }, { translateY }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={styles.emptyIconContainer}>
        <Users size={40} color="#94A3B8" strokeWidth={1.5} />
      </View>
      <Text style={styles.emptyTitle}>No referrals yet</Text>
      <Text style={styles.emptySubtitle}>
        Share your code and start earning{"\n"}$20 for each friend who joins!
      </Text>
    </Animated.View>
  );
}

export default function ReferralScreen() {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Entry animation
  const headerAnim = useRef(new Animated.Value(-100)).current;
  const contentAnim = useRef(new Animated.Value(50)).current;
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
    // Entry animations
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
    // Use Share to allow copying since Clipboard package isn't available
    try {
      await Share.share({
        message: stats.referralCode,
        title: "Your Referral Code",
      });
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // User cancelled, that's fine
    }
  };

  const handleShare = async () => {
    if (!stats) return;
    try {
      await Share.share({
        message: `🎉 Join FIND App and get $20! Use my referral code: ${stats.referralCode}\n\n${stats.referralLink}`,
        title: "Join FIND App - Get $20!",
      });
    } catch (err) {
      console.error("[Referral] Share failed:", err);
    }
  };

  const navigateToWallet = () => {
    navigation.navigate("wallet");
  };

  // Skeleton loader for initial load
  const renderSkeleton = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      <LinearGradient colors={["#166534", "#14532D"]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Invite & Earn</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.heroSection}>
          <ShimmerSkeleton width={60} height={60} style={{ borderRadius: 30, marginBottom: 12 }} />
          <ShimmerSkeleton width={180} height={28} style={{ borderRadius: 14, marginBottom: 8 }} />
          <ShimmerSkeleton width={240} height={20} style={{ borderRadius: 10 }} />
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.codeCard}>
            <ShimmerSkeleton width={140} height={16} style={{ borderRadius: 8, marginBottom: 12 }} />
            <ShimmerSkeleton width="100%" height={60} style={{ borderRadius: 12, marginBottom: 16 }} />
            <ShimmerSkeleton width="100%" height={52} style={{ borderRadius: 14 }} />
          </View>

          <View style={styles.statsSection}>
            <ShimmerSkeleton width={100} height={24} style={{ borderRadius: 12, marginBottom: 16 }} />
            <View style={styles.statsGrid}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={styles.statCard}>
                  <ShimmerSkeleton width={40} height={40} style={{ borderRadius: 20, marginBottom: 8 }} />
                  <ShimmerSkeleton width={50} height={32} style={{ borderRadius: 8, marginBottom: 6 }} />
                  <ShimmerSkeleton width={80} height={16} style={{ borderRadius: 8 }} />
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );

  if (loading) {
    return renderSkeleton();
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* Animated Header */}
      <Animated.View style={{ transform: [{ translateY: headerAnim }] }}>
        <LinearGradient colors={["#166534", "#14532D"]} style={styles.header}>
          <View style={styles.headerTop}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Invite & Earn</Text>
            <TouchableOpacity
              style={styles.walletButton}
              onPress={navigateToWallet}
              activeOpacity={0.7}
            >
              <Wallet size={22} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          {/* Hero Section */}
          <View style={styles.heroSection}>
            <View style={styles.heroIconContainer}>
              <Gift size={40} color="#FFFFFF" strokeWidth={1.5} />
            </View>
            <Text style={styles.heroTitle}>Earn $20 Per Friend!</Text>
            <Text style={styles.heroSubtitle}>
              Share your code • Friend signs up • Both earn $20
            </Text>
          </View>

          {/* Total Earned Banner */}
          {stats && stats.totalEarned > 0 && (
            <View style={styles.earnedBanner}>
              <Sparkles size={18} color="#F59E0B" strokeWidth={2} />
              <Text style={styles.earnedText}>
                You've earned <Text style={styles.earnedAmount}>${stats.totalEarned}</Text> from
                referrals!
              </Text>
            </View>
          )}
        </LinearGradient>
      </Animated.View>

      {/* Main Content */}
      <Animated.View
        style={[
          styles.content,
          {
            transform: [{ translateY: contentAnim }],
            opacity: contentOpacity,
          },
        ]}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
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
          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={fetchData}>
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Referral Code Card */}
              <View style={styles.codeCard}>
                <View style={styles.codeHeader}>
                  <Text style={styles.codeLabel}>YOUR REFERRAL CODE</Text>
                  <TouchableOpacity
                    style={styles.copyButton}
                    onPress={handleCopyCode}
                    activeOpacity={0.7}
                  >
                    {copied ? (
                      <>
                        <Check size={16} color="#16A34A" strokeWidth={2.5} />
                        <Text style={[styles.copyText, { color: "#16A34A" }]}>Copied!</Text>
                      </>
                    ) : (
                      <>
                        <Copy size={16} color="#166534" strokeWidth={2} />
                        <Text style={styles.copyText}>Copy</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.codeDisplay}>
                  <Text style={styles.codeText}>{stats?.referralCode || "---"}</Text>
                </View>

                {/* Share Button */}
                <PulseAnimation>
                  <TouchableOpacity
                    style={styles.shareButton}
                    onPress={handleShare}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={["#EA580C", "#F97316"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.shareButtonGradient}
                    >
                      <Share2 size={22} color="#FFFFFF" strokeWidth={2.5} />
                      <Text style={styles.shareButtonText}>Share & Invite Friends</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </PulseAnimation>
              </View>

              {/* Stats Grid */}
              <View style={styles.statsSection}>
                <Text style={styles.sectionTitle}>Your Stats</Text>
                <View style={styles.statsGrid}>
                  <StatCard
                    icon={UserPlus}
                    label="Sign Ups"
                    value={stats?.totalSignups || 0}
                    color="#8B5CF6"
                    delay={0}
                  />
                  <StatCard
                    icon={Award}
                    label="Successful"
                    value={stats?.successfulReferrals || 0}
                    color="#16A34A"
                    delay={80}
                  />
                  <StatCard
                    icon={DollarSign}
                    label="Total Earned"
                    value={stats?.totalEarned || 0}
                    prefix="$"
                    color="#EA580C"
                    delay={160}
                  />
                </View>

                {/* Conversion Stats */}
                {stats && stats.totalClaims > 0 && (
                  <View style={styles.conversionCard}>
                    <View style={styles.conversionItem}>
                      <Text style={styles.conversionLabel}>Conversion Rate</Text>
                      <Text style={styles.conversionValue}>
                        {Math.round(stats.conversionRate)}%
                      </Text>
                    </View>
                    <View style={styles.conversionDivider} />
                    <View style={styles.conversionItem}>
                      <Text style={styles.conversionLabel}>Success Rate</Text>
                      <Text style={styles.conversionValue}>
                        {Math.round(stats.successRate)}%
                      </Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Recent Referrals */}
              <View style={styles.referralsSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Recent Referrals</Text>
                  {referrals.length > 0 && (
                    <TouchableOpacity activeOpacity={0.7}>
                      <Text style={styles.viewAllText}>View All</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {referrals.length === 0 ? (
                  <AnimatedEmptyState />
                ) : (
                  <View style={styles.referralsList}>
                    {referrals.map((referral, index) => (
                      <ReferralItem key={referral._id} referral={referral} index={index} />
                    ))}
                  </View>
                )}
              </View>

              {/* How It Works */}
              <View style={styles.howItWorksSection}>
                <Text style={styles.sectionTitle}>How It Works</Text>
                <View style={styles.stepsContainer}>
                  <View style={styles.step}>
                    <View style={[styles.stepNumber, { backgroundColor: "#166534" }]}>
                      <Text style={styles.stepNumberText}>1</Text>
                    </View>
                    <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>Share Your Code</Text>
                      <Text style={styles.stepDescription}>
                        Send your unique referral code to friends via WhatsApp, SMS, or any app
                      </Text>
                    </View>
                  </View>

                  <View style={styles.stepConnector} />

                  <View style={styles.step}>
                    <View style={[styles.stepNumber, { backgroundColor: "#EA580C" }]}>
                      <Text style={styles.stepNumberText}>2</Text>
                    </View>
                    <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>Friend Signs Up</Text>
                      <Text style={styles.stepDescription}>
                        Your friend downloads FIND App and creates an account using your code
                      </Text>
                    </View>
                  </View>

                  <View style={styles.stepConnector} />

                  <View style={styles.step}>
                    <View style={[styles.stepNumber, { backgroundColor: "#16A34A" }]}>
                      <Text style={styles.stepNumberText}>3</Text>
                    </View>
                    <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>Both Earn $20!</Text>
                      <Text style={styles.stepDescription}>
                        When your friend scans their first receipt, you both get $20 in your wallet
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Wallet CTA */}
              <TouchableOpacity
                style={styles.walletCTA}
                onPress={navigateToWallet}
                activeOpacity={0.8}
              >
                <View style={styles.walletCTALeft}>
                  <View style={styles.walletCTAIcon}>
                    <Wallet size={24} color="#166534" strokeWidth={2} />
                  </View>
                  <View>
                    <Text style={styles.walletCTATitle}>Your Wallet</Text>
                    <Text style={styles.walletCTASubtitle}>
                      View balance & withdraw earnings
                    </Text>
                  </View>
                </View>
                <ChevronRight size={24} color="#166534" strokeWidth={2} />
              </TouchableOpacity>

              {/* Bottom spacing */}
              <View style={{ height: 40 }} />
            </>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}
