import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SETTINGS_LAYOUT } from '@/screens/Profile/settingsScreenAssets';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_COLORS } from '@/theme/figmaTheme';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { FyngoShimmerBone } from './FyngoShimmer';

export function ProfileScreenSkeleton() {
  const { u, screenWidth } = useFigmaScale(SETTINGS_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const padX = u(SETTINGS_LAYOUT.contentPadX);

  return (
    <View style={{ flex: 1, backgroundColor: FIGMA_COLORS.screenBg }}>
      <TopToMiddleBg
        width={screenWidth}
        height={u(SETTINGS_LAYOUT.headerGradientHeight) + insets.top}
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: padX, paddingTop: insets.top + u(16), paddingBottom: insets.bottom + u(40) }}>
        <FyngoShimmerBone width={u(120)} height={u(28)} borderRadius={u(6)} style={{ marginBottom: u(8) }} />
        <FyngoShimmerBone width={u(220)} height={u(16)} borderRadius={u(4)} style={{ marginBottom: u(24) }} />
        <FyngoShimmerBone width="100%" height={u(92)} borderRadius={u(13)} style={{ marginBottom: u(18) }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(20) }}>
          <FyngoShimmerBone width={u(120)} height={u(80)} borderRadius={u(13)} />
          <FyngoShimmerBone width={u(120)} height={u(80)} borderRadius={u(13)} />
          <FyngoShimmerBone width={u(120)} height={u(80)} borderRadius={u(13)} />
        </View>
        {[1, 2, 3, 4, 5].map((i) => (
          <FyngoShimmerBone key={i} width="100%" height={u(77)} borderRadius={u(15)} style={{ marginBottom: u(11) }} />
        ))}
      </ScrollView>
    </View>
  );
}
