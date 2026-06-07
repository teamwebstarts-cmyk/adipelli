import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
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

import { WALLET_COPY, WALLET_LAYOUT, WALLET_TRANSACTIONS } from './myWalletScreenAssets';
import {
  WalletBalanceCard,
  WalletHelpButton,
  WalletPayoutAccountCard,
  WalletQuickActions,
  WalletRecentTransactionsCard,
  WalletWithdrawalLimitsCard,
} from './myWalletFigmaUi';

type NavProp = NativeStackNavigationProp<ProfileStackParamList, 'MyWallet'>;

export default function MyWalletScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = WALLET_LAYOUT;

  const [paypalEmail, setPaypalEmail] = useState('');

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleHelp = useCallback(() => {
    navigation.navigate('HelpCenter');
  }, [navigation]);

  const handleWithdraw = useCallback(() => {
    Alert.alert('Withdraw Funds', 'Withdrawals are not available in the preview build.');
  }, []);

  const handleInviteEarn = useCallback(() => {
    navigation.navigate('Referral');
  }, [navigation]);

  const handleSaveEmail = useCallback(() => {
    if (!paypalEmail.trim()) {
      Alert.alert('PayPal Email', 'Please enter your PayPal email address.');
      return;
    }
    Alert.alert('Saved', 'Your PayPal email has been saved.');
  }, [paypalEmail]);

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
            <WalletHelpButton u={u} onPress={handleHelp} />
          </View>
          <Text style={styles.title}>{WALLET_COPY.title}</Text>
        </View>

        <WalletBalanceCard u={u} />
        <WalletQuickActions
          u={u}
          onWithdraw={handleWithdraw}
          onInviteEarn={handleInviteEarn}
        />
        <WalletPayoutAccountCard
          u={u}
          email={paypalEmail}
          onEmailChange={setPaypalEmail}
          onSaveEmail={handleSaveEmail}
        />
        <WalletRecentTransactionsCard u={u} transactions={WALLET_TRANSACTIONS} />
        <WalletWithdrawalLimitsCard u={u} />
      </ScrollView>
    </View>
  );
}
