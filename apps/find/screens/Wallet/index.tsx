import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';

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

function WalletSkeletonView({ u, insets }: { u: (n: number) => number; insets: any }) {
  const L = WALLET_LAYOUT;
  return (
    <View style={{ flex: 1, paddingHorizontal: u(L.contentPadX), paddingTop: insets.top + u(16) }}>
      <View style={{ height: u(35), width: u(120), backgroundColor: '#F1F5F9', borderRadius: u(6), marginBottom: u(24) }} />
      {/* Balance card skeleton */}
      <View style={{ height: u(L.balanceCardHeight), width: u(L.contentWidth), backgroundColor: '#E2E8F0', borderRadius: u(L.balanceCardRadius), marginBottom: u(16), justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#FE5200" size="large" />
      </View>
      {/* Actions skeleton */}
      <View style={{ flexDirection: 'row', gap: u(25), marginBottom: u(22) }}>
        <View style={{ height: u(L.actionCardHeight), width: u(L.actionCardWidth), backgroundColor: '#E2E8F0', borderRadius: u(L.actionCardRadius) }} />
        <View style={{ height: u(L.actionCardHeight), width: u(L.actionCardWidth), backgroundColor: '#E2E8F0', borderRadius: u(L.actionCardRadius) }} />
      </View>
      {/* Payout card skeleton */}
      <View style={{ height: u(150), width: u(L.contentWidth), backgroundColor: '#E2E8F0', borderRadius: u(L.cardRadius), marginBottom: u(16) }} />
    </View>
  );
}

export default function WalletScreen() {
  const navigation = useNavigation<any>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = WALLET_LAYOUT;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [walletInfo, setWalletInfo] = useState<WalletInfoResponse | null>(null);
  const [transactions, setTransactions] = useState<BackendTransaction[]>([]);
  const [paypalEmailInput, setPaypalEmailInput] = useState('');
  const [isEditingPayPal, setIsEditingPayPal] = useState(false);
  const [paypalLoading, setPaypalLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [info, txRes] = await Promise.all([
        walletService.getBalance(),
        walletService.getTransactions(1, 5),
      ]);
      setWalletInfo(info);
      setTransactions(txRes.transactions ?? []);
    } catch (err: any) {
      if (__DEV__) {
        console.error('[Wallet] Failed to fetch data:', err);
      }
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
        Alert.alert('Saved', 'PayPal email successfully linked.');
      }
    } catch (err: any) {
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
          paddingHorizontal: u(layout.contentPadX),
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
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  if (loading && !refreshing) {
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
        <WalletSkeletonView u={u} insets={insets} />
      </View>
    );
  }

  const availableBalance = walletInfo?.balance?.availableBalance ?? 0;
  const balanceCoins = Math.round(availableBalance * 100);

  const limitMin = walletInfo?.limits?.minWithdrawalAmount ?? 20;
  const limitMax = walletInfo?.limits?.maxWithdrawalAmount ?? 100;
  const limitDaily = walletInfo?.limits?.dailyWithdrawalLimit ?? 50;
  const limitRemaining = walletInfo?.limits?.remainingDailyLimit ?? 50;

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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#FE5200']} />
        }
        keyboardShouldPersistTaps="handled"
      >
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
        
        <WalletRecentTransactionsCard u={u} transactions={mappedTransactions} />
        
        <WalletWithdrawalLimitsCard
          u={u}
          min={limitMin}
          max={limitMax}
          dailyLimit={limitDaily}
          remaining={limitRemaining}
        />
      </ScrollView>
    </View>
  );
}
