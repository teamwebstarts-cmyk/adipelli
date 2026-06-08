import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  REWARDS_ICONS,
  REWARDS_IMAGES,
  REWARDS_SHARED_LAYOUT,
} from './rewardsSharedAssets';
import { RewardsScanReceiptBanner } from './rewardsSharedFigmaUi';

type ScaleProps = { u: (n: number) => number };

export function RewardsTaskModalContent({
  u,
  onScanPress,
}: ScaleProps & { onScanPress: () => void }) {
  const BadgeIcon = REWARDS_ICONS.offersBadge;
  const CalendarIcon = REWARDS_ICONS.calendar;
  const L = REWARDS_SHARED_LAYOUT;

  return (
    <View style={styles.root}>
      <View style={[styles.handleWrap, { paddingTop: u(12) }]}>
        <View
          style={[
            styles.handle,
            { width: u(60), height: u(5), borderRadius: u(100) },
          ]}
        />
      </View>

      <View style={[styles.headerRow, { paddingHorizontal: u(22), paddingTop: u(8) }]}>
        <View
          style={[
            styles.taskIconWrap,
            {
              width: u(60),
              height: u(60),
              borderRadius: u(15),
            },
          ]}
        >
          <BadgeIcon width={u(32)} height={u(32)} />
        </View>
        <Text style={[styles.taskTitle, { fontSize: u(24), lineHeight: u(35), marginLeft: u(12) }]}>
          Task
        </Text>
      </View>

      <LinearGradient
        colors={['#ffffff', '#fff7f2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.infoCard,
          {
            marginHorizontal: u(22),
            marginTop: u(16),
            borderRadius: u(15),
            paddingHorizontal: u(18),
            paddingVertical: u(16),
          },
        ]}
      >
        <Text style={[styles.infoTitle, { fontSize: u(16), lineHeight: u(22) }]}>Task Info</Text>
        <Text style={[styles.infoBody, { fontSize: u(14), lineHeight: u(22), marginTop: u(10) }]}>
          Scan receipts from eligible stores. Reach the task goal to get the reward. We add the
          reward when you finish.
        </Text>
      </LinearGradient>

      <LinearGradient
        colors={['#ffffff', '#fff7f2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.expiresCard,
          {
            marginHorizontal: u(22),
            marginTop: u(12),
            borderRadius: u(15),
            paddingHorizontal: u(14),
            paddingVertical: u(14),
          },
        ]}
      >
        <View
          style={[
            styles.iconTile,
            { width: u(45), height: u(45), borderRadius: u(10) },
          ]}
        >
          <CalendarIcon width={u(20)} height={u(22)} />
        </View>
        <View style={{ marginLeft: u(10) }}>
          <Text
            style={[
              styles.expiresLabel,
              { fontSize: u(14), letterSpacing: u(0.7) },
            ]}
          >
            Expires
          </Text>
          <Text style={[styles.expiresDate, { fontSize: u(16), lineHeight: u(20), marginTop: u(4) }]}>
            May 20, 2026
          </Text>
        </View>
      </LinearGradient>

      <View
        style={[
          styles.progressCard,
          {
            marginHorizontal: u(22),
            marginTop: u(12),
            borderRadius: u(15),
            paddingHorizontal: u(20),
            paddingVertical: u(18),
          },
        ]}
      >
        <View style={styles.progressHeader}>
          <Text style={[styles.progressTitle, { fontSize: u(16), lineHeight: u(22) }]}>
            Progress
          </Text>
          <Text style={[styles.progressValue, { fontSize: u(14), lineHeight: u(20) }]}>0/30</Text>
        </View>
        <View
          style={[
            styles.progressTrack,
            {
              marginTop: u(14),
              height: u(L.progressBarHeight),
              borderRadius: u(100),
            },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: '0%',
                height: u(L.progressBarHeight),
                borderRadius: u(100),
              },
            ]}
          />
        </View>
      </View>

      <View style={{ marginTop: u(18), paddingHorizontal: u(22) }}>
        <RewardsScanReceiptBanner u={u} onPress={onScanPress} />
      </View>

      <View style={[styles.homeIndicatorWrap, { paddingBottom: u(16), paddingTop: u(12) }]}>
        <View
          style={[
            styles.homeIndicator,
            { width: u(148), height: u(5.7), borderRadius: u(100) },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
  },
  handle: {
    backgroundColor: '#d9d9d9',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskIconWrap: {
    backgroundColor: 'rgba(254,82,0,0.11)',
    borderWidth: 1,
    borderColor: '#ffe4d7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#101010',
    textTransform: 'capitalize',
  },
  infoCard: {
    borderWidth: 1,
    borderColor: '#ffe4ce',
  },
  infoTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  infoBody: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
  },
  expiresCard: {
    borderWidth: 1,
    borderColor: '#ffe4ce',
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconTile: {
    backgroundColor: '#fff5ee',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiresLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#63270b',
    textTransform: 'uppercase',
  },
  expiresDate: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#0f0f0f',
  },
  progressCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255,206,183,0.6)',
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  progressValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000d11',
    textTransform: 'capitalize',
  },
  progressTrack: {
    backgroundColor: '#ffecdf',
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: '#fe5200',
  },
  homeIndicatorWrap: {
    alignItems: 'center',
  },
  homeIndicator: {
    backgroundColor: 'rgba(143,143,143,0.15)',
  },
});
