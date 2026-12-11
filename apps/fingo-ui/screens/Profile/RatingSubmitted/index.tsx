import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { ProfileStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

type NavProp = NativeStackNavigationProp<ProfileStackParamList, 'RatingSubmitted'>;

/** Rating success (screen [33]). */
export default function RatingSubmittedScreen() {
  const navigation = useNavigation<NavProp>();
  const { u } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const padX = u(24);

  const goBackToProfile = useCallback(() => {
    navigation.popToTop();
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
          paddingHorizontal: padX,
          paddingTop: insets.top,
          paddingBottom: insets.bottom + u(24),
        },
        center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
        badge: {
          width: u(96),
          height: u(96),
          borderRadius: u(48),
          backgroundColor: '#E8F5E9',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: u(24),
        },
        badgeText: { fontSize: u(44), color: '#2E7D32' },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          lineHeight: u(30),
          color: '#101010',
          textAlign: 'center',
          marginBottom: u(10),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          lineHeight: u(21),
          color: '#888888',
          textAlign: 'center',
          maxWidth: u(300),
        },
        rewardCard: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(12),
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#ffe6d5',
          borderRadius: u(14),
          padding: u(16),
          marginTop: u(32),
        },
        rewardTitle: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          color: '#101010',
        },
        rewardBody: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(12),
          color: '#888888',
          marginTop: u(2),
        },
        cta: {
          height: u(52),
          borderRadius: u(12),
          backgroundColor: FIGMA_COLORS.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        ctaText: { fontFamily: FIGMA_FONT.semibold, fontSize: u(16), color: '#ffffff' },
      }),
    [insets.bottom, insets.top, padX, u],
  );

  return (
    <View style={styles.root}>
      <View style={styles.center}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>✓</Text>
        </View>
        <Text style={styles.title}>Thanks for the feedback!</Text>
        <Text style={styles.subtitle}>
          Your rating has been submitted. It helps other shoppers and rewards the store.
        </Text>

        <View style={styles.rewardCard}>
          <Text style={{ fontSize: u(24) }}>🪙</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.rewardTitle}>+10 coins earned</Text>
            <Text style={styles.rewardBody}>Added to your wallet instantly</Text>
          </View>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to profile"
        onPress={goBackToProfile}
        style={styles.cta}
      >
        <Text style={styles.ctaText}>Back to profile</Text>
      </Pressable>
    </View>
  );
}
