import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';

import { REWARDS_SHARED_LAYOUT } from './rewardsSharedAssets';

type ScaleProps = { u: (n: number) => number };

export type RewardsFlowHeaderProps = ScaleProps & {
  insetsTop: number;
  title: string;
  subtitle: string;
  onBack?: () => void;
  /** Right-side header actions (coin badge, help, etc.). */
  right?: React.ReactNode;
  /** When false, renders a spacer matching the back button size. */
  showBack?: boolean;
  /** Extra space below subtitle before scroll content (default 16). */
  subtitleMarginBottom?: number;
};

/** Shared header layout for Rewards flow screens — matches Rewards & Offers positioning. */
export function RewardsFlowHeader({
  u,
  insetsTop,
  title,
  subtitle,
  onBack,
  right,
  showBack = true,
  subtitleMarginBottom = 16,
}: RewardsFlowHeaderProps) {
  const layout = REWARDS_SHARED_LAYOUT;

  return (
    <View style={[styles.block, { paddingHorizontal: u(layout.contentPadX), paddingTop: insetsTop + u(16) }]}>
      <View style={styles.topRow}>
        {showBack && onBack ? (
          <SettingsBackButton u={u} onPress={onBack} />
        ) : (
          <View style={[styles.sideSpacer, { width: u(35), height: u(35) }]} />
        )}
        <View style={styles.rightSlot}>{right ?? null}</View>
      </View>
      <Text
        style={[
          styles.title,
          {
            fontSize: u(layout.titleSize),
            lineHeight: u(layout.titleLineHeight),
            marginTop: u(layout.titleGapAfterBackButton),
          },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.subtitle,
          {
            fontSize: u(layout.subtitleSize),
            lineHeight: u(layout.subtitleLineHeight),
            marginTop: u(4),
            marginBottom: u(subtitleMarginBottom),
          },
        ]}
      >
        {subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {},
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideSpacer: {},
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    color: REWARDS_SHARED_LAYOUT.titleColor,
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: REWARDS_SHARED_LAYOUT.subtitleColor,
    opacity: 0.7,
  },
});
