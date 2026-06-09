import React, { useCallback, useMemo } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ScanStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { ScanOrangeButton, ScanSuccessThumbBadge } from '../scanFigmaUi';

type NavProp = NativeStackNavigationProp<ScanStackParamList, 'ScanSuccess'>;
type SuccessRoute = RouteProp<ScanStackParamList, 'ScanSuccess'>;

export default function ScanSuccessScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<SuccessRoute>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const upc = route.params?.upc ?? '';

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
        card: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: insets.bottom + u(40),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          lineHeight: u(30),
          color: FIGMA_COLORS.title,
          textAlign: 'center',
          marginBottom: u(12),
          textTransform: 'capitalize',
        },
        body: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(16),
          lineHeight: u(24),
          color: FIGMA_COLORS.subtitle,
          opacity: 0.7,
          textAlign: 'center',
          marginBottom: u(8),
          maxWidth: u(300),
        },
        upc: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(18),
          color: FIGMA_COLORS.primary,
          marginBottom: u(32),
        },
      }),
    [insets.bottom, insets.top, screenWidth, u],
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
        <FyngoScreenHeader
          u={u}
          title="Scan Result"
          onBack={handleScanAgain}
          titleMarginBottom={24}
        />
        <View style={styles.card}>
          <ScanSuccessThumbBadge u={u} />
          <Text style={styles.title}>Product found</Text>
          <Text style={styles.body}>
            We matched this barcode and found availability at nearby stores.
          </Text>
          {upc ? <Text style={styles.upc}>{upc}</Text> : null}
          <ScanOrangeButton u={u} label="Scan again" onPress={handleScanAgain} />
        </View>
      </View>
    </View>
  );
}
