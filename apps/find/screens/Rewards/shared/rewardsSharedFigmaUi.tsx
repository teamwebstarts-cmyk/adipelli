import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { FIGMA_FONT } from '@/theme/fonts';
import { ProductCardShadowShell } from '@/components/common';
import { FyngoCoinImage } from '@/components/common/FyngoCoinImage';

import {
  REWARDS_CARD_SHADOW,
  REWARDS_ICONS,
  REWARDS_IMAGES,
  REWARDS_SHARED_LAYOUT,
  type RewardTier,
} from './rewardsSharedAssets';

export { FyngoScanReceiptBanner, RewardsScanReceiptBanner } from '@/components/scan-receipt-banner';

type ScaleProps = { u: (n: number) => number };

export function RewardsCoinBadge({ u, amount }: ScaleProps & { amount?: string }) {
  const L = REWARDS_SHARED_LAYOUT;
  const displayAmount = amount != null && amount !== '' ? amount : '0';
  return (
    <View
      style={[
        styles.coinBadge,
        {
          height: u(L.coinBadgeHeight),
          minWidth: u(L.coinBadgeMinWidth),
          borderRadius: u(L.coinBadgeRadius),
          paddingHorizontal: u(8),
        },
      ]}
    >
      <FyngoCoinImage
        width={u(23.542)}
        height={u(24.659)}
        accessibilityLabel="Coin balance icon"
      />
      <Text
        style={[
          styles.coinAmount,
          { fontSize: u(13), marginLeft: u(4) },
        ]}
      >
        {displayAmount}
      </Text>
    </View>
  );
}

export function RewardsHelpButton({ u, onPress }: ScaleProps & { onPress: () => void }) {
  const HelpIcon = REWARDS_ICONS.help;
  const L = REWARDS_SHARED_LAYOUT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Help"
      style={[
        styles.helpButton,
        {
          width: u(L.helpButtonSize),
          height: u(L.helpButtonSize),
          borderRadius: u(20),
        },
      ]}
    >
      <HelpIcon width={u(10)} height={u(15)} />
    </Pressable>
  );
}

function TierCoinImage({
  u,
  tier,
}: ScaleProps & { tier: RewardTier }) {
  const source =
    tier === 'bronze'
      ? REWARDS_IMAGES.bronzeCoin
      : tier === 'silver'
        ? REWARDS_IMAGES.silverCoin
        : REWARDS_IMAGES.goldCoin;

  const size =
    tier === 'bronze'
      ? { width: Math.round(u(51.119)), height: Math.round(u(54.962)) }
      : tier === 'silver'
        ? { width: Math.round(u(52.38)), height: Math.round(u(55.274)) }
        : { width: Math.round(u(52.77)), height: Math.round(u(55.274)) };

  return (
    <Image
      source={source}
      style={size}
      resizeMode="contain"
      fadeDuration={0}
      accessibilityLabel={`${tier} tier coin`}
    />
  );
}

function TierStatusBadge({
  u,
  tier,
  unlocked,
}: ScaleProps & { tier: RewardTier; unlocked: boolean }) {
  const CheckIcon = REWARDS_ICONS.tierCheck;
  const LockSilver = REWARDS_ICONS.tierLockSilver;
  const LockGold = REWARDS_ICONS.tierLockGold;
  const badgeSize = u(15.456);

  if (unlocked) {
    return (
      <View
        style={[
          styles.tierBadgeBronze,
          {
            width: badgeSize,
            height: badgeSize,
            borderRadius: badgeSize / 2,
          },
        ]}
      >
        <CheckIcon width={u(6)} height={u(5)} />
      </View>
    );
  }

  const LockIcon = tier === 'silver' ? LockSilver : LockGold;
  return (
    <View style={styles.tierBadgeLockWrap}>
      <LockIcon width={badgeSize} height={badgeSize} />
    </View>
  );
}

export function RewardsTierJourneyCard({
  u,
  spendRemaining,
  nextTierLabel = 'Silver',
  bronzeToSilverProgress = 0.52,
  unlockSilver = false,
  unlockGold = false,
  onTierPress,
}: ScaleProps & {
  spendRemaining: string;
  nextTierLabel?: 'Silver' | 'Gold';
  bronzeToSilverProgress?: number;
  unlockSilver?: boolean;
  unlockGold?: boolean;
  onTierPress: (tier: RewardTier) => void;
}) {
  const L = REWARDS_SHARED_LAYOUT;
  const barFillWidth = Math.max(0, Math.min(1, bronzeToSilverProgress)) * L.tierBarWidth;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.cardRadius}
      style={{ width: u(L.contentWidth), alignSelf: 'center' }}
      contentStyle={[
        styles.card,
        {
          minHeight: u(L.tierCardHeight),
          borderWidth: L.cardBorderWidth,
          borderColor: L.cardBorderColor,
          paddingHorizontal: u(L.tierCardPadX),
          paddingTop: u(L.tierCardPadTop),
          paddingBottom: u(L.tierCardPadBottom),
        },
      ]}
    >
      <Text style={[styles.cardTitle, { fontSize: u(14), lineHeight: u(14) }]}>
        Your tier journey
      </Text>
      <Text
        style={[
          styles.cardSubtitle,
          { fontSize: u(12), lineHeight: u(12), marginTop: u(L.tierTitleToSubtitleGap) },
        ]}
      >
        <Text style={styles.cardSubtitleAccent}>{spendRemaining}</Text>
        {` more spend → ${nextTierLabel}`}
      </Text>

      <View style={[styles.tierTrack, { marginTop: u(L.tierSubtitleToTrackGap) }]}>
        <View style={[styles.tierProgressRow, { alignItems: 'center' }]}>
          <View style={[styles.tierCoinSlot, { width: u(L.tierCoinSlotWidth) }]}>
            <Pressable
              onPress={() => onTierPress('bronze')}
              accessibilityRole="button"
              accessibilityLabel="Bronze tier"
              style={styles.tierCoinPressable}
            >
              <TierCoinImage u={u} tier="bronze" />
              <View style={{ marginTop: u(-8) }}>
                <TierStatusBadge u={u} tier="bronze" unlocked />
              </View>
            </Pressable>
          </View>

          <View style={{ width: u(L.tierGapCoinToBar) }} />

          <View style={[styles.tierBarSlot, { width: u(L.tierBarWidth), marginTop: u(-14) }]}>
            <Text
              style={[
                styles.tierConnectorAmount,
                { fontSize: u(12), marginBottom: u(6), textAlign: 'center' },
              ]}
            >
              {spendRemaining}
            </Text>
            <View style={styles.tierLineBronzeSilver}>
              <View style={[styles.tierConnectorFill, { width: u(barFillWidth) }]} />
              <View style={[styles.tierConnectorTrack, { flex: 1 }]} />
            </View>
          </View>

          <View style={{ width: u(L.tierGapBarToCoin) }} />

          <View style={[styles.tierCoinSlot, { width: u(L.tierCoinSlotWidth) }]}>
            <Pressable
              onPress={() => onTierPress('silver')}
              accessibilityRole="button"
              accessibilityLabel={unlockSilver ? 'Silver tier unlocked' : 'Silver tier locked'}
              style={styles.tierCoinPressable}
            >
              <TierCoinImage u={u} tier="silver" />
              <View style={{ marginTop: u(-8) }}>
                <TierStatusBadge u={u} tier="silver" unlocked={unlockSilver} />
              </View>
            </Pressable>
          </View>

          <View style={{ width: u(L.tierGapCoinToDots) }} />

          <View style={[styles.tierDotsSlot, { width: u(L.tierDotsWidth) }]}>
            <View style={[styles.tierDotsRow, { width: u(L.tierDotsWidth) }]}>
              {Array.from({ length: 9 }).map((_, index) => (
                <View
                  key={`dot-${index}`}
                  style={[
                    styles.tierDot,
                    { width: u(4), height: u(4) },
                  ]}
                />
              ))}
            </View>
          </View>

          <View style={{ width: u(L.tierGapDotsToCoin) }} />

          <View style={[styles.tierCoinSlot, { width: u(L.tierCoinSlotWidth) }]}>
            <Pressable
              onPress={() => onTierPress('gold')}
              accessibilityRole="button"
              accessibilityLabel={unlockGold ? 'Gold tier unlocked' : 'Gold tier locked'}
              style={styles.tierCoinPressable}
            >
              <TierCoinImage u={u} tier="gold" />
              <View style={{ marginTop: u(-8) }}>
                <TierStatusBadge u={u} tier="gold" unlocked={unlockGold} />
              </View>
            </Pressable>
          </View>
        </View>

        <View style={[styles.tierLabelsRow, { marginTop: u(L.tierCoinsToLabelsGap) }]}>
          <View style={[styles.tierCoinSlot, { width: u(L.tierCoinSlotWidth) }]}>
            <Text
              style={[
                styles.tierLabel,
                {
                  fontSize: u(L.tierLabelSize),
                  lineHeight: u(L.tierLabelLineHeight),
                  flexShrink: 0,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              Bronze
            </Text>
          </View>
          <View style={{ width: u(L.tierGapCoinToBar) }} />
          <View style={{ width: u(L.tierBarWidth) }} />
          <View style={{ width: u(L.tierGapBarToCoin) }} />
          <View style={[styles.tierCoinSlot, { width: u(L.tierCoinSlotWidth) }]}>
            <Text
              style={[
                styles.tierLabel,
                { fontSize: u(L.tierLabelSize), lineHeight: u(L.tierLabelLineHeight), textAlign: 'center' },
              ]}
              numberOfLines={1}
            >
              Silver
            </Text>
          </View>
          <View style={{ width: u(L.tierGapCoinToDots) }} />
          <View style={{ width: u(L.tierDotsWidth) }} />
          <View style={{ width: u(L.tierGapDotsToCoin) }} />
          <View style={[styles.tierCoinSlot, { width: u(L.tierCoinSlotWidth) }]}>
            <Text
              style={[
                styles.tierLabelGold,
                { fontSize: u(L.tierLabelSize), lineHeight: u(L.tierLabelLineHeight) },
              ]}
              numberOfLines={1}
            >
              Gold
            </Text>
          </View>
        </View>
      </View>
    </ProductCardShadowShell>
  );
}

export function RewardsSavedReceiptsLink({
  u,
  onPress,
}: ScaleProps & { onPress: () => void }) {
  const L = REWARDS_SHARED_LAYOUT;
  const Chevron = REWARDS_ICONS.chevron;
  const iconSize = u(L.savedReceiptsIconSize);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Saved receipts"
      style={({ pressed }) => [{ opacity: pressed ? 0.95 : 1 }, { width: u(L.contentWidth), alignSelf: 'center' }]}
    >
      <ProductCardShadowShell
        u={u}
        borderRadius={L.cardRadius}
        contentStyle={[
          styles.card,
          {
            height: u(L.savedReceiptsRowHeight),
            borderColor: L.cardBorderColor,
            borderWidth: L.cardBorderWidth,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: u(14),
          },
        ]}
      >
        <Image
          source={REWARDS_IMAGES.savedReceiptsIcon}
          style={{ width: iconSize, height: iconSize }}
          resizeMode="contain"
          accessibilityLabel="Saved receipts icon"
        />
        <View style={{ flex: 1, marginLeft: u(12), minWidth: 0, justifyContent: 'center' }}>
          <Text
            style={[
              styles.savedReceiptsTitle,
              { fontSize: u(14), lineHeight: u(18) },
            ]}
          >
            Saved Receipts
          </Text>
          <Text
            style={[
              styles.savedReceiptsSubtitle,
              {
                fontSize: u(12),
                lineHeight: u(16),
                marginTop: u(6),
              },
            ]}
          >
            Past scans
          </Text>
        </View>
        <Chevron width={u(8)} height={u(14)} />
      </ProductCardShadowShell>
    </Pressable>
  );
}

function TaskProgressRing({
  u,
  current,
  goal,
}: ScaleProps & { current: number; goal: number }) {
  const L = REWARDS_SHARED_LAYOUT;
  const size = u(L.taskProgressRingSize);
  const safeGoal = goal > 0 ? goal : 1;
  const percent = Math.min(1, Math.max(0, current / safeGoal));
  const cx = 33.5;
  const cy = 33.5;
  const outerRadius = 22;
  const strokeWidth = 6;
  const circumference = 2 * Math.PI * outerRadius;
  const dash = circumference * percent;
  const gap = circumference - dash;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityLabel={`Task progress ${current} of ${safeGoal}`}
    >
      <Svg
        width={size}
        height={size}
        viewBox="0 0 67 67"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <G rotation={-90} originX={cx} originY={cy}>
          <Circle
            cx={cx}
            cy={cy}
            r={outerRadius}
            stroke="#F3F3F3"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {percent > 0 ? (
            <Circle
              cx={cx}
              cy={cy}
              r={outerRadius}
              stroke="#FE5200"
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${gap}`}
            />
          ) : null}
        </G>
      </Svg>
      <Text
        style={[
          styles.progressRingText,
          {
            fontSize: u(11),
            lineHeight: u(14),
          },
        ]}
      >
        {`${current}/${safeGoal}`}
      </Text>
    </View>
  );
}

export type RewardsTaskRowData = {
  id: string;
  heading: string;
  body: string;
  amountLabel: string;
  current: number;
  goal: number;
  done: boolean;
  /** True when the task's expiresAt is in the past — UI renders an "Expired" pill. */
  expired?: boolean;
};

export function RewardsOffersTasksCard({
  u,
  tasks,
  openCount,
  loading,
  onTaskPress,
}: ScaleProps & {
  tasks: RewardsTaskRowData[];
  openCount: number;
  loading?: boolean;
  onTaskPress: (taskId: string) => void;
}) {
  const L = REWARDS_SHARED_LAYOUT;
  const BadgeIcon = REWARDS_ICONS.offersBadge;
  const BarcodeIcon = REWARDS_ICONS.taskBarcode;
  const ClockIcon = REWARDS_ICONS.activeClock;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.cardRadius}
      style={{ width: u(L.contentWidth), alignSelf: 'center' }}
      contentStyle={[
        styles.offersOuter,
        {
          borderColor: L.cardBorderColor,
          borderWidth: L.cardBorderWidth,
        },
      ]}
    >
      <LinearGradient
        colors={['#fff7f2', '#fff7f2']}
        style={[
          styles.offersHeader,
          {
            borderTopLeftRadius: u(L.cardRadius),
            borderTopRightRadius: u(L.cardRadius),
            paddingHorizontal: u(14),
            paddingTop: u(18),
            paddingBottom: u(16),
          },
        ]}
      >
        <View style={styles.offersHeaderRow}>
          <View style={[styles.offersBadgeWrap, { width: u(60), height: u(60) }]}>
            <BadgeIcon width={u(60)} height={u(60)} />
          </View>
          <View style={{ flex: 1, marginLeft: u(10), minWidth: 0 }}>
            <Text
              style={[
                styles.perksLabel,
                { fontSize: u(14), letterSpacing: u(0.7) },
              ]}
            >
              perks
            </Text>
            <Text
              style={[
                styles.offersTitle,
                { fontSize: u(22), lineHeight: u(33), marginTop: u(2) },
              ]}
            >
              Offer & Tasks
            </Text>
            <Text
              style={[
                styles.offersSubtitle,
                { fontSize: u(14), lineHeight: u(20), marginTop: u(4) },
              ]}
              numberOfLines={1}
            >
              Finish tasks for extra rewards
            </Text>
            {!loading && openCount > 0 ? (
              <View
                style={[
                  styles.openPill,
                  {
                    marginTop: u(10),
                    height: u(30),
                    borderRadius: u(7),
                    paddingHorizontal: u(10),
                    alignSelf: 'flex-start',
                  },
                ]}
              >
                <Text style={[styles.openPillText, { fontSize: u(12) }]}>
                  {openCount} Open
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </LinearGradient>

      {loading ? (
        <View style={{ padding: u(24), alignItems: 'center' }}>
          <Text style={[styles.taskBody, { fontSize: u(14) }]}>Loading offers…</Text>
        </View>
      ) : tasks.length === 0 ? (
        <View style={{ paddingHorizontal: u(14), paddingVertical: u(20) }}>
          <Text style={[styles.taskTitle, { fontSize: u(16) }]}>You are all set</Text>
          <Text style={[styles.taskBody, { fontSize: u(14), marginTop: u(6) }]}>
            New offers will show up when stores add them.
          </Text>
        </View>
      ) : (
        tasks.map((task, index) => (
          <Pressable
            key={task.id}
            onPress={() => onTaskPress(task.id)}
            accessibilityRole="button"
            accessibilityLabel={task.heading}
            style={[
              styles.taskRow,
              {
                paddingHorizontal: u(14),
                paddingVertical: u(14),
                alignItems: 'flex-end',
                borderTopWidth: index > 0 ? 1 : 0,
                borderTopColor: '#ffe6d5',
              },
            ]}
          >
            <View style={{ alignSelf: 'flex-start' }}>
              <BarcodeIcon width={u(45)} height={u(45)} />
            </View>

            <View style={{ flex: 1, marginLeft: u(10), minWidth: 0 }}>
              <Text
                style={[
                  styles.taskTitle,
                  { fontSize: u(16), lineHeight: u(24) },
                  task.done && { opacity: 0.65 },
                ]}
                numberOfLines={1}
              >
                {task.heading}
              </Text>
              <Text
                style={[
                  styles.taskBody,
                  { fontSize: u(14), lineHeight: u(20), marginTop: u(4) },
                ]}
                numberOfLines={2}
              >
                {task.body}
              </Text>
              <View style={[styles.taskTagsRow, { marginTop: u(10), gap: u(8) }]}>
                <View
                  style={[
                    styles.amountPill,
                    {
                      minWidth: u(L.taskAmountPillWidth),
                      height: u(L.taskAmountPillHeight),
                      borderRadius: u(7),
                      paddingHorizontal: u(8),
                    },
                  ]}
                >
                  <Text style={[styles.amountPillText, { fontSize: u(12) }]} numberOfLines={1}>
                    {task.amountLabel}
                  </Text>
                </View>
                {task.expired ? (
                  <View
                    style={[
                      styles.expiredPill,
                      {
                        height: u(30),
                        borderRadius: u(7),
                        paddingHorizontal: u(10),
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: u(4),
                      },
                    ]}
                    accessibilityLabel="Task expired"
                  >
                    <ClockIcon width={u(12)} height={u(12)} />
                    <Text style={[styles.expiredPillText, { fontSize: u(12) }]}>
                      Expired
                    </Text>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.activePill,
                      task.done && { backgroundColor: '#e8f5e9' },
                      {
                        height: u(30),
                        borderRadius: u(7),
                        paddingHorizontal: u(10),
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: u(4),
                      },
                    ]}
                  >
                    <ClockIcon width={u(12)} height={u(12)} />
                    <Text style={[styles.activePillText, { fontSize: u(12) }]}>
                      {task.done ? 'Done' : 'Active'}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <TaskProgressRing
              u={u}
              current={task.done ? task.goal : task.current}
              goal={task.goal > 0 ? task.goal : 1}
            />
          </Pressable>
        ))
      )}
    </ProductCardShadowShell>
  );
}

export function RewardsSpendSummaryCard({
  u,
  amount,
  showStar,
}: ScaleProps & { amount: string; showStar?: boolean }) {
  return (
    <View
      style={[
        styles.spendCard,
        {
          width: u(385),
          height: u(133),
          borderRadius: u(15),
          alignSelf: 'center',
          position: 'relative',
        },
      ]}
    >
      {showStar ? (
        <Svg
          width={u(189.71)}
          height={u(112.08)}
          viewBox="0 0 173 103"
          style={{
            position: 'absolute',
            top: u(-30),
            right: 0,
            opacity: 0.4,
          }}
        >
          <Path
            d="M89.347 -67.4658L109.778 -1.64183L178.694 -2.55129L122.406 37.2207L144.567 102.483L89.347 61.2391L34.1274 102.483L56.2886 37.2207L-0.000137329 -2.55129L68.9158 -1.64183L89.347 -67.4658Z"
            fill="#DD4700"
            fillOpacity={0.1}
          />
        </Svg>
      ) : null}
      <Text
        style={[
          styles.perksLabel,
          {
            position: 'absolute',
            left: u(19.52),
            top: u(12),
            fontSize: u(14),
            lineHeight: u(35),
            letterSpacing: u(14 * 0.05),
            fontFamily: FIGMA_FONT.medium,
            color: '#8c5021',
          },
        ]}
      >
        Reward Spend
      </Text>
      <Text
        style={[
          styles.spendAmount,
          {
            position: 'absolute',
            left: u(19.52),
            top: u(50),
            fontSize: u(35),
            lineHeight: u(35),
          },
        ]}
      >
        {amount}
      </Text>
      <Text
        style={[
          styles.spendCaption,
          {
            position: 'absolute',
            left: u(19.52),
            top: u(95),
            fontSize: u(16),
            lineHeight: u(24),
            opacity: 0.7,
            fontFamily: FIGMA_FONT.regular,
          },
        ]}
      >
        Total from scans saved here.
      </Text>
    </View>
  );
}

export function RewardsUnlockProgressCard({
  u,
  current,
  goal,
}: ScaleProps & { current: number; goal: number }) {
  const L = REWARDS_SHARED_LAYOUT;
  const ratio = Math.min(current / goal, 1);
  const currentLabel = `$${current.toFixed(2)}`;
  const goalLabel = `$${goal.toFixed(2)}`;

  return (
    <View
      style={[
        styles.unlockCard,
        {
          width: u(L.contentWidth),
          borderRadius: u(L.cardRadius),
          borderColor: '#ffc79a',
          paddingHorizontal: u(20),
          paddingTop: u(20),
          paddingBottom: u(18),
          alignSelf: 'center',
        },
      ]}
    >
      <Text style={[styles.cardTitle, { fontSize: u(16), lineHeight: u(22) }]}>
        Silver unlock progress
      </Text>
      <Text
        style={[
          styles.unlockBody,
          { fontSize: u(14), lineHeight: u(17), marginTop: u(12) },
        ]}
        numberOfLines={2}
      >
        This month Keep scanning receipts to unlock the next cashback tier.
      </Text>
      <View
        style={[
          styles.unlockStatsRow,
          { marginTop: u(18) },
        ]}
      >
        <Text style={[styles.unlockStatLabel, { fontSize: u(14) }]}>
          Monthly Spending
        </Text>
        <Text style={[styles.unlockStatValue, { fontSize: u(14) }]}>
          {`${currentLabel}/${goalLabel}`}
        </Text>
      </View>
      <View
        style={[
          styles.progressTrack,
          {
            marginTop: u(10),
            height: u(L.progressBarHeight),
            borderRadius: u(100),
          },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${ratio * 100}%`,
              height: u(L.progressBarHeight),
              borderRadius: u(100),
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  coinAmount: {
    fontFamily: FIGMA_FONT.medium,
    color: '#000000',
  },
  helpButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  card: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
  },
  cardTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  cardSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
  },
  cardSubtitleAccent: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ba4006',
  },
  tierTrack: {
    position: 'relative',
  },
  tierProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tierLabelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tierCoinSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierCoinPressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierBarSlot: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  tierDotsSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierBadgeBronze: {
    backgroundColor: '#d95d0b',
    borderWidth: 1,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierBadgeLockWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#8c8c8c',
    textAlign: 'center',
  },
  tierLabelGold: {
    fontFamily: FIGMA_FONT.medium,
    color: '#cd6f27',
    textAlign: 'center',
  },
  tierLineBronzeSilver: {
    width: '100%',
    flexDirection: 'row',
    height: 4,
    borderRadius: 100,
    overflow: 'hidden',
  },
  tierConnectorFill: {
    height: 4,
    borderRadius: 100,
    backgroundColor: '#d57121',
  },
  tierConnectorTrack: {
    height: 4,
    borderRadius: 100,
    backgroundColor: '#fddec6',
  },
  tierConnectorAmount: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ba4006',
    textAlign: 'center',
  },
  tierDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierDot: {
    borderRadius: 100,
    backgroundColor: '#d0d0d0',
  },
  savedReceiptsTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  savedReceiptsSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
  },
  offersBadgeWrap: {
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    overflow: 'visible',
  },
  iconTileWhite: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offersOuter: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
    overflow: 'hidden',
  },
  offersHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#ffecdf',
  },
  offersHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  perksLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#8c5021',
    textTransform: 'uppercase',
  },
  offersTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#03181d',
    textTransform: 'capitalize',
  },
  offersSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#282828',
  },
  openPill: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 0.5,
    borderColor: '#ffb478',
    justifyContent: 'center',
  },
  openPillText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#8e705a',
    textTransform: 'uppercase',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
  },
  taskTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#03181d',
    textTransform: 'capitalize',
  },
  taskBody: {
    fontFamily: FIGMA_FONT.regular,
    color: '#282828',
  },
  taskTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountPill: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 0.5,
    borderColor: '#ffb478',
    justifyContent: 'center',
    alignItems: 'center',
  },
  amountPillText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#b3632b',
    textTransform: 'uppercase',
  },
  activePill: {
    backgroundColor: 'rgba(4,193,41,0.08)',
    borderWidth: 0.5,
    borderColor: '#7ce490',
  },
  activePillText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#04c129',
    textTransform: 'uppercase',
  },
  expiredPill: {
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    borderWidth: 0.5,
    borderColor: '#CBD5E1',
  },
  expiredPillText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#64748B',
    textTransform: 'uppercase',
  },
  progressRingText: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  spendCard: {
    borderWidth: 1,
    borderColor: '#ffecdf',
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  spendStar: {
    position: 'absolute',
    opacity: 0.35,
  },
  spendAmount: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  spendCaption: {
    fontFamily: FIGMA_FONT.regular,
    color: '#020202',
  },
  unlockCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
  },
  unlockBody: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
  },
  unlockStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unlockStatLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#000000',
    textTransform: 'capitalize',
  },
  unlockStatValue: {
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
});
