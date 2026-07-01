import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  Pressable,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useDisplayCoinBalance } from '@/hooks/useDisplayCoinBalance';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { WALLET_EMPTY_COPY } from '@/components/common/emptyStateAssets';
import { WalletScreenSkeleton } from '@/components/skeleton/FyngoScreenSkeletons';

import { fetchWithCache, queryKeys, queryTTL } from '../../hooks/query';
import {
  walletService,
  type WalletInfoResponse,
  type WalletTransaction as BackendTransaction,
  type PayPalWalletInfo,
} from '../../services';

import {
  WALLET_COPY,
  WALLET_LAYOUT,
  type WalletTransaction,
} from './myWalletScreenAssets';

import {
  WalletBalanceCard,
  WalletHelpButton,
  WalletPayoutAccountCard,
  WalletQuickActions,
  WalletRecentTransactionsCard,
  WalletWithdrawalLimitsCard,
} from './myWalletFigmaUi';

export default function WalletScreen() {
  const navigation = useNavigation<any>();
  const { u, sx, screenWidth } = useFigmaScale();
  const { coinAmount } = useDisplayCoinBalance();
  const insets = useSafeAreaInsets();
  const layout = WALLET_LAYOUT;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [walletInfo, setWalletInfo] = useState<WalletInfoResponse | null>(null);
  const [transactions, setTransactions] = useState<BackendTransaction[]>([]);
  const [paypalEmailInput, setPaypalEmailInput] = useState('');
  const [isEditingPayPal, setIsEditingPayPal] = useState(false);
  const [paypalLoading, setPaypalLoading] = useState(false);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [info, txRes] = await Promise.all([
        fetchWithCache(
          queryKeys.walletBalance(),
          () => walletService.getBalance(),
          { staleTime: queryTTL.nearRealtime },
        ),
        fetchWithCache(
          queryKeys.walletTransactions(1, 5),
          () => walletService.getTransactions(1, 5),
          { staleTime: queryTTL.nearRealtime },
        ),
      ]);
      if (!mountedRef.current) return;
      setWalletInfo(info as WalletInfoResponse);
      setTransactions(((txRes as { transactions?: BackendTransaction[] })?.transactions) ?? []);
    } catch (err: any) {
      if (__DEV__) {
        console.error('[Wallet] Failed to fetch data:', err);
      }
    } finally {
      if (!mountedRef.current) return;
      setLoading(false);
      setRefreshing(false);
      setHasLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleHelp = useCallback(() => {
    navigation.navigate('HelpCenter');
  }, [navigation]);

  const handleWithdraw = useCallback(() => {
    if (!walletInfo?.paypal?.linked) {
      Alert.alert(
        'PayPal Account Required',
        'Please link your PayPal email address before withdrawing funds.',
        [{ text: 'OK' }]
      );
      return;
    }
    navigation.navigate('Withdraw');
  }, [navigation, walletInfo]);

  const handleInviteEarn = useCallback(() => {
    navigation.navigate('referral');
  }, [navigation]);

  const handleViewWithdrawHistory = useCallback(() => {
    navigation.navigate('WithdrawHistory');
  }, [navigation]);

  const handleSaveEmail = useCallback(async () => {
    const email = paypalEmailInput.trim();
    if (!email) {
      Alert.alert('Email Required', 'Please enter a valid PayPal email address.');
      return;
    }
    setPaypalLoading(true);
    try {
      const result = await walletService.linkPayPalEmail(email);
      if (result.success) {
        setPaypalEmailInput('');
        setIsEditingPayPal(false);
        await fetchData();
        if (!mountedRef.current) return;
        Alert.alert('Saved', 'PayPal email successfully linked.');
      }
    } catch (err: any) {
      if (!mountedRef.current) return;
      Alert.alert('Error', err?.message || 'Could not link PayPal email.');
    } finally {
      setPaypalLoading(false);
    }
  }, [paypalEmailInput, fetchData]);

  const handleDisconnect = useCallback(() => {
    Alert.alert(
      'Disconnect PayPal?',
      'You will not be able to withdraw funds until you link a PayPal email address again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            setPaypalLoading(true);
            try {
              await walletService.disconnectPayPal();
              setPaypalEmailInput('');
              setIsEditingPayPal(false);
              await fetchData();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not disconnect PayPal email.');
            } finally {
              setPaypalLoading(false);
            }
          },
        },
      ]
    );
  }, [fetchData]);

  const mappedTransactions = useMemo<WalletTransaction[]>(() => {
    return transactions.map((t) => {
      const isPositive = t.amount > 0;
      const rawAmount = Math.abs(t.amount);
      const amountStr = `${isPositive ? '+' : '-'}$${rawAmount.toFixed(2)}`;

      let icon: 'gift' | 'withdrawal' | 'cashback' = 'gift';
      let title = t.description || 'Transaction';
      let subtitle = t.type.replace(/_/g, ' ');

      if (t.type === 'WITHDRAWAL') {
        icon = 'withdrawal';
        title = 'Withdrawal';
        subtitle = 'PayPal Payout';
      } else if (t.type === 'CASHBACK') {
        icon = 'cashback';
        title = t.description || 'Cashback Added';
        subtitle = 'Streak Cashback';
      } else if (t.type === 'REFERRAL_BONUS') {
        icon = 'gift';
        title = 'Referral Bonus';
        subtitle = t.description || 'Invite Reward';
      } else if (t.type === 'WELCOME_BONUS') {
        icon = 'gift';
        title = 'Welcome Bonus';
        subtitle = 'Sign-up Welcome Bonus';
      }

      const dateStr = (() => {
        const d = new Date(t.createdAt);
        if (isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      })();

      return {
        id: t._id,
        title,
        subtitle,
        date: dateStr,
        amount: amountStr,
        kind: isPositive ? 'credit' : 'debit',
        icon,
      };
    });
  }, [transactions]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        content: {
          flex: 1,
        },
        stickyHeaderContainer: {
          backgroundColor: '#FFF5EE', // soft peach matching the top gradient
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: u(12),
        },
        headerBlock: {
          paddingTop: insets.top + u(16),
        },
        headerTopRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginTop: u(layout.titleGapAfterBackButton),
          marginBottom: u(16),
        },
        scrollContent: {
          paddingBottom: insets.bottom + u(32),
        },
        withdrawHistoryLink: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          alignSelf: 'center',
          width: u(layout.contentWidth),
          paddingVertical: u(12),
          paddingHorizontal: u(16),
          borderRadius: u(10),
          borderWidth: 1,
          borderColor: '#ffd6c3',
          backgroundColor: '#fff8f5',
          marginBottom: u(16),
        },
        withdrawHistoryLinkTextWrap: {
          flex: 1,
        },
        withdrawHistoryLinkTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(14),
          lineHeight: u(18),
          color: '#191818',
        },
        withdrawHistoryLinkSubtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(12),
          lineHeight: u(16),
          color: '#626262',
          opacity: 0.8,
          marginTop: u(2),
        },
        withdrawHistoryLinkAction: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(12),
          lineHeight: u(16),
          color: '#fe5200',
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );


  const availableBalance = walletInfo?.balance?.availableBalance ?? 0;
  const balanceCoins = Number(coinAmount) || 0;

  const limitMin = walletInfo?.limits?.minWithdrawalAmount ?? 20;
  const limitMax = walletInfo?.limits?.maxWithdrawalAmount ?? 100;
  const limitDaily = walletInfo?.limits?.dailyWithdrawalLimit ?? 50;
  const limitRemaining = walletInfo?.limits?.remainingDailyLimit ?? 50;

  if (loading && !hasLoaded) {
    return <WalletScreenSkeleton />;
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
        stickyHeaderIndices={[0]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#FE5200']} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.stickyHeaderContainer}>
          <View style={styles.headerBlock}>
            <View style={styles.headerTopRow}>
              <SettingsBackButton u={u} onPress={handleBack} />
              <WalletHelpButton u={u} onPress={handleHelp} />
            </View>
            <Text style={styles.title}>{WALLET_COPY.title}</Text>
          </View>

          <WalletBalanceCard u={u} balanceCoins={balanceCoins} />

          <WalletQuickActions
            u={u}
            onWithdraw={handleWithdraw}
            onInviteEarn={handleInviteEarn}
          />
        </View>

        <View style={{ paddingHorizontal: u(layout.contentPadX) }}>
          <WalletPayoutAccountCard
            u={u}
            linked={walletInfo?.paypal?.linked ?? false}
            payoutsEnabled={walletInfo?.paypal?.payoutsEnabled ?? false}
            emailMasked={walletInfo?.paypal?.emailMasked}
            emailInput={paypalEmailInput}
            onEmailChange={setPaypalEmailInput}
            onSaveEmail={handleSaveEmail}
            onDisconnect={handleDisconnect}
            isEditing={isEditingPayPal}
            setIsEditing={setIsEditingPayPal}
            loading={paypalLoading}
          />

          {transactions.length === 0 && !loading ? (
            <View
              style={{
                paddingHorizontal: u(layout.contentPadX),
                paddingVertical: u(40),
                alignItems: 'center',
              }}
              accessibilityLabel={WALLET_EMPTY_COPY.title}
            >
              <FyngoEmptyState
                u={u}
                title={WALLET_EMPTY_COPY.title}
                description={WALLET_EMPTY_COPY.description}
              />
            </View>
          ) : (
            <WalletRecentTransactionsCard
              u={u}
              transactions={mappedTransactions}
              loading={loading}
            />
          )}

          <Pressable
            onPress={handleViewWithdrawHistory}
            accessibilityRole="link"
            accessibilityLabel="View withdraw history"
            style={({ pressed }) => [
              styles.withdrawHistoryLink,
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={styles.withdrawHistoryLinkTextWrap}>
              <Text style={styles.withdrawHistoryLinkTitle}>Withdraw History</Text>
              <Text style={styles.withdrawHistoryLinkSubtitle}>
                See all past payouts and cancel pending requests
              </Text>
            </View>
            <Text style={styles.withdrawHistoryLinkAction}>View All →</Text>
          </Pressable>

          <WalletWithdrawalLimitsCard
            u={u}
            min={limitMin}
            max={limitMax}
            dailyLimit={limitDaily}
            remaining={limitRemaining}
          />
        </View>
      </ScrollView>
    </View>
  );
}
