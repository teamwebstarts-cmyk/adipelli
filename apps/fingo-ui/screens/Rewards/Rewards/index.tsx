import React, { useCallback, useMemo } from 'react';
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

import type { RewardsStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';

import {
  REWARDS_MOCK,
  REWARDS_SHARED_LAYOUT,
  type RewardTier,
} from '../shared/rewardsSharedAssets';
import {
  RewardsCoinBadge,
  RewardsHelpButton,
  RewardsOffersTasksCard,
  RewardsSavedReceiptsLink,
  RewardsScanReceiptBanner,
  RewardsTierJourneyCard,
} from '../shared/rewardsSharedFigmaUi';

type NavProp = NativeStackNavigationProp<RewardsStackParamList, 'Rewards'>;

export default function RewardsScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = REWARDS_SHARED_LAYOUT;

  const handleHelp = useCallback(() => {
    navigation.navigate('HowRewardsWork');
  }, [navigation]);

  const handleScan = useCallback(() => {
    navigation.navigate('ScanReceipt', { detected: false });
  }, [navigation]);

  const handleSavedReceipts = useCallback(() => {
    navigation.navigate('SavedReceipts');
  }, [navigation]);

  const handleTaskPress = useCallback(() => {
    navigation.navigate('RewardsDetail', { type: 'task' });
  }, [navigation]);

  const handleTierPress = useCallback(
    (tier: RewardTier) => {
      if (tier === 'silver') {
        navigation.navigate('RewardsSilver');
        return;
      }
      if (tier === 'gold') {
        navigation.navigate('RewardsGold');
      }
    },
    [navigation],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.getParent()?.navigate('HomeTab' as never);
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
        headerTopRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        headerRightRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(8),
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
          opacity: 0.7,
          marginTop: u(4),
          marginBottom: u(16),
        },
        scrollContent: {
          paddingBottom: insets.bottom + u(120),
        },
        scanBannerWrap: {
          marginBottom: u(layout.scanToTierGap),
        },
        tierCardWrap: {
          marginBottom: u(layout.tierToSavedGap),
        },
        savedReceiptsWrap: {
          marginBottom: u(layout.savedToOffersGap),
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
      </View>

      <View style={styles.content}>
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <SettingsBackButton u={u} onPress={handleBack} />
            <View style={styles.headerRightRow}>
              <RewardsCoinBadge u={u} amount={REWARDS_MOCK.coinBalance} />
              <RewardsHelpButton u={u} onPress={handleHelp} />
            </View>
          </View>
          <Text style={styles.title}>Rewards & Offers</Text>
          <Text style={styles.subtitle}>Cashback & Tasks</Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.scanBannerWrap}>
            <RewardsScanReceiptBanner u={u} onPress={handleScan} />
          </View>
          <View style={styles.tierCardWrap}>
            <RewardsTierJourneyCard
              u={u}
              spendRemaining={REWARDS_MOCK.tierSpendRemaining}
              onTierPress={handleTierPress}
            />
          </View>
          <View style={styles.savedReceiptsWrap}>
            <RewardsSavedReceiptsLink u={u} onPress={handleSavedReceipts} />
          </View>
          <RewardsOffersTasksCard u={u} onTaskPress={handleTaskPress} />
        </ScrollView>
      </View>
    </View>
  );
}
