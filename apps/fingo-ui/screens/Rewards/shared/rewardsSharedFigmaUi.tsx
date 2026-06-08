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
  REWARDS_CARD_SHADOW,
  REWARDS_ICONS,
  REWARDS_IMAGES,
  REWARDS_SHARED_LAYOUT,
  type RewardTier,
} from './rewardsSharedAssets';

type ScaleProps = { u: (n: number) => number };

export function RewardsCoinBadge({ u, amount }: ScaleProps & { amount: string }) {
  const L = REWARDS_SHARED_LAYOUT;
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
      <Image
        source={REWARDS_IMAGES.coin}
        style={{
          width: u(23.542),
          height: u(24.659),
        }}
        resizeMode="contain"
        accessibilityLabel="Coin balance icon"
      />
      <Text
        style={[
          styles.coinAmount,
          { fontSize: u(13), marginLeft: u(4) },
        ]}
      >
        {amount}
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

export function RewardsScanReceiptBanner({
  u,
  onPress,
}: ScaleProps & { onPress: () => void }) {
  const L = REWARDS_SHARED_LAYOUT;
  const ScanIcon = REWARDS_ICONS.scanReceipt;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Scan receipt"
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <View
        style={[
          styles.scanBannerShadow,
          {
            height: u(L.scanBannerHeight),
            borderRadius: u(L.scanBannerRadius),
            backgroundColor: L.scanBannerColor,
          },
        ]}
      >
        <View style={[styles.scanBannerLeft, { paddingLeft: u(16) }]}>
          <ScanIcon width={u(39)} height={u(35)} />
          <Text
            style={[
              styles.scanBannerTitle,
              {
                fontSize: u(18),
                lineHeight: u(23),
                marginLeft: u(10),
              },
            ]}
          >
            Scan Receipt
          </Text>
        </View>

        <View
          style={[
            styles.scanDivider,
            {
              left: u(L.scanDividerLeft),
              top: u(26.16),
              height: u(20.314),
            },
          ]}
        />

        <View
          style={[
            styles.coinsPill,
            {
              left: u(L.scanCoinsPillLeft),
              top: u(22.83),
              width: u(L.scanCoinsPillWidth),
              height: u(L.scanCoinsPillHeight),
              borderRadius: u(100),
              paddingHorizontal: u(8),
            },
          ]}
        >
          <Image
            source={REWARDS_IMAGES.coinSmall}
            style={{ width: u(11.662), height: u(12.215) }}
            resizeMode="contain"
          />
          <Text
            style={[
              styles.coinsPillText,
              { fontSize: u(12), marginLeft: u(4) },
            ]}
          >
            +Coins
          </Text>
        </View>
      </View>

      <Image
        source={REWARDS_IMAGES.foxTail}
        style={{
          position: 'absolute',
          width: u(L.scanFoxTailWidth),
          height: u(L.scanFoxTailHeight),
          left: u(L.scanFoxTailLeft),
          top: u(L.scanFoxTailTop),
        }}
        resizeMode="contain"
        accessibilityLabel="Fox mascot tail"
      />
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
      ? { width: u(51.119), height: u(54.962) }
      : tier === 'silver'
        ? { width: u(52.38), height: u(55.274) }
        : { width: u(52.77), height: u(55.274) };

  return (
    <Image
      source={source}
      style={size}
      resizeMode="contain"
      accessibilityLabel={`${tier} tier coin`}
    />
  );
}

function TierStatusBadge({
  u,
  tier,
}: ScaleProps & { tier: RewardTier }) {
  const CheckIcon = REWARDS_ICONS.tierCheck;
  const LockSilver = REWARDS_ICONS.tierLockSilver;
  const LockGold = REWARDS_ICONS.tierLockGold;
  const badgeSize = u(15.456);

  if (tier === 'bronze') {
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
  onTierPress,
}: ScaleProps & {
  spendRemaining: string;
  onTierPress: (tier: RewardTier) => void;
}) {
  const L = REWARDS_SHARED_LAYOUT;

  return (
    <View
      style={[
        styles.card,
        REWARDS_CARD_SHADOW,
        {
          width: u(L.contentWidth),
          borderRadius: u(L.cardRadius),
          borderColor: L.cardBorderColor,
          paddingHorizontal: u(20),
          paddingTop: u(24),
          paddingBottom: u(20),
          alignSelf: 'center',
        },
      ]}
    >
      <Text style={[styles.cardTitle, { fontSize: u(14), lineHeight: u(18) }]}>
        Your tier journey
      </Text>
      <Text style={[styles.cardSubtitle, { fontSize: u(12), marginTop: u(10) }]}>
        <Text style={styles.cardSubtitleAccent}>{spendRemaining}</Text>
        {' more spend → Silver'}
      </Text>

      <View style={[styles.tierTrack, { marginTop: u(24) }]}>
        <View style={[styles.tierProgressRow, { alignItems: 'center' }]}>
          <View style={styles.tierCoinSlot}>
            <Pressable
              onPress={() => onTierPress('bronze')}
              accessibilityRole="button"
              accessibilityLabel="Bronze tier"
              style={styles.tierCoinPressable}
            >
              <TierCoinImage u={u} tier="bronze" />
              <View style={{ marginTop: u(-8) }}>
                <TierStatusBadge u={u} tier="bronze" />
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
              <View style={[styles.tierConnectorFill, { width: u(37.187) }]} />
              <View style={[styles.tierConnectorTrack, { flex: 1 }]} />
            </View>
          </View>

          <View style={{ width: u(L.tierGapBarToCoin) }} />

          <View style={styles.tierCoinSlot}>
            <Pressable
              onPress={() => onTierPress('silver')}
              accessibilityRole="button"
              accessibilityLabel="Silver tier locked"
              style={styles.tierCoinPressable}
            >
              <TierCoinImage u={u} tier="silver" />
              <View style={{ marginTop: u(-8) }}>
                <TierStatusBadge u={u} tier="silver" />
              </View>
            </Pressable>
          </View>

          <View style={{ width: u(L.tierGapCoinToDots) }} />

          <View style={styles.tierDotsSlot}>
            <View style={styles.tierDotsRow}>
              {Array.from({ length: 11 }).map((_, index) => (
                <View
                  key={`dot-${index}`}
                  style={[
                    styles.tierDot,
                    { width: u(4), height: u(4), marginHorizontal: u(2) },
                  ]}
                />
              ))}
            </View>
          </View>

          <View style={{ width: u(L.tierGapDotsToCoin) }} />

          <View style={styles.tierCoinSlot}>
            <Pressable
              onPress={() => onTierPress('gold')}
              accessibilityRole="button"
              accessibilityLabel="Gold tier locked"
              style={styles.tierCoinPressable}
            >
              <TierCoinImage u={u} tier="gold" />
              <View style={{ marginTop: u(-8) }}>
                <TierStatusBadge u={u} tier="gold" />
              </View>
            </Pressable>
          </View>
        </View>

        <View style={[styles.tierLabelsRow, { marginTop: u(10) }]}>
          <View style={styles.tierCoinSlot}>
            <Text style={[styles.tierLabel, { fontSize: u(16) }]}>Bronze</Text>
          </View>
          <View style={{ width: u(L.tierGapCoinToBar) }} />
          <View style={{ width: u(L.tierBarWidth) }} />
          <View style={{ width: u(L.tierGapBarToCoin) }} />
          <View style={styles.tierCoinSlot}>
            <Text style={[styles.tierLabel, { fontSize: u(16) }]}>Silver</Text>
          </View>
          <View style={{ width: u(L.tierGapCoinToDots) }} />
          <View style={styles.tierDotsSlot} />
          <View style={{ width: u(L.tierGapDotsToCoin) }} />
          <View style={styles.tierCoinSlot}>
            <Text style={[styles.tierLabelGold, { fontSize: u(16) }]}>Gold</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export function RewardsSavedReceiptsLink({
  u,
  onPress,
}: ScaleProps & { onPress: () => void }) {
  const L = REWARDS_SHARED_LAYOUT;
  const Icon = REWARDS_ICONS.savedReceipts;
  const Chevron = REWARDS_ICONS.chevron;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Saved receipts"
      style={[
        styles.card,
        REWARDS_CARD_SHADOW,
        {
          width: u(L.contentWidth),
          height: u(L.savedReceiptsRowHeight),
          borderRadius: u(L.cardRadius),
          borderColor: L.cardBorderColor,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: u(14),
          alignSelf: 'center',
        },
      ]}
    >
      <Icon width={u(45)} height={u(45)} />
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
    </Pressable>
  );
}

function TaskProgressRing({
  u,
  current,
  goal,
}: ScaleProps & { current: number; goal: number }) {
  const L = REWARDS_SHARED_LAYOUT;
  const ProgressIcon = REWARDS_ICONS.taskProgressRing;
  const size = u(L.taskProgressRingSize);

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ProgressIcon width={size} height={size} />
      <Text
        style={[
          styles.progressRingText,
          {
            fontSize: u(11),
            lineHeight: u(14),
            position: 'absolute',
          },
        ]}
      >
        {`${current}/${goal}`}
      </Text>
    </View>
  );
}

export function RewardsOffersTasksCard({
  u,
  onTaskPress,
}: ScaleProps & { onTaskPress: () => void }) {
  const L = REWARDS_SHARED_LAYOUT;
  const BadgeIcon = REWARDS_ICONS.offersBadge;
  const BarcodeIcon = REWARDS_ICONS.taskBarcode;
  const ClockIcon = REWARDS_ICONS.activeClock;

  return (
    <View
      style={[
        styles.offersOuter,
        REWARDS_CARD_SHADOW,
        {
          width: u(L.contentWidth),
          borderRadius: u(L.cardRadius),
          borderColor: L.cardBorderColor,
          alignSelf: 'center',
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
              <Text style={[styles.openPillText, { fontSize: u(12) }]}>1 Open</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <Pressable
        onPress={onTaskPress}
        accessibilityRole="button"
        accessibilityLabel="Spent $30 for partner stores task"
        style={[
          styles.taskRow,
          {
            paddingHorizontal: u(14),
            paddingVertical: u(14),
          },
        ]}
      >
        <BarcodeIcon width={u(45)} height={u(45)} />

        <View style={{ flex: 1, marginLeft: u(10), minWidth: 0 }}>
          <Text
            style={[
              styles.taskTitle,
              { fontSize: u(16), lineHeight: u(24) },
            ]}
            numberOfLines={1}
          >
            Spent $30 for Partner Stores
          </Text>
          <Text
            style={[
              styles.taskBody,
              { fontSize: u(14), lineHeight: u(20), marginTop: u(4) },
            ]}
            numberOfLines={2}
          >
            Shop for $30 or more and get $3 back in your wallet.
          </Text>
          <View style={[styles.taskTagsRow, { marginTop: u(10), gap: u(8) }]}>
            <View
              style={[
                styles.amountPill,
                {
                  width: u(L.taskAmountPillWidth),
                  height: u(L.taskAmountPillHeight),
                  borderRadius: u(7),
                },
              ]}
            >
              <Text style={[styles.amountPillText, { fontSize: u(12) }]}>$30</Text>
            </View>
            <View
              style={[
                styles.activePill,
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
              <Text style={[styles.activePillText, { fontSize: u(12) }]}>Active</Text>
            </View>
          </View>
        </View>

        <TaskProgressRing u={u} current={0} goal={30} />
      </Pressable>
    </View>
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
          width: u(REWARDS_SHARED_LAYOUT.contentWidth),
          borderRadius: u(15),
          paddingHorizontal: u(20),
          paddingTop: u(18),
          paddingBottom: u(16),
          alignSelf: 'center',
        },
      ]}
    >
      {showStar ? (
        <Image
          source={REWARDS_IMAGES.rewardSpendStar}
          style={[
            styles.spendStar,
            { width: u(120), height: u(112), right: u(0), top: u(0) },
          ]}
          resizeMode="contain"
          accessibilityLabel="Reward spend decoration"
        />
      ) : null}
      <Text
        style={[
          styles.perksLabel,
          { fontSize: u(14), letterSpacing: u(0.7) },
        ]}
      >
        REWARD SPEND
      </Text>
      <Text
        style={[
          styles.spendAmount,
          { fontSize: u(35), lineHeight: u(35), marginTop: u(12) },
        ]}
      >
        {amount}
      </Text>
      <Text
        style={[
          styles.spendCaption,
          { fontSize: u(16), lineHeight: u(24), marginTop: u(8), opacity: 0.7 },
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
      <Text style={[styles.cardTitle, { fontSize: u(16), lineHeight: u(10) }]}>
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
  scanBannerShadow: {
    overflow: 'hidden',
    position: 'relative',
  },
  scanBannerLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  scanDivider: {
    position: 'absolute',
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  coinsPill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  foxTailClip: {
    position: 'absolute',
    overflow: 'hidden',
  },
  scanBannerTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  coinsPillText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#a13a09',
    textTransform: 'capitalize',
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
    alignItems: 'flex-end',
  },
  tierBadgesRow: {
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
    justifyContent: 'center',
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
