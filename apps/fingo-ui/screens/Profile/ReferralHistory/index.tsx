import React, { useCallback, useMemo } from 'react';
import {
  Platform,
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
  REFERRAL_HISTORY_COPY,
  REFERRAL_HISTORY_LAYOUT,
  REFERRAL_HISTORY_MOCK,
} from './referralHistoryScreenAssets';
import {
  ReferralHistoryItemCard,
  ReferralHistorySummaryCard,
} from './referralHistoryFigmaUi';

type NavProp = NativeStackNavigationProp<ProfileStackParamList, 'ReferralHistory'>;

export default function ReferralHistoryScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = REFERRAL_HISTORY_LAYOUT;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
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
        },
        headerBlock: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginTop: u(layout.titleGapAfterBackButton),
          ...Platform.select({ android: { includeFontPadding: false } }),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(6),
          marginBottom: u(16),
          ...Platform.select({ android: { includeFontPadding: false } }),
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
          <SettingsBackButton u={u} onPress={handleBack} />
          <Text style={styles.title}>{REFERRAL_HISTORY_COPY.title}</Text>
          <Text style={styles.subtitle}>{REFERRAL_HISTORY_COPY.subtitle}</Text>
        </View>

        <ReferralHistorySummaryCard
          u={u}
          totalReferrals={REFERRAL_HISTORY_MOCK.totalReferrals}
          completeCount={REFERRAL_HISTORY_MOCK.completeCount}
        />

        {REFERRAL_HISTORY_MOCK.items.map((item) => (
          <ReferralHistoryItemCard key={item.id} u={u} item={item} />
        ))}
      </ScrollView>
    </View>
  );
}
