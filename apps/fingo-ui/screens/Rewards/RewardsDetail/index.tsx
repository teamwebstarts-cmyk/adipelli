import React, { useCallback, useEffect } from 'react';
import {
  Alert,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RewardsStackParamList } from '@/navigation/types';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import { RewardsTaskModalContent } from '../shared/rewardsTaskModalFigmaUi';

type NavProp = NativeStackNavigationProp<RewardsStackParamList, 'RewardsDetail'>;
type RouteProps = RouteProp<RewardsStackParamList, 'RewardsDetail'>;

export default function RewardsDetailScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const detailType = route.params?.type ?? 'task';

  const handleClose = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleScan = useCallback(() => {
    navigation.navigate('ScanReceipt', { detected: false });
  }, [navigation]);

  const handleReceiptDetails = useCallback(() => {
    Alert.alert('Receipt Details', 'Receipt detail view is not available in the preview build.');
    handleClose();
  }, [handleClose]);

  useEffect(() => {
    if (detailType === 'receipt') {
      handleReceiptDetails();
    }
  }, [detailType, handleReceiptDetails]);

  if (detailType === 'receipt') {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <Pressable style={styles.backdrop} onPress={handleClose} accessibilityLabel="Close" />
      </View>
    );
  }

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
        <RewardsTaskModalContent u={u} onScanPress={handleScan} />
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
