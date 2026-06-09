import React, { useCallback } from 'react';
import {
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RewardsStackParamList } from '@/navigation/types';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import { RewardsTierModalContent, SILVER_TIER_MODAL } from '../shared/rewardsTierModalFigmaUi';

type NavProp = NativeStackNavigationProp<RewardsStackParamList, 'RewardsSilver'>;

export default function RewardsSilverScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const handleClose = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <Pressable style={styles.backdrop} onPress={handleClose} accessibilityLabel="Close" />
      <View
        style={[
          styles.sheetHost,
          {
            paddingBottom: insets.bottom,
            maxWidth: screenWidth,
            alignSelf: 'center',
          },
        ]}
      >
        <RewardsTierModalContent
          u={u}
          content={SILVER_TIER_MODAL}
          onEarnCoins={handleClose}
          onExclusiveOffers={handleClose}
          onGotIt={handleClose}
        />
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
});
