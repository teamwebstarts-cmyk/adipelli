import React, { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  Pressable,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { invalidateCoinCaches } from '@/hooks/useDisplayCoinBalance';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { formatCoinRateLabel, usdToCoins } from '@/utils/coinConversion';
import { fetchWithCache, invalidateQuery, queryKeys, queryTTL } from '../../hooks/query';
import { walletService, type WalletInfoResponse } from '../../services';
import {
  WITHDRAW_COPY,
  WITHDRAW_DEFAULT_AMOUNT,
  WITHDRAW_LAYOUT,
  WITHDRAW_QUICK_AMOUNTS,
  formatWithdrawAmount,
} from './withdrawScreenAssets';
import {
  WithdrawBalanceCard,
  WithdrawFormCard,
  WithdrawSubmitButton,
} from './withdrawFigmaUi';
import {
  WithdrawConfirmModal,
  WithdrawSuccessModal,
} from './withdrawModalFigmaUi';

export default function WithdrawScreen() {
  const navigation = useNavigation<any>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = WITHDRAW_LAYOUT;

  const [amount, setAmount] = useState(WITHDRAW_DEFAULT_AMOUNT);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);
  const [walletInfo, setWalletInfo] = useState<WalletInfoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [lastWithdrawUsd, setLastWithdrawUsd] = useState<string | null>(null);
  const [lastCoinsDebited, setLastCoinsDebited] = useState<number | null>(null);

  const fetchBalance = useCallback(async () => {
    try {
      const info = await fetchWithCache(
        queryKeys.walletBalance(),
        () => walletService.getBalance(),
        { staleTime: queryTTL.nearRealtime },
      );
      setWalletInfo(info as WalletInfoResponse);
    } catch (err) {
      if (__DEV__) {
        console.error('Failed to fetch wallet info on withdraw screen', err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchBalance();
    }, [fetchBalance]),
  );

  const coinsPerUsd = walletInfo?.balance?.coinsPerUsd;
  const coinRateLabel =
    walletInfo?.balance?.coinRateLabel ?? formatCoinRateLabel(coinsPerUsd);
  const withdrawableCoins = walletInfo?.balance?.withdrawableCoins ?? 0;
  const availableUsd = walletInfo?.balance?.availableBalance ?? 0;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleViewHistory = useCallback(() => {
    navigation.navigate('WithdrawHistory');
  }, [navigation]);

  const handleAmountChange = useCallback((value: string) => {
    setAmount(formatWithdrawAmount(value));
  }, []);

  const handleQuickAmountPress = useCallback((value: number) => {
    setAmount(String(value));
  }, []);

  const handleWithdraw = useCallback(() => {
    const numeric = Number.parseFloat(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid withdrawal amount.');
      return;
    }

    const minVal = walletInfo?.limits?.minWithdrawalAmount ?? 20;
    const maxVal = walletInfo?.limits?.maxWithdrawalAmount ?? 100;
    const remainingVal = walletInfo?.limits?.remainingDailyLimit ?? 50;

    if (numeric < minVal) {
      Alert.alert('Withdrawal Limit', `Minimum withdrawal is $${minVal.toFixed(2)}.`);
      return;
    }
    if (numeric > maxVal) {
      Alert.alert('Withdrawal Limit', `Maximum pre-request withdrawal is $${maxVal.toFixed(2)}.`);
      return;
    }
    if (numeric > remainingVal) {
      Alert.alert(
        'Withdrawal Limit',
        `You have exceeded your remaining daily withdrawal limit of $${remainingVal.toFixed(2)}.`,
      );
      return;
    }
    if (numeric > availableUsd + 0.001) {
      Alert.alert(
        'Insufficient Balance',
        `You can withdraw up to $${availableUsd.toFixed(2)} (${withdrawableCoins.toLocaleString()} coins).`,
      );
      return;
    }

    if (!walletInfo?.paypal?.linked || !walletInfo?.paypal?.payoutsEnabled) {
      Alert.alert(
        'PayPal Account Required',
        'Please link your PayPal email address on the Wallet screen before requesting a withdrawal.',
        [{ text: 'OK' }],
      );
      return;
    }

    setConfirmVisible(true);
  }, [amount, availableUsd, walletInfo, withdrawableCoins]);

  const closeConfirm = useCallback(() => {
    if (!withdrawLoading) {
      setConfirmVisible(false);
    }
  }, [withdrawLoading]);

  const handleConfirmWithdraw = useCallback(async () => {
    setWithdrawLoading(true);
    try {
      const numeric = Number.parseFloat(amount);
      const res = await walletService.requestWithdrawal(numeric);
      if (res.success) {
        const coinsDebited = usdToCoins(numeric, coinsPerUsd);
        setLastWithdrawUsd(`$${numeric.toFixed(2)}`);
        setLastCoinsDebited(coinsDebited);
        setConfirmVisible(false);
        setSuccessVisible(true);
        invalidateQuery(queryKeys.walletBalance());
        invalidateCoinCaches();
        await fetchBalance();
      } else {
        Alert.alert('Withdrawal Failed', res.message || 'Please try again later.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to process withdrawal.');
    } finally {
      setWithdrawLoading(false);
    }
  }, [amount, coinsPerUsd, fetchBalance]);

  const closeSuccess = useCallback(() => {
    setSuccessVisible(false);
  }, []);

  const handleBackToWallet = useCallback(() => {
    setSuccessVisible(false);
    navigation.navigate('wallet');
  }, [navigation]);

  const balanceAmountStr = `$${availableUsd.toFixed(2)}`;
  const confirmCoins = usdToCoins(Number.parseFloat(amount) || 0, coinsPerUsd);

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
        historyLink: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          lineHeight: u(18),
          color: '#fe5200',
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
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <SettingsBackButton u={u} onPress={handleBack} />
            <Pressable
              onPress={handleViewHistory}
              accessibilityRole="link"
              accessibilityLabel="View withdraw history"
              hitSlop={8}
            >
              <Text style={styles.historyLink}>View History</Text>
            </Pressable>
          </View>
          <Text style={styles.title}>{WITHDRAW_COPY.title}</Text>
        </View>

        <WithdrawBalanceCard
          u={u}
          balanceAmount={loading ? '...' : balanceAmountStr}
          coinCount={withdrawableCoins}
          coinRateLabel={coinRateLabel}
          loading={loading}
        />

        <WithdrawFormCard
          u={u}
          amount={amount}
          onAmountChange={handleAmountChange}
          quickAmounts={WITHDRAW_QUICK_AMOUNTS}
          onQuickAmountPress={handleQuickAmountPress}
          paypalEmailMasked={walletInfo?.paypal?.emailMasked}
          paypalLinked={Boolean(walletInfo?.paypal?.linked)}
          availableUsd={availableUsd}
        />

        <WithdrawSubmitButton u={u} onPress={handleWithdraw} loading={withdrawLoading} />
      </ScrollView>

      <WithdrawConfirmModal
        u={u}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={confirmVisible}
        onClose={closeConfirm}
        onConfirm={handleConfirmWithdraw}
        amountUsd={`$${(Number.parseFloat(amount) || 0).toFixed(2)}`}
        coinsDebited={confirmCoins}
        coinRateLabel={coinRateLabel}
        paypalEmailMasked={walletInfo?.paypal?.emailMasked}
        confirming={withdrawLoading}
      />

      <WithdrawSuccessModal
        u={u}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={successVisible}
        onClose={closeSuccess}
        onBackToWallet={handleBackToWallet}
        amountUsd={lastWithdrawUsd ?? undefined}
        coinsDebited={lastCoinsDebited ?? undefined}
      />
    </View>
  );
}
