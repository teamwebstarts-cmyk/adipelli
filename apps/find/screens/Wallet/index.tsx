import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  Dimensions,
  Animated,
  Easing,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Linking,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  Wallet,
  TrendingUp,
  TrendingDown,
  Gift,
  CreditCard,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  DollarSign,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  X,
  Info,
  Banknote,
  ShieldCheck,
} from "lucide-react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";

import {
  walletService,
  type WalletInfoResponse,
  type WalletTransaction,
  type WithdrawalRecord,
  type StripeAccountStatus,
} from "../../services";
import { styles } from "./styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const HEADER_RADIUS = 28;
/** sectionCard: margin 16×2 + padding 18×2 */
const CARD_INNER_WIDTH = SCREEN_WIDTH - 68;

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

// Animated balance counter
function AnimatedBalance({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / 1200, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setDisplayValue(easeOutQuart * value);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value]);

  return (
    <Text style={styles.balanceAmount}>
      ${displayValue.toFixed(2)}
    </Text>
  );
}

// Transaction Item Component
function TransactionItem({
  transaction,
  index,
  isLast,
}: {
  transaction: WalletTransaction;
  index: number;
  isLast?: boolean;
}) {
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
    }, index * 50);
    return () => clearTimeout(timeout);
  }, [index]);

  const getTransactionConfig = (type: string) => {
    const normalizedType = type?.toUpperCase() || '';
    switch (normalizedType) {
      case "REFERRAL_BONUS":
        return { icon: Gift, color: "#16A34A", label: "Referral Bonus" };
      case "WELCOME_BONUS":
        return { icon: Gift, color: "#8B5CF6", label: "Welcome Bonus" };
      case "WITHDRAWAL":
        return { icon: ArrowUpFromLine, color: "#EF4444", label: "Withdrawal" };
      case "PURCHASE":
        return { icon: CreditCard, color: "#F59E0B", label: "Purchase" };
      case "REFUND":
        return { icon: ArrowDownToLine, color: "#3B82F6", label: "Refund" };
      default:
        return { icon: DollarSign, color: "#64748B", label: "Transaction" };
    }
  };

  const config = getTransactionConfig(transaction.type);
  const Icon = config.icon;
  const isPositive = transaction.amount > 0;

  return (
    <Animated.View
      style={[
        styles.transactionItem,
        isLast && styles.transactionItemLast,
        {
          transform: [{ translateX: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={styles.transactionLeft}>
        <View style={[styles.transactionIcon, { backgroundColor: config.color + "15" }]}>
          <Icon size={18} color={config.color} strokeWidth={2} />
        </View>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionLabel}>{config.label}</Text>
          {transaction.description && (
            <Text style={styles.transactionDescription} numberOfLines={1}>
              {transaction.description}
            </Text>
          )}
          <Text style={styles.transactionDate}>
            {new Date(transaction.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </Text>
        </View>
      </View>
      <Text
        style={[
          styles.transactionAmount,
          { color: isPositive ? "#16A34A" : "#EF4444" },
        ]}
      >
        {isPositive ? "+" : ""}${Math.abs(transaction.amount).toFixed(2)}
      </Text>
    </Animated.View>
  );
}

// Withdrawal Modal
function WithdrawalModal({
  visible,
  onClose,
  onSubmit,
  limits,
  balance,
  loading,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (amount: number) => void;
  limits: { min: number; max: number; remaining: number };
  balance: number;
  loading: boolean;
}) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  const maxWithdrawable = Math.min(balance, limits.remaining, limits.max);

  const handleAmountChange = (text: string) => {
    const cleaned = text.replace(/[^0-9.]/g, "");
    setAmount(cleaned);
    setError(null);
  };

  const handleSubmit = () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("Please enter a valid amount");
      return;
    }
    if (numAmount < limits.min) {
      setError(`Minimum withdrawal is $${limits.min}`);
      return;
    }
    if (numAmount > maxWithdrawable) {
      setError(`Maximum available is $${maxWithdrawable.toFixed(2)}`);
      return;
    }
    onSubmit(numAmount);
  };

  const handleQuickAmount = (value: number) => {
    if (value <= maxWithdrawable) {
      setAmount(value.toString());
      setError(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.modalOverlay}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Withdraw Funds</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalClose}>
              <X size={24} color="#64748B" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            {/* Balance Info */}
            <View style={styles.withdrawBalanceCard}>
              <Text style={styles.withdrawBalanceLabel}>Available Balance</Text>
              <Text style={styles.withdrawBalanceValue}>${balance.toFixed(2)}</Text>
            </View>

            {/* Amount Input */}
            <View style={styles.amountInputContainer}>
              <Text style={styles.amountLabel}>Enter Amount</Text>
              <View style={styles.amountInputWrapper}>
                <Text style={styles.amountPrefix}>$</Text>
                <TextInput
                  style={styles.amountInput}
                  value={amount}
                  onChangeText={handleAmountChange}
                  placeholder="0.00"
                  placeholderTextColor="#94A3B8"
                  keyboardType="decimal-pad"
                  autoFocus
                />
              </View>
              {error && <Text style={styles.amountError}>{error}</Text>}
            </View>

            {/* Quick Amounts */}
            <View style={styles.quickAmounts}>
              {[10, 20, 50, maxWithdrawable].map((value, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.quickAmountButton,
                    value > maxWithdrawable && styles.quickAmountDisabled,
                  ]}
                  onPress={() => handleQuickAmount(value)}
                  disabled={value > maxWithdrawable}
                >
                  <Text
                    style={[
                      styles.quickAmountText,
                      value > maxWithdrawable && styles.quickAmountTextDisabled,
                    ]}
                  >
                    {i === 3 ? "Max" : `$${value}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Limits Info */}
            <View style={styles.limitsInfo}>
              <View style={styles.limitRow}>
                <Text style={styles.limitLabel}>Min withdrawal</Text>
                <Text style={styles.limitValue}>${limits.min}</Text>
              </View>
              <View style={styles.limitRow}>
                <Text style={styles.limitLabel}>Daily limit remaining</Text>
                <Text style={styles.limitValue}>${limits.remaining.toFixed(2)}</Text>
              </View>
            </View>

            {/* Info Banner */}
            <View style={styles.withdrawInfoBanner}>
              <Info size={18} color="#3B82F6" strokeWidth={2} />
              <Text style={styles.withdrawInfoText}>
                Funds typically arrive in 1-2 business days via ACH transfer
              </Text>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.withdrawButton, loading && styles.withdrawButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={loading ? ["#94A3B8", "#94A3B8"] : ["#166534", "#14532D"]}
                style={styles.withdrawButtonGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <ArrowUpFromLine size={20} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={styles.withdrawButtonText}>Withdraw</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function WalletScreen() {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [walletInfo, setWalletInfo] = useState<WalletInfoResponse | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [withdrawModalVisible, setWithdrawModalVisible] = useState(false);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [stripeStatus, setStripeStatus] = useState<StripeAccountStatus | null>(null);
  const [stripeLoading, setStripeLoading] = useState(false);

  // Entry animations
  const headerAnim = useRef(new Animated.Value(-100)).current;
  const contentAnim = useRef(new Animated.Value(50)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [walletRes, transactionsRes, stripeRes] = await Promise.all([
        walletService.getBalance(),
        walletService.getTransactions(1, 20),
        walletService.getStripeAccountStatus().catch(() => null),
      ]);
      setWalletInfo(walletRes);
      setTransactions(transactionsRes.transactions);
      if (stripeRes) setStripeStatus(stripeRes);
    } catch (err: any) {
      console.error("[Wallet] Failed to fetch data:", err);
      setError(err?.message || "Failed to load wallet data");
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

  const handleWithdraw = async (amount: number) => {
    // Check if Stripe payout is enabled
    if (!stripeStatus?.payoutsEnabled) {
      Alert.alert(
        "Payout Setup Required",
        "Please complete your payout account setup before withdrawing.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Set Up Now", onPress: handleSetupStripe },
        ]
      );
      return;
    }

    setWithdrawLoading(true);
    try {
      const result = await walletService.requestWithdrawal(amount);
      if (result.success) {
        setWithdrawModalVisible(false);
        Alert.alert(
          "Withdrawal Initiated",
          `$${amount.toFixed(2)} will be sent to your connected account.\n\nEstimated arrival: ${result.estimatedArrival || "1-2 business days"}`,
          [{ text: "OK", onPress: fetchData }]
        );
      } else {
        // Refresh data to get accurate balance even on failure
        fetchData();
        Alert.alert("Withdrawal Failed", result.message || "Please try again later.");
      }
    } catch (err: any) {
      // Refresh data to get accurate balance even on error
      fetchData();
      Alert.alert("Error", err?.message || "Failed to process withdrawal");
    } finally {
      setWithdrawLoading(false);
    }
  };

  // Handle Stripe Connect setup - includes bank account linking in Stripe's onboarding
  const handleSetupStripe = async () => {
    setStripeLoading(true);
    try {
      // Check if user already has an account
      if (stripeStatus?.hasAccount && stripeStatus?.onboardingUrl) {
        // Open existing onboarding URL
        await Linking.openURL(stripeStatus.onboardingUrl);
        return;
      }
      
      // Create new Stripe Connect account
      const result = await walletService.createStripeAccount();
      if (result.success && result.onboardingUrl) {
        await Linking.openURL(result.onboardingUrl);
        // Refresh status after returning
        setTimeout(fetchData, 2000);
      } else {
        Alert.alert(
          "Setup Failed",
          result.message || "Could not create payment account. Please try again.",
          [{ text: "OK" }]
        );
      }
    } catch (err: any) {
      console.error("[Wallet] Stripe setup error:", err);
      Alert.alert(
        "Error",
        err?.message || "Failed to set up payment account",
        [{ text: "OK" }]
      );
    } finally {
      setStripeLoading(false);
    }
  };

  // Skeleton loader for initial load
  const renderSkeleton = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      <View
        style={[
          styles.headerShell,
          { borderBottomLeftRadius: HEADER_RADIUS, borderBottomRightRadius: HEADER_RADIUS },
        ]}
      >
        <LinearGradient
          colors={["#082818", "#14532D", "#166534"]}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFillObject}
        />
        <LinearGradient
          colors={["transparent", "rgba(251, 191, 36, 0.18)"]}
          locations={[0.5, 1]}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
        <View style={styles.headerContent}>
          <View style={styles.walletHeader}>
            <View style={styles.headerTop}>
              <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>My Wallet</Text>
              <View style={styles.headerSpacer} />
            </View>
            <View style={styles.balanceCard}>
              <ShimmerSkeleton width={140} height={20} style={{ borderRadius: 10, marginBottom: 12 }} />
              <ShimmerSkeleton width={160} height={44} style={{ borderRadius: 12, marginBottom: 16 }} />
              <View style={styles.quickStats}>
                <View style={styles.quickStat}>
                  <ShimmerSkeleton width={60} height={16} style={{ borderRadius: 8, marginBottom: 4 }} />
                  <ShimmerSkeleton width={70} height={20} style={{ borderRadius: 10 }} />
                </View>
                <View style={styles.quickStatDivider} />
                <View style={styles.quickStat}>
                  <ShimmerSkeleton width={70} height={16} style={{ borderRadius: 8, marginBottom: 4 }} />
                  <ShimmerSkeleton width={70} height={20} style={{ borderRadius: 10 }} />
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.sectionCard}>
            <ShimmerSkeleton width={140} height={18} style={{ borderRadius: 9, marginBottom: 12 }} />
            <View style={styles.actionButtons}>
              <ShimmerSkeleton width={CARD_INNER_WIDTH} height={50} style={{ borderRadius: 14 }} />
              <ShimmerSkeleton width={CARD_INNER_WIDTH} height={50} style={{ borderRadius: 14 }} />
            </View>
          </View>

          <View style={styles.sectionCard}>
            <ShimmerSkeleton width={120} height={18} style={{ borderRadius: 9, marginBottom: 12 }} />
            <ShimmerSkeleton width="100%" height={80} style={{ borderRadius: 14 }} />
          </View>

          <View style={[styles.sectionCard, styles.sectionCardLast]}>
            <ShimmerSkeleton width={160} height={18} style={{ borderRadius: 9, marginBottom: 12 }} />
            <View style={styles.transactionsListInCard}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={{ marginBottom: i < 2 ? 0 : 0 }}>
                  <ShimmerSkeleton width="100%" height={72} style={{ borderRadius: 0 }} />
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

  const balance = walletInfo?.balance?.balance || 0;
  const availableBalance = walletInfo?.balance?.availableBalance ?? balance;
  const pendingWithdrawals = walletInfo?.balance?.pendingWithdrawals || 0;
  const bankAccount = walletInfo?.bankAccount;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* Header — same gradient language as Refer & Earn */}
      <Animated.View style={{ transform: [{ translateY: headerAnim }] }}>
        <View
          style={[
            styles.headerShell,
            { borderBottomLeftRadius: HEADER_RADIUS, borderBottomRightRadius: HEADER_RADIUS },
          ]}
        >
          <LinearGradient
            colors={["#082818", "#14532D", "#166534"]}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFillObject}
          />
          <LinearGradient
            colors={["transparent", "rgba(251, 191, 36, 0.18)"]}
            locations={[0.5, 1]}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />
          <View style={styles.headerContent}>
            <View style={styles.walletHeader}>
              <View style={styles.headerTop}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => navigation.goBack()}
                  activeOpacity={0.7}
                >
                  <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Wallet</Text>
                <View style={styles.headerSpacer} />
              </View>
              {/* Balance Card */}
              <View style={styles.balanceCard}>
                <View style={styles.balanceHeader}>
                  <View style={styles.balanceIconContainer}>
                    <Wallet size={24} color="#166534" strokeWidth={2} />
                  </View>
                  <Text style={styles.balanceLabel}>Available balance</Text>
                </View>
                <AnimatedBalance value={availableBalance} />

                {pendingWithdrawals > 0 && (
                  <View style={styles.pendingNotice}>
                    <Clock size={14} color="#F59E0B" strokeWidth={2} />
                    <Text style={styles.pendingNoticeText}>
                      ${pendingWithdrawals.toFixed(2)} pending withdrawal
                    </Text>
                  </View>
                )}

                <View style={styles.balanceDivider} />

                <View style={styles.quickStats}>
                  <View style={styles.quickStat}>
                    <TrendingUp size={16} color="#16A34A" strokeWidth={2.5} />
                    <Text style={styles.quickStatLabel}>Earned</Text>
                    <Text style={styles.quickStatValue}>
                      ${walletInfo?.balance?.totalEarned?.toFixed(2) || "0.00"}
                    </Text>
                  </View>
                  <View style={styles.quickStatDivider} />
                  <View style={styles.quickStat}>
                    <TrendingDown size={16} color="#EF4444" strokeWidth={2.5} />
                    <Text style={styles.quickStatLabel}>Withdrawn</Text>
                    <Text style={styles.quickStatValue}>
                      ${walletInfo?.balance?.totalWithdrawn?.toFixed(2) || "0.00"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Animated.View>

      {/* Content */}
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
            <View style={[styles.sectionCard, styles.sectionCardLast]}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={fetchData}>
                <Text style={styles.retryText}>Try again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.sectionCard}>
                <Text style={styles.blockTitle}>Quick actions</Text>
                <Text style={[styles.blockSubtitleSmall, styles.sectionCardSubtitle]}>
                  Withdraw funds or invite friends.
                </Text>
                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => setWithdrawModalVisible(true)}
                    activeOpacity={0.8}
                    disabled={availableBalance < (walletInfo?.limits?.minWithdrawalAmount || 2)}
                  >
                    <LinearGradient
                      colors={["#4ADE80", "#22C55E", "#166534"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.actionButtonGradient}
                    >
                      <ArrowUpFromLine size={22} color="#FFFFFF" strokeWidth={2.5} />
                      <Text style={styles.actionButtonText}>Withdraw</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => navigation.navigate("referral")}
                    activeOpacity={0.8}
                  >
                    <View style={styles.actionButtonOutline}>
                      <Gift size={22} color="#166534" strokeWidth={2} />
                      <Text style={styles.actionButtonOutlineText}>Invite & Earn</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.sectionCard}>
                <View style={styles.sectionHeaderInCard}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.blockTitle}>Payout account</Text>
                    <Text style={[styles.blockSubtitleSmall, { marginBottom: 0, marginTop: 4 }]}>
                      Connect Stripe to receive payouts.
                    </Text>
                  </View>
                  {stripeStatus?.payoutsEnabled ? (
                    <View style={styles.activeStatusBadge}>
                      <ShieldCheck size={14} color="#16A34A" strokeWidth={2} />
                      <Text style={styles.activeStatusText}>Active</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.payoutListInCard}>
                  {stripeStatus?.payoutsEnabled ? (
                    <View style={styles.bankCard}>
                      <View style={styles.bankCardLeft}>
                        <View style={[styles.bankIcon, { backgroundColor: "#DCFCE7" }]}>
                          <CheckCircle size={24} color="#16A34A" strokeWidth={2} />
                        </View>
                        <View style={styles.bankInfo}>
                          <Text style={styles.bankName}>Payout ready</Text>
                          <Text style={styles.bankMask}>
                            Withdrawals will be sent to your linked bank
                          </Text>
                        </View>
                      </View>
                    </View>
                  ) : stripeStatus?.hasAccount && stripeStatus?.requiresAction ? (
                    <TouchableOpacity
                      style={[
                        styles.linkBankCard,
                        { borderColor: "#FCD34D", backgroundColor: "#FFFBEB", borderStyle: "dashed" },
                      ]}
                      onPress={handleSetupStripe}
                      activeOpacity={0.8}
                      disabled={stripeLoading}
                    >
                      <View style={[styles.linkBankIcon, { backgroundColor: "#FEF3C7" }]}>
                        {stripeLoading ? (
                          <ActivityIndicator size="small" color="#F59E0B" />
                        ) : (
                          <AlertCircle size={24} color="#F59E0B" strokeWidth={2} />
                        )}
                      </View>
                      <View style={styles.linkBankContent}>
                        <Text style={[styles.linkBankTitle, { color: "#92400E" }]}>Complete setup</Text>
                        <Text style={[styles.linkBankSubtitle, { color: "#B45309" }]}>
                          Add your bank account to receive payouts
                        </Text>
                      </View>
                      <ChevronRight size={24} color="#F59E0B" strokeWidth={2} />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.linkBankCard}
                      onPress={handleSetupStripe}
                      activeOpacity={0.8}
                      disabled={stripeLoading}
                    >
                      <View style={styles.linkBankIcon}>
                        {stripeLoading ? (
                          <ActivityIndicator size="small" color="#166534" />
                        ) : (
                          <CreditCard size={24} color="#166534" strokeWidth={2} />
                        )}
                      </View>
                      <View style={styles.linkBankContent}>
                        <Text style={styles.linkBankTitle}>Set up payouts</Text>
                        <Text style={styles.linkBankSubtitle}>
                          Connect with Stripe to withdraw your earnings
                        </Text>
                      </View>
                      <ChevronRight size={24} color="#64748B" strokeWidth={2} />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.infoNote}>
                  <Info size={14} color="#64748B" strokeWidth={2} />
                  <Text style={styles.infoNoteText}>
                    Powered by Stripe. Your financial information is secure.
                  </Text>
                </View>
              </View>

              <View style={styles.sectionCard}>
                <View style={styles.sectionHeaderInCard}>
                  <Text style={[styles.blockTitle, { marginBottom: 0 }]}>Recent transactions</Text>
                  {transactions.length > 0 ? (
                    <TouchableOpacity activeOpacity={0.7}>
                      <Text style={styles.viewAllText}>View all</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {transactions.length === 0 ? (
                  <View style={styles.emptyStateNested}>
                    <View style={styles.emptyIconContainer}>
                      <History size={40} color="#94A3B8" strokeWidth={1.5} />
                    </View>
                    <Text style={styles.emptyTitle}>No transactions yet</Text>
                    <Text style={styles.emptySubtitle}>
                      Invite friends to start earning rewards.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.transactionsListInCard}>
                    {transactions.map((tx, index) => (
                      <TransactionItem
                        key={tx.id ?? tx._id ?? index}
                        transaction={tx}
                        index={index}
                        isLast={index === transactions.length - 1}
                      />
                    ))}
                  </View>
                )}
              </View>

              {walletInfo?.limits && (
                <View style={[styles.sectionCard, styles.sectionCardLast]}>
                  <Text style={styles.blockTitle}>Withdrawal limits</Text>
                  <Text style={[styles.blockSubtitleSmall, styles.sectionCardSubtitle]}>
                    Daily and per-request caps.
                  </Text>

                  <View style={styles.limitsInner}>
                  <View style={styles.limitsContent}>
                    {/* Min & Max */}
                    <View style={styles.limitRow}>
                      <View style={styles.limitRowLeft}>
                        <DollarSign size={18} color="#64748B" strokeWidth={2} />
                        <Text style={styles.limitRowLabel}>Minimum Amount</Text>
                      </View>
                      <Text style={styles.limitRowValue}>
                        ${walletInfo.limits.minWithdrawalAmount}
                      </Text>
                    </View>

                    <View style={styles.limitRow}>
                      <View style={styles.limitRowLeft}>
                        <DollarSign size={18} color="#64748B" strokeWidth={2} />
                        <Text style={styles.limitRowLabel}>Maximum Amount</Text>
                      </View>
                      <Text style={styles.limitRowValue}>
                        ${walletInfo.limits.maxWithdrawalAmount}
                      </Text>
                    </View>

                    {/* Daily Limit Progress */}
                    <View style={styles.dailyLimitSection}>
                      <View style={styles.dailyLimitHeader}>
                        <View style={styles.limitRowLeft}>
                          <Clock size={18} color="#16A34A" strokeWidth={2} />
                          <Text style={styles.limitRowLabel}>Daily Limit</Text>
                        </View>
                        <Text style={styles.dailyLimitTotal}>
                          ${walletInfo.limits.dailyWithdrawalLimit}
                        </Text>
                      </View>

                      <View style={styles.progressBarContainer}>
                        <View style={styles.progressBarBg}>
                          <View
                            style={[
                              styles.progressBarFill,
                              {
                                width: `${
                                  ((walletInfo.limits.dailyWithdrawalLimit -
                                    walletInfo.limits.remainingDailyLimit) /
                                    walletInfo.limits.dailyWithdrawalLimit) *
                                  100
                                }%`,
                              },
                            ]}
                          />
                        </View>
                      </View>

                      <View style={styles.progressLabels}>
                        <Text style={styles.progressLabelLeft}>
                          Used: $
                          {(
                            walletInfo.limits.dailyWithdrawalLimit -
                            walletInfo.limits.remainingDailyLimit
                          ).toFixed(2)}
                        </Text>
                        <Text style={styles.progressLabelRight}>
                          Remaining: ${walletInfo.limits.remainingDailyLimit.toFixed(2)}
                        </Text>
                      </View>
                    </View>

                    {/* Reset Notice */}
                    <View style={styles.resetNotice}>
                      <Clock size={14} color="#94A3B8" strokeWidth={2} />
                      <Text style={styles.resetNoticeText}>
                        Daily limit resets at midnight
                      </Text>
                    </View>
                  </View>
                  </View>
                </View>
              )}

              {/* Bottom spacing */}
              <View style={{ height: 40 }} />
            </>
          )}
        </ScrollView>
      </Animated.View>

      {/* Withdrawal Modal */}
      <WithdrawalModal
        visible={withdrawModalVisible}
        onClose={() => setWithdrawModalVisible(false)}
        onSubmit={handleWithdraw}
        limits={{
          min: walletInfo?.limits?.minWithdrawalAmount || 2,
          max: walletInfo?.limits?.maxWithdrawalAmount || 100,
          remaining: walletInfo?.limits?.remainingDailyLimit || 50,
        }}
        balance={availableBalance}
        loading={withdrawLoading}
      />
    </View>
  );
}
