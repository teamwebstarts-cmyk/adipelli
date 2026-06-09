import React, { useCallback, useMemo } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import type { ScanStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { ScanOrangeButton } from '../scanFigmaUi';

type NavProp = NativeStackNavigationProp<ScanStackParamList, 'ScanError'>;
type ErrorRoute = RouteProp<ScanStackParamList, 'ScanError'>;

export default function ScanErrorScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<ErrorRoute>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const upc = route.params?.upc;

  const handleScanAgain = useCallback(() => {
    navigation.navigate('ScanMain');
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        bg: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(470),
        },
        content: {
          flex: 1,
          paddingHorizontal: u(24),
          paddingTop: insets.top + u(16),
        },
      }),
    [insets.top, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <TopToMiddleBg
        width={screenWidth}
        height={u(470)}
        style={styles.bg}
        preserveAspectRatio="none"
      />
      <View style={styles.content}>
        <FyngoScreenHeader u={u} title="Scan Result" onBack={handleScanAgain} titleMarginBottom={16} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: u(60) }}>
          <FyngoEmptyState
            u={u}
            title="No product found"
            description={
              upc
                ? `We could not find a match for ${upc}. Try scanning again or enter a different UPC.`
                : 'We could not find a match for this barcode. Try scanning again or enter a different UPC.'
            }
          />
          <View style={{ alignItems: 'center', marginTop: u(24) }}>
            <ScanOrangeButton u={u} label="Scan again" onPress={handleScanAgain} />
          </View>
        </View>
      </View>
    </View>
  );
}
