import React, { useCallback, useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { RewardsCoinBadge } from '@/screens/Rewards/shared/rewardsSharedFigmaUi';

import { getShopDetailStore } from '../shopDetailScreenAssets';
import {
  COFFEE_STREAK_COPY,
  COFFEE_STREAK_LAYOUT,
  COFFEE_STREAK_MOCK,
  type CoffeeStreakTab,
} from './coffeeStreakScreenAssets';
import {
  CoffeeStreakHeroCard,
  CoffeeStreakHistoryCard,
  CoffeeStreakJourneyCard,
  CoffeeStreakStatsRow,
  CoffeeStreakTabBar,
} from './coffeeStreakFigmaUi';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'CoffeeStreak'>;
type CoffeeStreakRoute = RouteProp<HomeStackParamList, 'CoffeeStreak'>;

export default function CoffeeStreakScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<CoffeeStreakRoute>();
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = COFFEE_STREAK_LAYOUT;

  const store = useMemo(
    () => getShopDetailStore(route.params?.storeId),
    [route.params?.storeId],
  );

  const [activeTab, setActiveTab] = useState<CoffeeStreakTab>('overview');

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleScan = useCallback(() => {
    navigation.getParent()?.navigate('RewardsTab', {
      screen: 'ScanReceipt',
      params: { detected: false },
    });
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
          opacity: 0.7,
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
          opacity: 0.7,
          marginTop: u(4),
          marginBottom: u(layout.subtitleMarginBottom),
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
          <View style={styles.headerTopRow}>
            <SettingsBackButton u={u} onPress={handleBack} />
            <RewardsCoinBadge u={u} amount={COFFEE_STREAK_MOCK.coinBalance} />
          </View>
          <Text style={styles.title}>
            {COFFEE_STREAK_COPY.greeting(COFFEE_STREAK_MOCK.userName)}
          </Text>
          <Text style={styles.subtitle}>
            {COFFEE_STREAK_COPY.subtitleLine1}
            {'\n'}
            {COFFEE_STREAK_COPY.subtitleLine2}
          </Text>
        </View>

        <CoffeeStreakHeroCard
          u={u}
          storeName={store.name}
          onScanPress={handleScan}
        />

        <CoffeeStreakTabBar
          u={u}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        {activeTab === 'overview' ? (
          <>
            <CoffeeStreakStatsRow
              u={u}
              currentStreak={COFFEE_STREAK_MOCK.currentStreak}
              bestStreak={COFFEE_STREAK_MOCK.bestStreak}
              guideRewards={COFFEE_STREAK_MOCK.guideRewards}
            />
            <CoffeeStreakJourneyCard
              u={u}
              days={COFFEE_STREAK_MOCK.days}
              scansLeft={COFFEE_STREAK_MOCK.scansLeft}
            />
          </>
        ) : null}

        {activeTab === 'history' ? (
          <CoffeeStreakHistoryCard u={u} items={COFFEE_STREAK_MOCK.history} />
        ) : null}
      </ScrollView>
    </View>
  );
}
