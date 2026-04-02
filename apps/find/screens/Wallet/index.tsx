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
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  Wallet,
  TrendingUp,
  TrendingDown,
  Gift,
  CreditCard,
  Building2,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  DollarSign,
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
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
} from "../../services";
import { styles } from "./styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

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
}: {
  transaction: WalletTransaction;
  index: number;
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
    switch (type) {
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
        {
          transform: [{ translateX: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={styles.transactionLeft}>
        <View style={[styles.transactionIcon, { backgroundColor: config.color + "15" }]}>
          <Icon size={20} color={config.color} strokeWidth={2} />
        </View>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionLabel}>{config.label}</Text>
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

  // Entry animations
  const headerAnim = useRef(new Animated.Value(-100)).current;
  const contentAnim = useRef(new Animated.Value(50)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [walletRes, transactionsRes] = await Promise.all([
        walletService.getBalance(),
        walletService.getTransactions(1, 20),
      ]);
      setWalletInfo(walletRes);
      setTransactions(transactionsRes.transactions);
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
    if (!walletInfo?.bankAccount) {
      Alert.alert(
        "Bank Account Required",
        "Please link a bank account before withdrawing.",
        [{ text: "OK" }]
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
          `$${amount.toFixed(2)} will be sent to your bank account ending in ${walletInfo.bankAccount.mask}.\n\nEstimated arrival: ${result.estimatedArrival || "1-2 business days"}`,
          [{ text: "OK", onPress: fetchData }]
        );
      } else {
        Alert.alert("Withdrawal Failed", result.message || "Please try again later.");
      }
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to process withdrawal");
    } finally {
      setWithdrawLoading(false);
    }
  };

  const handleLinkBank = () => {
    // In production, this would open Plaid Link
    Alert.alert(
      "Link Bank Account",
      "This feature requires Plaid integration. Please contact support for assistance.",
      [{ text: "OK" }]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <LinearGradient colors={["#166534", "#14532D"]} style={styles.loadingGradient}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Loading wallet...</Text>
        </LinearGradient>
      </View>
    );
  }

  const balance = walletInfo?.balance?.balance || 0;
  const bankAccount = walletInfo?.bankAccount;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* Header */}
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
            <Text style={styles.headerTitle}>My Wallet</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Balance Card */}
          <View style={styles.balanceCard}>
            <View style={styles.balanceHeader}>
              <View style={styles.balanceIconContainer}>
                <Wallet size={24} color="#166534" strokeWidth={2} />
              </View>
              <Text style={styles.balanceLabel}>Available Balance</Text>
            </View>
            <AnimatedBalance value={balance} />

            {/* Quick Stats */}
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
        </LinearGradient>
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
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={fetchData}>
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.withdrawActionButton]}
                  onPress={() => setWithdrawModalVisible(true)}
                  activeOpacity={0.8}
                  disabled={balance < (walletInfo?.limits?.minWithdrawalAmount || 2)}
                >
                  <LinearGradient
                    colors={["#EA580C", "#F97316"]}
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

              {/* Bank Account Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Bank Account</Text>
                {bankAccount ? (
                  <View style={styles.bankCard}>
                    <View style={styles.bankCardLeft}>
                      <View style={styles.bankIcon}>
                        <Building2 size={24} color="#166534" strokeWidth={2} />
                      </View>
                      <View style={styles.bankInfo}>
                        <Text style={styles.bankName}>
                          {bankAccount.institutionName || bankAccount.name}
                        </Text>
                        <Text style={styles.bankMask}>****{bankAccount.mask}</Text>
                      </View>
                    </View>
                    <View style={styles.bankVerified}>
                      {bankAccount.isVerified ? (
                        <>
                          <ShieldCheck size={16} color="#16A34A" strokeWidth={2} />
                          <Text style={styles.bankVerifiedText}>Verified</Text>
                        </>
                      ) : (
                        <>
                          <AlertCircle size={16} color="#F59E0B" strokeWidth={2} />
                          <Text style={[styles.bankVerifiedText, { color: "#F59E0B" }]}>
                            Pending
                          </Text>
                        </>
                      )}
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.linkBankCard}
                    onPress={handleLinkBank}
                    activeOpacity={0.8}
                  >
                    <View style={styles.linkBankIcon}>
                      <Plus size={24} color="#166534" strokeWidth={2} />
                    </View>
                    <View style={styles.linkBankContent}>
                      <Text style={styles.linkBankTitle}>Link Bank Account</Text>
                      <Text style={styles.linkBankSubtitle}>
                        Connect your bank to withdraw earnings
                      </Text>
                    </View>
                    <ChevronRight size={24} color="#64748B" strokeWidth={2} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Transaction History */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Recent Transactions</Text>
                  {transactions.length > 0 && (
                    <TouchableOpacity activeOpacity={0.7}>
                      <Text style={styles.viewAllText}>View All</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {transactions.length === 0 ? (
                  <View style={styles.emptyState}>
                    <View style={styles.emptyIconContainer}>
                      <History size={40} color="#94A3B8" strokeWidth={1.5} />
                    </View>
                    <Text style={styles.emptyTitle}>No transactions yet</Text>
                    <Text style={styles.emptySubtitle}>
                      Invite friends to start earning rewards!
                    </Text>
                  </View>
                ) : (
                  <View style={styles.transactionsList}>
                    {transactions.map((tx, index) => (
                      <TransactionItem key={tx._id} transaction={tx} index={index} />
                    ))}
                  </View>
                )}
              </View>

              {/* Withdrawal Limits Info */}
              {walletInfo?.limits && (
                <View style={styles.limitsCard}>
                  <View style={styles.limitsHeader}>
                    <Info size={18} color="#3B82F6" strokeWidth={2} />
                    <Text style={styles.limitsTitle}>Withdrawal Limits</Text>
                  </View>
                  <View style={styles.limitsGrid}>
                    <View style={styles.limitItem}>
                      <Text style={styles.limitItemLabel}>Minimum</Text>
                      <Text style={styles.limitItemValue}>
                        ${walletInfo.limits.minWithdrawalAmount}
                      </Text>
                    </View>
                    <View style={styles.limitItem}>
                      <Text style={styles.limitItemLabel}>Maximum</Text>
                      <Text style={styles.limitItemValue}>
                        ${walletInfo.limits.maxWithdrawalAmount}
                      </Text>
                    </View>
                    <View style={styles.limitItem}>
                      <Text style={styles.limitItemLabel}>Daily Limit</Text>
                      <Text style={styles.limitItemValue}>
                        ${walletInfo.limits.dailyWithdrawalLimit}
                      </Text>
                    </View>
                    <View style={styles.limitItem}>
                      <Text style={styles.limitItemLabel}>Remaining Today</Text>
                      <Text style={[styles.limitItemValue, { color: "#16A34A" }]}>
                        ${walletInfo.limits.remainingDailyLimit.toFixed(2)}
                      </Text>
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
        balance={balance}
        loading={withdrawLoading}
      />
    </View>
  );
}
