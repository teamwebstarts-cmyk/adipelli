import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { session, taskCustomerService, type RewardsWallet } from '../../services';

import {
  GOLD_TIER_MODAL,
  RewardsTierModalContent,
  SILVER_TIER_MODAL,
  type TierModalContent,
} from './shared/rewardsTierModalFigmaUi';
import { UNLOCK_GOLD_MONTH_USD, UNLOCK_SILVER_MONTH_USD } from './rewardsDataMappers';
import { REWARDS_SHARED_LAYOUT } from './shared/rewardsSharedAssets';

function buildTierContent(tier: 'silver' | 'gold', wallet: RewardsWallet | null): TierModalContent {
  const spend = wallet?.monthSpend ?? 0;
  const base = tier === 'silver' ? SILVER_TIER_MODAL : GOLD_TIER_MODAL;
  const goal = tier === 'silver' ? UNLOCK_SILVER_MONTH_USD : UNLOCK_GOLD_MONTH_USD;
  const current = Math.min(spend, goal);
  const ratio = goal > 0 ? Math.min(1, current / goal) : 0;

  return {
    ...base,
    spendCurrent: current,
    spendGoal: goal,
    progressRatio: ratio,
    unlockDescription:
      tier === 'silver'
        ? `Spend $${UNLOCK_SILVER_MONTH_USD} on reward receipt scans this month (UTC).`
        : `Spend $${UNLOCK_GOLD_MONTH_USD} on reward receipt scans this month (UTC).`,
  };
}

type LockedTierNavigation = NativeStackNavigationProp<{
  'rewards-receipt-scan': { rewardsTier: TaskLevel };
}>;

export default function RewardsLockedTierScreen() {
  const navigation = useNavigation<LockedTierNavigation>();
  const route = useRoute();
  const { u, screenWidth } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const raw = (route.params as { tier?: string } | undefined)?.tier;
  const tier: 'silver' | 'gold' = raw === 'gold' ? 'gold' : 'silver';

  const [wallet, setWallet] = useState<RewardsWallet | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const user = await session.getUser();
        if (!user?._id) return;
        const w = await taskCustomerService.getWallet();
        if (active) setWallet(w);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const content = useMemo(() => buildTierContent(tier, wallet), [tier, wallet]);

  const handleClose = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const handleScan = useCallback(() => {
    handleClose();
    navigation.navigate('rewards-receipt-scan', { rewardsTier: 'bronze' });
  }, [handleClose, navigation]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <Pressable style={styles.backdrop} onPress={handleClose} accessibilityLabel="Close" />
      <View
        style={[
          styles.sheetHost,
          { paddingBottom: insets.bottom, maxWidth: screenWidth, alignSelf: 'center' },
        ]}
      >
        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator color="#FE5200" />
          </View>
        ) : (
          <RewardsTierModalContent
            u={u}
            content={content}
            onEarnCoins={handleScan}
            onExclusiveOffers={handleClose}
            onGotIt={handleClose}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheetHost: {
    width: '100%',
  },
  loader: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingVertical: 48,
    alignItems: 'center',
  },
});
