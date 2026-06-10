import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { REWARDS_SHARED_LAYOUT } from '@/screens/Rewards/shared/rewardsSharedAssets';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_COLORS } from '@/theme/figmaTheme';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { FyngoShimmerBone } from './FyngoShimmer';

export function RewardsScreenSkeleton() {
  const { u, screenWidth } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const padX = u(REWARDS_SHARED_LAYOUT.contentPadX);

  return (
    <View style={styles.root}>
      <TopToMiddleBg
        width={screenWidth}
        height={u(REWARDS_SHARED_LAYOUT.headerGradientHeight) + insets.top}
        preserveAspectRatio="none"
        style={styles.headerGradient}
      />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: padX,
          paddingTop: insets.top + u(16),
          paddingBottom: insets.bottom + u(120),
        }}
      >
        <View style={styles.headerRow}>
          <FyngoShimmerBone width={u(35)} height={u(35)} borderRadius={u(20)} />
          <View style={{ flexDirection: 'row', gap: u(8) }}>
            <FyngoShimmerBone width={u(75)} height={u(35)} borderRadius={u(20)} />
            <FyngoShimmerBone width={u(35)} height={u(35)} borderRadius={u(20)} />
          </View>
        </View>
        <FyngoShimmerBone width={u(220)} height={u(28)} borderRadius={u(6)} style={{ marginTop: u(24) }} />
        <FyngoShimmerBone width={u(160)} height={u(16)} borderRadius={u(4)} style={{ marginTop: u(8), marginBottom: u(20) }} />
        <FyngoShimmerBone width="100%" height={u(120)} borderRadius={u(15)} style={{ marginBottom: u(19) }} />
        <FyngoShimmerBone width="100%" height={u(177)} borderRadius={u(15)} style={{ marginBottom: u(12) }} />
        <FyngoShimmerBone width="100%" height={u(77)} borderRadius={u(15)} style={{ marginBottom: u(12) }} />
        <FyngoShimmerBone width="100%" height={u(296)} borderRadius={u(15)} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: FIGMA_COLORS.screenBg,
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
