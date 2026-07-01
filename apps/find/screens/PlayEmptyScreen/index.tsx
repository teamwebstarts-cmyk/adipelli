/**
 * Play screen — Find app.
 *
 * Reachable from the Profile screen's "Play" tile and from the bottom-nav
 * "Play" tab (4th slot). Renders the same header chrome as the other
 * Fyngo screens (back button, coin badge, title) and shows the standard
 * `FyngoEmptyState` (Fox mascot + "Upcoming soon" copy) in the body.
 *
 * The bottom-nav center "Play" button navigates to the Reward & Offers
 * screen instead of here — this screen is the destination for the
 * secondary "Play" entry points that aren't wired up yet.
 */
import React, { useCallback, useMemo } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { HomeCoinBadge } from '@/screens/Dashboard/figma/homeFigmaUi';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useDisplayCoinBalance } from '@/hooks/useDisplayCoinBalance';
import { FIGMA_FONT } from '@/theme/fonts';

const PLAY_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 280,
  headerGapBelow: 24,

  titleSize: 22,
  titleLineHeight: 28,
  titleColor: '#101010',
  subtitleSize: 14,
  subtitleLineHeight: 20,
  subtitleColor: '#5b5b5b',
  coinAmount: '0',
} as const;

export default function PlayEmptyScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale();
  const { coinAmount } = useDisplayCoinBalance();

  const handleBack = useCallback(() => {
    try {
      navigation.navigate('home');
    } catch {
      navigation.goBack();
    }
  }, [navigation]);

  const L = PLAY_LAYOUT;
  const padX = L.contentPadX;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: '#ffffff' },
        topToMiddleBg: { position: 'absolute', top: 0, left: 0 },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(32),
        },
        headerBlock: {
          paddingHorizontal: u(padX),
          paddingTop: insets.top + u(16),
        },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(L.headerGapBelow),
          zIndex: 5,
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          marginTop: u(4),
        },
        stateBlock: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: u(padX),
        },
      }),
    [insets.bottom, insets.top, L, padX, u]
  );

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />

      {/* Soft peach / cream gradient at the top — matches the other
         Fyngo screens. `pointerEvents="none"` so it never swallows
         touches on the back button or scroll content above it. */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}
      >
        <TopToMiddleBg
          width={screenWidth}
          height={u(L.headerGradientHeight)}
          preserveAspectRatio="none"
          style={styles.topToMiddleBg}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <SettingsBackButton u={u} onPress={handleBack} />
            <HomeCoinBadge sx={sx} amount={coinAmount} />
          </View>

          <Text style={styles.title}>Play</Text>
          <Text style={styles.subtitle}>
            Earn rewards while you play
          </Text>
        </View>

        <View style={styles.stateBlock}>
          <FyngoEmptyState
            u={u}
            title="Upcoming soon"
            description="We are cooking up something fun. Check back later."
          />
        </View>
      </ScrollView>
    </View>
  );
}
