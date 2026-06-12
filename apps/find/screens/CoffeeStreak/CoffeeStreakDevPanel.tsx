/**
 * Tiny dev-only navigator for jumping into the three Coffee Streak
 * mock scenarios. Renders as a single card with three buttons; only
 * mounted when EXPO_PUBLIC_USE_MOCK_STREAK is enabled.
 *
 * The buttons navigate using the same route names the rest of the app
 * uses, so this is purely an entry point — no business logic lives here.
 */

import React from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_FONT } from '@/theme/fonts';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';

import { MOCK_STREAK_STORE_IDS } from '../../services/streakServiceMock';

type NavProp = NativeStackNavigationProp<Record<string, object | undefined>>;

interface Scenario {
  id: string;
  storeId: string;
  storeName: string;
  emoji: string;
  title: string;
  subtitle: string;
  accent: string;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'active',
    storeId: MOCK_STREAK_STORE_IDS.active,
    storeName: 'Brew & Beans',
    emoji: '☕',
    title: 'Active streak — day 3 of 7',
    subtitle:
      'Hero says "Day 4 is ready". Stats show 3 / 5 / 0. History shows a mix of counted + rejected scans.',
    accent: '#fe5200',
  },
  {
    id: 'completed',
    storeId: MOCK_STREAK_STORE_IDS.completed,
    storeName: 'Latte Loft',
    emoji: '🏆',
    title: 'Completed — reward ready',
    subtitle:
      'Reward-ready card with code COFFEE-FREE-7K2P. Scan button disabled. History shows 7-day full streak with one rejected scan.',
    accent: '#16A34A',
  },
  {
    id: 'non-partner',
    storeId: MOCK_STREAK_STORE_IDS.nonPartner,
    storeName: 'Quick Mart',
    emoji: '🚫',
    title: 'Non-partner store',
    subtitle:
      'Renders the empty-state card with "Browse streak partners" CTA. No hero, journey, or history.',
    accent: '#666666',
  },
];

export default function CoffeeStreakDevPanel() {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { u, sx, screenWidth } = useFigmaScale();

  const handleBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
  };

  const openStreak = (scenario: Scenario) => {
    navigation.navigate('coffee-streak', {
      storeId: scenario.storeId,
      storeName: scenario.storeName,
    });
  };

  const openScan = (scenario: Scenario) => {
    navigation.navigate('scan-receipt', {
      storeId: scenario.storeId,
      storeName: scenario.storeName,
    });
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(470) + insets.top}
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0, opacity: 0.5 }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + u(12), paddingBottom: insets.bottom + u(40) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <SettingsBackButton u={u} onPress={handleBack} />
        </View>

        <View style={styles.headerBlock}>
          <Text style={styles.devBadge}>DEV ONLY</Text>
          <Text style={styles.title}>Coffee Streak mock scenarios</Text>
          <Text style={styles.subtitle}>
            Visible because EXPO_PUBLIC_USE_MOCK_STREAK is on. Tap a scenario to
            jump straight into the Fyngo UI for that state.
          </Text>
        </View>

        {SCENARIOS.map((scenario) => (
          <View key={scenario.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: `${scenario.accent}1A` },
                ]}
              >
                <Text style={styles.iconEmoji}>{scenario.emoji}</Text>
              </View>
              <View style={styles.cardHeading}>
                <Text style={styles.cardTitle}>{scenario.title}</Text>
                <Text style={styles.cardSubtitle}>{scenario.subtitle}</Text>
                <Text style={styles.storeId}>storeId = {scenario.storeId}</Text>
              </View>
            </View>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${scenario.title} streak`}
                onPress={() => openStreak(scenario)}
                style={[styles.primaryBtn, { backgroundColor: scenario.accent }]}
              >
                <Text style={styles.primaryBtnLabel}>Open Streak screen</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${scenario.title} scan receipt`}
                onPress={() => openScan(scenario)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnLabel}>Open Scan Receipt</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
  scroll: { paddingHorizontal: 20 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerBlock: { marginBottom: 24 },
  devBadge: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 11,
    color: '#fe5200',
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 24,
    lineHeight: 30,
    color: '#101010',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 14,
    lineHeight: 20,
    color: '#444',
    opacity: 0.85,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f0e2d8',
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconEmoji: { fontSize: 22 },
  cardHeading: { flex: 1 },
  cardTitle: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: '#101010',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    fontSize: 13,
    lineHeight: 18,
    color: '#444',
    marginBottom: 6,
  },
  storeId: {
    fontFamily: 'Courier',
    fontSize: 11,
    color: '#888',
  },
  actions: { flexDirection: 'row', gap: 8 },
  primaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnLabel: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 14,
    color: '#ffffff',
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fe5200',
    backgroundColor: 'rgba(254, 82, 0, 0.06)',
  },
  secondaryBtnLabel: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 14,
    color: '#fe5200',
  },
});
