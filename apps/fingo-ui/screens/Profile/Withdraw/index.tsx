import React, { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ProfileStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';

import {
  WITHDRAW_COPY,
  WITHDRAW_DEFAULT_AMOUNT,
  WITHDRAW_LAYOUT,
  WITHDRAW_QUICK_AMOUNTS,
  formatWithdrawAmount,
  type WithdrawPaymentMethod,
} from './withdrawScreenAssets';
import {
  WithdrawBalanceCard,
  WithdrawFormCard,
  WithdrawSubmitButton,
} from './withdrawFigmaUi';
import {
  WithdrawSuccessModal,
  WithdrawVerificationModal,
} from './withdrawModalFigmaUi';

type NavProp = NativeStackNavigationProp<ProfileStackParamList, 'Withdraw'>;

export default function WithdrawScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = WITHDRAW_LAYOUT;

  const [amount, setAmount] = useState(WITHDRAW_DEFAULT_AMOUNT);
  const [selectedPayment, setSelectedPayment] = useState<WithdrawPaymentMethod>('paypal');
  const [verificationVisible, setVerificationVisible] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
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
      return;
    }
    setVerificationVisible(true);
  }, [amount]);

  const closeVerification = useCallback(() => {
    setVerificationVisible(false);
  }, []);

  const handleVerified = useCallback(() => {
    setVerificationVisible(false);
    setSuccessVisible(true);
  }, []);

  const closeSuccess = useCallback(() => {
    setSuccessVisible(false);
  }, []);

  const handleBackToWallet = useCallback(() => {
    setSuccessVisible(false);
    navigation.navigate('MyWallet');
  }, [navigation]);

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
          <SettingsBackButton u={u} onPress={handleBack} />
          <Text style={styles.title}>{WITHDRAW_COPY.title}</Text>
        </View>

        <WithdrawBalanceCard u={u} />

        <WithdrawFormCard
          u={u}
          amount={amount}
          onAmountChange={handleAmountChange}
          quickAmounts={WITHDRAW_QUICK_AMOUNTS}
          onQuickAmountPress={handleQuickAmountPress}
          selectedPayment={selectedPayment}
          onSelectPayment={setSelectedPayment}
        />

        <WithdrawSubmitButton u={u} onPress={handleWithdraw} />
      </ScrollView>

      <WithdrawVerificationModal
        u={u}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={verificationVisible}
        onClose={closeVerification}
        onVerify={handleVerified}
      />

      <WithdrawSuccessModal
        u={u}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={successVisible}
        onClose={closeSuccess}
        onBackToWallet={handleBackToWallet}
      />
    </View>
  );
}
