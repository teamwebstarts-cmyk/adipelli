import React, { useCallback, useMemo } from 'react';
import {
  Alert,
  ScrollView,
  Share,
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

import { REFERRAL_COPY, REFERRAL_LAYOUT } from './referralScreenAssets';
import {
  ReferralCodeCard,
  ReferralCoinBadge,
  ReferralHowItWorks,
  ReferralQuestionsCard,
  ReferralRecentCard,
  ReferralRewardsBanner,
} from './referralFigmaUi';

type NavProp = NativeStackNavigationProp<ProfileStackParamList, 'Referral'>;

export default function ReferralScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = REFERRAL_LAYOUT;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleCopyCode = useCallback(() => {
    Alert.alert('Copied', 'Referral code copied to clipboard.');
  }, []);

  const handleShareInvite = useCallback(async () => {
    try {
      await Share.share({
        message: `Join me on Fyngo! Use my referral code ${REFERRAL_COPY.referralCode} when you sign up.`,
      });
    } catch {
      // User dismissed share sheet — no action needed.
    }
  }, []);

  const handleViewAllReferrals = useCallback(() => {
    navigation.navigate('ReferralHistory');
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
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(6),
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
      >
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <SettingsBackButton u={u} onPress={handleBack} />
            <ReferralCoinBadge u={u} amount={REFERRAL_COPY.coinAmount} />
          </View>
          <Text style={styles.title}>{REFERRAL_COPY.title}</Text>
          <Text style={styles.subtitle}>{REFERRAL_COPY.subtitle}</Text>
        </View>

        <ReferralRewardsBanner u={u} />
        <ReferralHowItWorks u={u} />
        <ReferralCodeCard u={u} onCopy={handleCopyCode} onShare={handleShareInvite} />
        <ReferralRecentCard u={u} onViewAll={handleViewAllReferrals} />
        <ReferralQuestionsCard u={u} />
      </ScrollView>
    </View>
  );
}
