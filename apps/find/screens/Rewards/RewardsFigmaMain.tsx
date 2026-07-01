import React, { useCallback, useMemo } from 'react';
import {
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useDisplayCoinBalance } from '@/hooks/useDisplayCoinBalance';
import type { TaskWithProgress } from '@/services/task';
import type { RewardsWallet } from '@/services/task';

import {
  REWARDS_SHARED_LAYOUT,
  type RewardTier,
} from './shared/rewardsSharedAssets';
import {
  RewardsHelpButton,
  RewardsOffersTasksCard,
  RewardsSavedReceiptsLink,
  RewardsScanReceiptBanner,
  RewardsTierJourneyCard,
  type RewardsTaskRowData,
} from './shared/rewardsSharedFigmaUi';
import {
  countOpenTasks,
  getTierJourneyView,
  isCustomerTaskFullyDone,
  taskAmountLabel,
  taskProgressValues,
} from './rewardsDataMappers';

import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { HomeCoinBadge } from '@/screens/Dashboard/figma/homeFigmaUi';

export type RewardsFigmaMainProps = {
  wallet: RewardsWallet | null;
  tasks: TaskWithProgress[];
  loading: boolean;
  refreshing: boolean;
  accessMessage: string | null;
  onRefresh: () => void;
  onHelp: () => void;
  onScan: () => void;
  onSavedReceipts: () => void;
  onTaskPress: (task: TaskWithProgress) => void;
  onTierPress: (tier: RewardTier) => void;
  onBack?: () => void;
};

function mapTasksToRows(tasks: TaskWithProgress[]): RewardsTaskRowData[] {
  return tasks.map((task) => {
    const done = isCustomerTaskFullyDone(task);
    const { current, goal } = taskProgressValues(task);
    const expired =
      task.progress?.status === 'expired' ||
      (task.expiresAt ? new Date(task.expiresAt).getTime() < Date.now() : false);
    return {
      id: String(task._id),
      heading: task.heading,
      body: task.subHeading || task.description || '',
      amountLabel: taskAmountLabel(task),
      current,
      goal,
      done,
      expired,
    };
  });
}

export function RewardsFigmaMain({
  wallet,
  tasks,
  loading,
  refreshing,
  accessMessage,
  onRefresh,
  onHelp,
  onScan,
  onSavedReceipts,
  onTaskPress,
  onTierPress,
  onBack,
}: RewardsFigmaMainProps) {
  const { u, sx, screenWidth } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = REWARDS_SHARED_LAYOUT;

  const tierJourney = useMemo(() => getTierJourneyView(wallet), [wallet]);
  const { coinAmount } = useDisplayCoinBalance();
  const coinBalance = coinAmount;
  const taskRows = useMemo(() => mapTasksToRows(tasks), [tasks]);
  const openCount = useMemo(() => countOpenTasks(tasks), [tasks]);
  const canUseRewards = !accessMessage;

  const handleTaskRowPress = useCallback(
    (taskId: string) => {
      const task = tasks.find((t) => String(t._id) === taskId);
      if (task) onTaskPress(task);
    },
    [tasks, onTaskPress],
  );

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
        headerLeftSpacer: {
          width: u(35),
          height: u(35),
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
          backgroundColor: 'transparent',
        },
        tierCardWrap: {
          marginBottom: u(layout.tierToSavedGap),
        },
        savedReceiptsWrap: {
          marginBottom: u(layout.savedToOffersGap),
        },
        guestBanner: {
          marginHorizontal: u(layout.contentPadX),
          marginBottom: u(12),
          padding: u(14),
          borderRadius: u(12),
          backgroundColor: '#FFF7ED',
          borderWidth: 1,
          borderColor: '#FFE6D5',
        },
        guestBannerText: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          lineHeight: u(20),
          color: '#92400E',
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
            {onBack ? (
              <SettingsBackButton u={u} onPress={onBack} />
            ) : (
              <View style={styles.headerLeftSpacer} />
            )}
            <View style={styles.headerRightRow}>
              <HomeCoinBadge sx={sx} amount={coinBalance} />
              <RewardsHelpButton u={u} onPress={onHelp} />
            </View>
          </View>
          <Text style={styles.title}>Rewards & Offers</Text>
          <Text style={styles.subtitle}>Cashback & Tasks</Text>
        </View>

        {canUseRewards ? (
          <View style={styles.scanBannerWrap}>
            <RewardsScanReceiptBanner u={u} onPress={onScan} />
          </View>
        ) : null}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#FE5200"
              colors={['#FE5200']}
            />
          }
        >
          {accessMessage ? (
            <View style={styles.guestBanner}>
              <Text style={styles.guestBannerText}>{accessMessage}</Text>
            </View>
          ) : null}

          {canUseRewards ? (
            <>
              <View style={styles.tierCardWrap}>
                <RewardsTierJourneyCard
                  u={u}
                  spendRemaining={tierJourney.spendRemaining}
                  nextTierLabel={tierJourney.nextTierLabel}
                  bronzeToSilverProgress={tierJourney.bronzeToSilverProgress}
                  unlockSilver={tierJourney.unlockSilver}
                  unlockGold={tierJourney.unlockGold}
                  onTierPress={onTierPress}
                />
              </View>
              <View style={styles.savedReceiptsWrap}>
                <RewardsSavedReceiptsLink u={u} onPress={onSavedReceipts} />
              </View>
            </>
          ) : null}

          <RewardsOffersTasksCard
            u={u}
            tasks={canUseRewards ? taskRows : []}
            openCount={openCount}
            loading={loading && tasks.length === 0}
            onTaskPress={handleTaskRowPress}
          />
        </ScrollView>
      </View>
    </View>
  );
}
