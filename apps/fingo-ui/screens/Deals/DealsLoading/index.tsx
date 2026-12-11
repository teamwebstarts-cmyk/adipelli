import { useEffect, useMemo, useRef } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { DealsStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';

type NavProp = NativeStackNavigationProp<DealsStackParamList, 'DealsLoading'>;

const SKELETON_CARDS = [0, 1, 2];
const SKELETON_ROWS = [0, 1, 2, 3];

/**
 * Skeleton preview of the Deals screen.
 *
 * Beyond being screen [17] of the Figma set, this doubles as a real,
 * reachable demonstration of the loading state: it pulses, then hands off to
 * the populated deals list after a short delay.
 */
export default function DealsLoadingScreen() {
  const navigation = useNavigation<NavProp>();
  const { u } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const padX = u(24);

  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 780, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 780, useNativeDriver: true }),
      ]),
    );
    loop.start();

    // Auto-advance so the state is visible but never a dead end.
    const timer = setTimeout(() => {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('DealsMain');
      }
    }, 2200);

    return () => {
      loop.stop();
      clearTimeout(timer);
    };
  }, [navigation, pulse]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        content: {
          paddingTop: insets.top + u(24),
          paddingHorizontal: padX,
          paddingBottom: insets.bottom + u(32),
        },
        block: { backgroundColor: '#efe7e0', borderRadius: u(12) },
        titleBar: { width: '55%', height: u(26), marginBottom: u(10) },
        subtitleBar: { width: '35%', height: u(14), marginBottom: u(24) },
        banner: { width: '100%', height: u(140), borderRadius: u(16), marginBottom: u(24) },
        chipsRow: { flexDirection: 'row', gap: u(8), marginBottom: u(24) },
        chip: { width: u(88), height: u(34), borderRadius: u(10) },
        cardsRow: { flexDirection: 'row', gap: u(12), marginBottom: u(28) },
        card: { width: u(160) },
        cardImage: { width: '100%', height: u(96), borderRadius: u(10), marginBottom: u(10) },
        cardLine: { width: '80%', height: u(12), borderRadius: u(6), marginBottom: u(8) },
        cardLineShort: { width: '50%', height: u(12), borderRadius: u(6) },
        row: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(12),
          marginBottom: u(16),
        },
        rowImage: { width: u(56), height: u(56), borderRadius: u(12) },
        rowTextBlock: { flex: 1, gap: u(8) },
        rowLine: { width: '70%', height: u(12), borderRadius: u(6) },
        rowLineShort: { width: '40%', height: u(10), borderRadius: u(5) },
      }),
    [insets.bottom, insets.top, padX, u],
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      scrollEnabled={false}
    >
      <Animated.View style={{ opacity: pulse }}>
        <View style={[styles.block, styles.titleBar]} />
        <View style={[styles.block, styles.subtitleBar]} />
        <View style={[styles.block, styles.banner]} />

        <View style={styles.chipsRow}>
          {[0, 1, 2, 3].map((chip) => (
            <View key={chip} style={[styles.block, styles.chip]} />
          ))}
        </View>

        <View style={styles.cardsRow}>
          {SKELETON_CARDS.map((card) => (
            <View key={card} style={styles.card}>
              <View style={[styles.block, styles.cardImage]} />
              <View style={[styles.block, styles.cardLine]} />
              <View style={[styles.block, styles.cardLineShort]} />
            </View>
          ))}
        </View>

        {SKELETON_ROWS.map((row) => (
          <View key={row} style={styles.row}>
            <View style={[styles.block, styles.rowImage]} />
            <View style={styles.rowTextBlock}>
              <View style={[styles.block, styles.rowLine]} />
              <View style={[styles.block, styles.rowLineShort]} />
            </View>
          </View>
        ))}
      </Animated.View>
    </ScrollView>
  );
}
