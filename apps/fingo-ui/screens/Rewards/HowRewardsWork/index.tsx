import React, { useCallback, useMemo } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import type { RewardsStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';

import { REWARDS_ICONS, REWARDS_SHARED_LAYOUT } from '../shared/rewardsSharedAssets';

type NavProp = NativeStackNavigationProp<RewardsStackParamList, 'HowRewardsWork'>;

type InfoSection = {
  id: string;
  icon: React.ComponentType<{ width?: number; height?: number }>;
  title: string;
  subtitle: string;
  label?: string;
  bullets: string[];
  accentLabel?: boolean;
  highlighted?: boolean;
};

const INFO_SECTIONS: InfoSection[] = [
  {
    id: 'tiers',
    icon: REWARDS_ICONS.tiersDoc,
    title: 'Your Tires',
    subtitle: 'The Perfect Fit for Your Drive',
    label: 'BALANCE',
    accentLabel: true,
    bullets: [
      'Bronze, Silver, and Gold have a cash back balance.',
      'We use your highest unlocked tier for scans. Older tiers show as done.',
    ],
  },
  {
    id: 'unlock',
    icon: REWARDS_ICONS.unlockTiers,
    title: 'Unlock Silver & Gold',
    subtitle: 'Upgrade Your Driving Experience',
    bullets: [],
  },
  {
    id: 'offers',
    icon: REWARDS_ICONS.offersTasks,
    title: 'Offers & Tasks',
    subtitle: 'Complete Tasks, Unlock Rewards',
    label: 'TASKS',
    accentLabel: true,
    bullets: [
      'Everyone sees the same offers.',
      'Scans and balance use your current tier.',
    ],
  },
];

const SILVER_BULLETS = [
  '$400 in reward scans this month (UTC).',
  'Your Bronze balance moves to Silver.',
];

const GOLD_BULLETS = [
  '$800 in reward scans this month (UTC).',
  'Lower balances roll into Gold.',
];

function InfoCard({
  u,
  section,
  children,
}: {
  u: (n: number) => number;
  section: InfoSection;
  children?: React.ReactNode;
}) {
  const Icon = section.icon;
  return (
    <View
      style={[
        infoStyles.infoCard,
        section.highlighted && infoStyles.infoCardHighlighted,
        {
          borderRadius: u(10),
          marginBottom: u(14),
        },
      ]}
    >
      <LinearGradient
        colors={['#ffffff', 'rgba(255, 233, 223, 0.6)']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          infoStyles.infoCardHeader,
          {
            borderTopLeftRadius: u(10),
            borderTopRightRadius: u(10),
            paddingHorizontal: u(16),
            paddingVertical: u(14),
          },
        ]}
      >
        <View
          style={[
            infoStyles.infoIconTile,
            { width: u(45), height: u(45), borderRadius: u(10) },
          ]}
        >
          <Icon width={u(22.99)} height={u(22.73)} />
        </View>
        <View style={{ flex: 1, marginLeft: u(10), minWidth: 0 }}>
          <Text style={[infoStyles.infoCardTitle, { fontSize: u(16), lineHeight: u(22) }]}>
            {section.title}
          </Text>
          <Text
            style={[
              infoStyles.infoCardSubtitle,
              { fontSize: u(14), lineHeight: u(20), marginTop: u(8) },
            ]}
          >
            {section.subtitle}
          </Text>
        </View>
      </LinearGradient>

      <View style={{ paddingHorizontal: u(18), paddingBottom: u(16), paddingTop: u(12) }}>
        {section.label ? (
          <Text
            style={[
              infoStyles.sectionLabel,
              {
                fontSize: u(14),
                letterSpacing: u(0.7),
                color: section.accentLabel ? '#973b0f' : '#3f3f3f',
                marginBottom: u(10),
              },
            ]}
          >
            {section.label}
          </Text>
        ) : null}

        {section.bullets.map((bullet) => (
          <View key={bullet} style={[infoStyles.bulletRow, { marginBottom: u(8) }]}>
            <View
              style={[
                infoStyles.bulletDot,
                { width: u(4), height: u(4), borderRadius: u(4), marginTop: u(8) },
              ]}
            />
            <Text style={[infoStyles.bulletText, { fontSize: u(14), lineHeight: u(19), flex: 1 }]}>
              {bullet}
            </Text>
          </View>
        ))}

        {children}
      </View>
    </View>
  );
}

export default function HowRewardsWorkScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = REWARDS_SHARED_LAYOUT;
  const OverviewIcon = REWARDS_ICONS.quickOverview;
  const CalendarIcon = REWARDS_ICONS.calendar;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        headerBlock: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
          marginBottom: u(16),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginTop: u(layout.titleGapAfterBackButton),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          opacity: 0.7,
          marginTop: u(4),
        },
        scrollContent: {
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(32),
        },
        overviewCard: {
          borderWidth: 1,
          borderColor: '#ffd6c3',
          borderRadius: u(10),
          paddingHorizontal: u(18),
          paddingVertical: u(16),
          marginBottom: u(14),
          overflow: 'hidden',
        },
        overviewTitle: {
          fontFamily: FIGMA_FONT.medium,
          color: '#c5521c',
          textTransform: 'uppercase',
          letterSpacing: u(0.7),
        },
        overviewBody: {
          fontFamily: FIGMA_FONT.regular,
          color: '#070606',
        },
        datesCard: {
          borderWidth: 1,
          borderColor: '#fe5200',
          borderRadius: u(10),
          paddingHorizontal: u(16),
          paddingVertical: u(14),
          marginTop: u(4),
          overflow: 'hidden',
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerBlock}>
          <SettingsBackButton u={u} onPress={handleBack} />
          <Text style={styles.title}>How Rewards work</Text>
          <Text style={styles.subtitle}>The, cash back & tasks</Text>
        </View>

        <LinearGradient
          colors={['rgba(255,255,255,0.6)', 'rgba(255,248,243,0.6)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.overviewCard}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <OverviewIcon width={u(28)} height={u(28)} />
            <View style={{ flex: 1, marginLeft: u(12) }}>
              <Text style={[styles.overviewTitle, { fontSize: u(14), lineHeight: u(18) }]}>
                Quick overview
              </Text>
              <Text
                style={[
                  styles.overviewBody,
                  { fontSize: u(14), lineHeight: u(19), marginTop: u(8) },
                ]}
              >
                Switch Bronze, Silver, or gold tabs to see each balance. scan receipts for cash
                back and complete tasks for extra rewards.
              </Text>
            </View>
          </View>
        </LinearGradient>

        <InfoCard u={u} section={INFO_SECTIONS[0]} />

        <InfoCard u={u} section={INFO_SECTIONS[1]}>
          <Text
            style={[
              infoStyles.sectionLabel,
              { fontSize: u(14), letterSpacing: u(0.7), color: '#3f3f3f', marginBottom: u(8) },
            ]}
          >
            Silver
          </Text>
          {SILVER_BULLETS.map((bullet) => (
            <View key={bullet} style={[infoStyles.bulletRow, { marginBottom: u(8) }]}>
              <View
                style={[
                  infoStyles.bulletDot,
                  { width: u(4), height: u(4), borderRadius: u(4), marginTop: u(8) },
                ]}
              />
              <Text style={[infoStyles.bulletText, { fontSize: u(14), lineHeight: u(19), flex: 1 }]}>
                {bullet}
              </Text>
            </View>
          ))}
          <Text
            style={[
              infoStyles.sectionLabel,
              {
                fontSize: u(14),
                letterSpacing: u(0.7),
                color: '#973b0f',
                marginTop: u(12),
                marginBottom: u(8),
              },
            ]}
          >
            Gold
          </Text>
          {GOLD_BULLETS.map((bullet) => (
            <View key={bullet} style={[infoStyles.bulletRow, { marginBottom: u(8) }]}>
              <View
                style={[
                  infoStyles.bulletDot,
                  { width: u(4), height: u(4), borderRadius: u(4), marginTop: u(8) },
                ]}
              />
              <Text style={[infoStyles.bulletText, { fontSize: u(14), lineHeight: u(19), flex: 1 }]}>
                {bullet}
              </Text>
            </View>
          ))}
        </InfoCard>

        <InfoCard u={u} section={INFO_SECTIONS[2]} />

        <LinearGradient
          colors={['#ffffff', 'rgba(255, 233, 223, 0.6)']}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.datesCard}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View
              style={[
                infoStyles.infoIconTile,
                { width: u(45), height: u(45), borderRadius: u(10) },
              ]}
            >
              <CalendarIcon width={u(20)} height={u(22)} />
            </View>
            <View style={{ flex: 1, marginLeft: u(10) }}>
              <Text
                style={[
                  infoStyles.sectionLabel,
                  { fontSize: u(14), letterSpacing: u(0.7), color: '#973b0f' },
                ]}
              >
                dates & time
              </Text>
              <Text
                style={[
                  infoStyles.bulletText,
                  { fontSize: u(14), lineHeight: u(20), marginTop: u(8), color: '#7b2902' },
                ]}
              >
                Monthly and daily rules use UTC, not your local time.
              </Text>
            </View>
          </View>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}

const infoStyles = StyleSheet.create({
  infoCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255,206,183,0.6)',
    overflow: 'hidden',
  },
  infoCardHighlighted: {
    borderColor: '#fe5200',
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,206,183,0.6)',
  },
  infoIconTile: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCardTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#191818',
    textTransform: 'capitalize',
  },
  infoCardSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#626262',
  },
  sectionLabel: {
    fontFamily: FIGMA_FONT.medium,
    textTransform: 'uppercase',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    backgroundColor: '#973b0f',
  },
  bulletText: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
  },
});
