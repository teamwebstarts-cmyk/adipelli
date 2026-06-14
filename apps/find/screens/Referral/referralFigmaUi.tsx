import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import type { ReferralRecord } from '@/services/referral';
import { REFERRAL_HISTORY_ICONS, REFERRAL_HISTORY_IMAGES } from '@/screens/ReferralHistory/referralHistoryScreenAssets';

import {
  REFERRAL_COPY,
  REFERRAL_FAQ_ITEMS,
  REFERRAL_ICONS,
  REFERRAL_IMAGES,
  REFERRAL_LAYOUT,
  REFERRAL_STEPS,
  type ReferralFaqItem,
} from './referralScreenAssets';

type ScaleProps = { u: (n: number) => number };

const STEP_ICON_MAP = {
  stepFriend: REFERRAL_ICONS.stepFriend,
  stepScan: REFERRAL_ICONS.stepScan,
  stepReward: REFERRAL_ICONS.stepReward,
} as const;

// ─── Card Shell ─────────────────────────────────────────────────────────────

function ReferralCardShell({
  u,
  width,
  children,
}: ScaleProps & {
  width: number;
  children: React.ReactNode;
}) {
  const L = REFERRAL_LAYOUT;
  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.cardRadius}
      style={{
        width: u(width),
        marginBottom: u(16),
        alignSelf: 'center',
      }}
      contentStyle={{
        borderWidth: 1,
        borderColor: L.cardBorderColor,
        backgroundColor: '#FFFFFF',
      }}
    >
      {children}
    </ProductCardShadowShell>
  );
}

// ─── Card Header ────────────────────────────────────────────────────────────

function ReferralCardHeader({
  u,
  Icon,
  title,
  subtitle,
  trailing,
}: ScaleProps & {
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  title: string;
  subtitle: string;
  trailing?: React.ReactNode;
}) {
  const L = REFERRAL_LAYOUT;
  return (
    <>
      <LinearGradient
        colors={['#FFFFFF', 'rgba(255, 233, 223, 0.6)']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          styles.cardHeader,
          {
            height: u(L.cardHeaderHeight),
            borderTopLeftRadius: u(L.cardRadius),
            borderTopRightRadius: u(L.cardRadius),
            borderColor: L.cardBorderColor,
          },
        ]}
      >
        <View
          style={[
            styles.cardIconTile,
            {
              width: u(L.cardIconTileSize),
              height: u(L.cardIconTileSize),
              borderRadius: u(L.cardRadius),
            },
          ]}
        >
          <Icon width={u(L.cardIconTileSize)} height={u(L.cardIconTileSize)} />
        </View>
        <View style={styles.cardHeaderText}>
          <Text
            style={[
              styles.cardHeaderTitle,
              { fontSize: u(L.sectionTitleSize), lineHeight: u(20) },
            ]}
          >
            {title}
          </Text>
          <Text
            style={[
              styles.cardHeaderSubtitle,
              {
                fontSize: u(L.sectionSubtitleSize),
                lineHeight: u(18),
                marginTop: u(8),
              },
            ]}
          >
            {subtitle}
          </Text>
        </View>
        {trailing}
      </LinearGradient>
      <View
        style={[
          styles.cardDivider,
          {
            height: StyleSheet.hairlineWidth,
            backgroundColor: L.dividerColor,
            marginHorizontal: u(1),
          },
        ]}
      />
    </>
  );
}

// ─── Coin Badge ─────────────────────────────────────────────────────────────

export function ReferralCoinBadge({ u, amount }: ScaleProps & { amount: string }) {
  const L = REFERRAL_LAYOUT;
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
        source={REFERRAL_IMAGES.coin}
        style={{
          width: u(L.coinIconWidth),
          height: u(L.coinIconHeight),
        }}
        resizeMode="contain"
        accessibilityLabel="Reward coins"
      />
      <Text
        style={[
          styles.coinAmount,
          { fontSize: u(L.coinAmountSize), marginLeft: u(4) },
        ]}
      >
        {amount}
      </Text>
    </View>
  );
}

// ─── Banner ─────────────────────────────────────────────────────────────────

export function ReferralRewardsBanner({ u, rewardPerReferral }: ScaleProps & { rewardPerReferral?: number }) {
  const L = REFERRAL_LAYOUT;
  const copy = REFERRAL_COPY;
  // TODO: replace with real coin value once backend coin logic is implemented
  const reward = 0;
  void rewardPerReferral;
  void rewardPerReferral;

  return (
    <View
      style={[
        styles.bannerOuter,
        {
          width: u(L.contentWidth),
          height: u(L.bannerHeight),
          borderRadius: u(L.bannerRadius),
          borderColor: L.bannerBorderColor,
          marginBottom: u(24),
        },
      ]}
    >
      <LinearGradient
        colors={['#FFFFFF', '#FFE6D5']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={[
          StyleSheet.absoluteFillObject,
          { borderRadius: u(L.bannerRadius) },
        ]}
      />
      <View style={[styles.bannerContent, { paddingLeft: u(26), paddingTop: u(12) }]}>
        <Text
          style={[
            styles.bannerLabel,
            {
              fontSize: u(12),
              lineHeight: u(14),
              letterSpacing: u(0.6),
              marginBottom: u(8),
            },
          ]}
        >
          {copy.bannerLabel}
        </Text>
        <Text style={[styles.bannerTitle, { fontSize: u(21), lineHeight: u(24), width: u(210) }]}>
          {copy.bannerTitle}
          <Text style={styles.bannerTitleAccent}>{copy.bannerTitleAccent}</Text>
        </Text>
        <Text
          style={[
            styles.bannerDescription,
            {
              fontSize: u(10),
              lineHeight: u(13),
              marginTop: u(10),
              width: u(210),
            },
          ]}
        >
          {`You and your friend each get $${reward} when they complete their first scan.`}
        </Text>
      </View>
      <Image
        source={REFERRAL_IMAGES.bannerGift}
        style={[
          styles.bannerImage,
          {
            width: u(144),
            height: u(121.505),
            right: u(16),
            top: u(13),
          },
        ]}
        resizeMode="contain"
        accessibilityLabel="Referral rewards gift illustration"
      />
    </View>
  );
}

// ─── How it Works ────────────────────────────────────────────────────────────

export function ReferralHowItWorks({ u }: ScaleProps) {
  const L = REFERRAL_LAYOUT;
  const copy = REFERRAL_COPY;

  return (
    <View style={{ marginBottom: u(24) }}>
      <Text
        style={[
          styles.sectionTitle,
          { fontSize: u(16), lineHeight: u(20), marginBottom: u(4) },
        ]}
      >
        {copy.howItWorksTitle}
      </Text>
      <Text
        style={[
          styles.sectionSubtitle,
          { fontSize: u(12), lineHeight: u(14), marginBottom: u(20) },
        ]}
      >
        {copy.howItWorksSubtitle}
      </Text>

      <View style={styles.stepsRow}>
        <View
          style={[
            styles.stepConnector,
            {
              top: u(23),
              left: u(80),
              right: u(80),
              height: u(L.stepConnectorHeight),
              backgroundColor: L.stepConnectorColor,
              borderRadius: u(100),
            },
          ]}
        />
        {REFERRAL_STEPS.map((step) => {
          const StepIcon = STEP_ICON_MAP[step.icon];
          return (
            <View key={step.id} style={[styles.stepItem, { width: u(124) }]}>
              <StepIcon width={u(L.stepIconSize)} height={u(L.stepIconSize)} />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[
                  styles.stepTitle,
                  { fontSize: u(14), lineHeight: u(16), marginTop: u(14) },
                ]}
              >
                {step.title}
              </Text>
              {'subtitle' in step && step.subtitle ? (
                <Text
                  style={[
                    styles.stepSubtitle,
                    { fontSize: u(12), lineHeight: u(14), marginTop: u(4) },
                  ]}
                >
                  {step.subtitle}
                </Text>
              ) : null}
              {'subtitlePoints' in step && step.subtitlePoints ? (
                <View style={[styles.stepPointsRow, { marginTop: u(4) }]}>
                  <Text
                    style={[
                      styles.stepSubtitle,
                      { fontSize: u(12), lineHeight: u(14) },
                    ]}
                  >
                    {step.subtitlePrefix}{' '}
                  </Text>
                  <Image
                    source={REFERRAL_IMAGES.coin}
                    style={{ width: u(10), height: u(10) }}
                    resizeMode="contain"
                    accessibilityLabel="Coins"
                  />
                  <Text
                    style={[
                      styles.stepPointsValue,
                      { fontSize: u(12), lineHeight: u(14), marginLeft: u(2) },
                    ]}
                  >
                    {/* TODO: replace with real coin value once backend coin logic is implemented */}
                    {'0'}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── Referral Code Card ──────────────────────────────────────────────────────

export function ReferralCodeCard({
  u,
  code,
  onCopy,
  onShare,
}: ScaleProps & {
  code: string;
  onCopy: () => void;
  onShare: () => void;
}) {
  const L = REFERRAL_LAYOUT;
  const copy = REFERRAL_COPY;
  const CopyIcon = REFERRAL_ICONS.copy;
  const ShareArrow = REFERRAL_ICONS.shareArrow;

  return (
    <ReferralCardShell u={u} width={L.contentWidth}>
      <ReferralCardHeader
        u={u}
        Icon={REFERRAL_ICONS.referralCode}
        title={copy.referralCodeTitle}
        subtitle={copy.referralCodeSubtitle}
        trailing={
          <Pressable
            onPress={onCopy}
            accessibilityRole="button"
            accessibilityLabel="Copy referral code"
            hitSlop={8}
          >
            <CopyIcon width={u(22)} height={u(22)} />
          </Pressable>
        }
      />

      <View style={{ paddingHorizontal: u(16), paddingTop: u(16), paddingBottom: u(16) }}>
        <View
          style={[
            styles.codeBox,
            {
              height: u(L.codeBoxHeight),
              borderRadius: u(L.cardRadius),
              borderColor: L.codeBoxBorderColor,
              paddingHorizontal: u(16),
              paddingTop: u(20),
              paddingBottom: u(16),
            },
          ]}
        >
          <Text
            style={[
              styles.codeText,
              {
                fontSize: u(L.codeTextSize),
                letterSpacing: u(L.codeTextTracking),
                marginBottom: u(12),
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {code || '—'}
          </Text>
          <Text
            style={[
              styles.codeHint,
              {
                fontSize: u(14),
                lineHeight: u(20),
                maxWidth: u(280),
              },
            ]}
          >
            {copy.referralCodeHint}
          </Text>
        </View>

        <Pressable
          onPress={onShare}
          accessibilityRole="button"
          accessibilityLabel={copy.shareButton}
          style={{ marginTop: u(16) }}
        >
          <LinearGradient
            colors={['#000000', '#FE5200']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[
              styles.shareButton,
              {
                height: u(L.shareButtonHeight),
                borderRadius: u(L.shareButtonRadius),
              },
            ]}
          >
            <Text
              style={[
                styles.shareButtonText,
                {
                  fontSize: u(16),
                  lineHeight: u(23),
                  letterSpacing: u(1),
                },
              ]}
            >
              {copy.shareButton}
            </Text>
            <View style={{ marginLeft: u(8) }}>
              <ShareArrow width={u(21)} height={u(18)} />
            </View>
          </LinearGradient>
        </Pressable>
      </View>
    </ReferralCardShell>
  );
}

// ─── Recent Referrals Card ───────────────────────────────────────────────────

export function ReferralRecentCard({
  u,
  data = [],
  onViewAll,
}: ScaleProps & { data?: ReferralRecord[]; onViewAll?: () => void }) {
  const L = REFERRAL_LAYOUT;
  const copy = REFERRAL_COPY;
  const EmptyIcon = REFERRAL_ICONS.emptyReferral;
  const CheckIcon = REFERRAL_HISTORY_ICONS.stepCheckGreen;
  const AvatarImg = REFERRAL_HISTORY_IMAGES.avatar;

  const hasData = data && data.length > 0;
  const displayData = hasData ? data.slice(0, 2) : [];

  return (
    <ReferralCardShell u={u} width={L.contentWidth}>
      <ReferralCardHeader
        u={u}
        Icon={REFERRAL_ICONS.recentReferrals}
        title={copy.recentTitle}
        subtitle={copy.recentSubtitle}
        trailing={
          onViewAll && hasData ? (
            <Pressable
              onPress={onViewAll}
              accessibilityRole="button"
              accessibilityLabel="View all referrals"
              hitSlop={8}
            >
              <Text
                style={{
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(12),
                  lineHeight: u(16),
                  color: '#ff7f26',
                  textTransform: 'capitalize',
                }}
              >
                View all
              </Text>
            </Pressable>
          ) : null
        }
      />

      {!hasData ? (
        <View
          style={{
            alignItems: 'center',
            paddingHorizontal: u(24),
            paddingTop: u(24),
            paddingBottom: u(28),
          }}
        >
          <EmptyIcon width={u(L.emptyIconSize)} height={u(L.emptyIconSize)} />
          <Text
            style={[
              styles.emptyTitle,
              {
                fontSize: u(20),
                lineHeight: u(30),
                marginTop: u(16),
                maxWidth: u(303),
              },
            ]}
          >
            {copy.recentEmptyTitle}
          </Text>
          <Text
            style={[
              styles.emptyDescription,
              {
                fontSize: u(14),
                lineHeight: u(20),
                marginTop: u(8),
                maxWidth: u(303),
                opacity: 0.7,
              },
            ]}
          >
            {copy.recentEmptyDescription}
          </Text>
        </View>
      ) : (
        <View style={{ paddingHorizontal: u(16), paddingTop: u(16), paddingBottom: u(16) }}>
          {displayData.map((item) => {
            const nameDisplay = item.referredUserName || 'New User';
            const timeDisplay = formatTimeAgo(item.createdAt);
            // TODO: replace with real coin value once backend coin logic is implemented
            const amountDisplay = item.rewardCredited
              ? `+$0.00`
              : null;

            return (
              <View
                key={item._id}
                style={{
                  borderWidth: 1,
                  borderColor: '#ffecdf',
                  borderRadius: u(12),
                  backgroundColor: '#ffffff',
                  padding: u(12),
                  marginBottom: u(12),
                }}
              >
                {/* Top row: Avatar, Name, Time, Amount */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(8) }}>
                  <View
                    style={{
                      width: u(36),
                      height: u(36),
                      borderRadius: u(18),
                      overflow: 'hidden',
                      backgroundColor: '#eeeeee',
                    }}
                  >
                    <Image
                      source={AvatarImg}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="cover"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: u(10) }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: FIGMA_FONT.semibold,
                        fontSize: u(14),
                        color: '#000e12',
                      }}
                    >
                      {nameDisplay}
                    </Text>
                    <Text
                      style={{
                        fontFamily: FIGMA_FONT.regular,
                        fontSize: u(12),
                        color: '#020202',
                        opacity: 0.7,
                        marginTop: u(2),
                      }}
                    >
                      {timeDisplay}
                    </Text>
                  </View>
                  {amountDisplay ? (
                    <Text
                      style={{
                        fontFamily: FIGMA_FONT.medium,
                        fontSize: u(14),
                        color: '#04c129',
                      }}
                    >
                      {amountDisplay}
                    </Text>
                  ) : null}
                </View>

                {/* Divider */}
                <View style={{ height: 1, backgroundColor: '#ffecdf', marginVertical: u(6) }} />

                {/* Step progress row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: u(4) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(4) }}>
                    <CheckIcon width={u(12)} height={u(12)} />
                    <Text style={{ fontFamily: FIGMA_FONT.regular, fontSize: u(11), color: '#020202', opacity: 0.7 }}>
                      Signed Up
                    </Text>
                  </View>

                  <View
                    style={{
                      flex: 1,
                      height: 1,
                      backgroundColor: item.step2Complete ? '#04c129' : '#999999',
                      marginHorizontal: u(8),
                    }}
                  />

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(4) }}>
                    <CheckIcon width={u(12)} height={u(12)} />
                    <Text style={{ fontFamily: FIGMA_FONT.regular, fontSize: u(11), color: '#020202', opacity: 0.7 }}>
                      First Scan
                    </Text>
                  </View>

                  <View style={{ width: u(10) }} />

                  <View
                    style={{
                      backgroundColor: item.rewardCredited ? '#dbffe2' : item.step1Complete ? '#e3e4ff' : '#ffecdb',
                      borderRadius: u(100),
                      paddingHorizontal: u(10),
                      height: u(22),
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: FIGMA_FONT.medium,
                        fontSize: u(10),
                        color: item.rewardCredited ? '#006915' : item.step1Complete ? '#000bdf' : '#ff7f26',
                      }}
                    >
                      {item.rewardCredited ? 'Completed' : item.step1Complete ? 'In-progress' : 'Pending'}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}

          {data.length > 2 && onViewAll ? (
            <Pressable onPress={onViewAll} style={{ alignSelf: 'center', marginTop: u(4) }}>
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(14),
                  color: '#fe5200',
                  textDecorationLine: 'underline',
                }}
              >
                +{data.length - 2} more referrals
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </ReferralCardShell>
  );
}

// ─── Questions / FAQ Card ────────────────────────────────────────────────────

function ReferralFaqRow({
  u,
  item,
  expanded,
  onToggle,
}: ScaleProps & {
  item: ReferralFaqItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const L = REFERRAL_LAYOUT;
  const ToggleIcon = expanded ? REFERRAL_ICONS.accordionMinus : REFERRAL_ICONS.accordionPlus;

  return (
    <View>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={item.question}
        accessibilityState={{ expanded }}
        style={[
          styles.faqRow,
          {
            minHeight: u(L.faqRowMinHeight),
            paddingVertical: u(12),
          },
        ]}
      >
        <Text
          style={[
            expanded ? styles.faqQuestionExpanded : styles.faqQuestion,
            {
              fontSize: u(16),
              lineHeight: u(30),
              flex: 1,
              paddingRight: u(12),
            },
          ]}
        >
          {item.question}
        </Text>
        <ToggleIcon width={u(12)} height={u(12)} />
      </Pressable>
      {expanded && item.answer ? (
        <Text
          style={[
            styles.faqAnswer,
            {
              fontSize: u(14),
              lineHeight: u(20),
              paddingBottom: u(16),
              paddingRight: u(16),
            },
          ]}
        >
          {item.answer}
        </Text>
      ) : null}
      <View
        style={[
          styles.faqDivider,
          {
            height: StyleSheet.hairlineWidth,
            backgroundColor: '#eeeeee',
          },
        ]}
      />
    </View>
  );
}

export function ReferralQuestionsCard({ u }: ScaleProps) {
  const L = REFERRAL_LAYOUT;
  const copy = REFERRAL_COPY;
  const defaultExpandedId =
    REFERRAL_FAQ_ITEMS.find((item) => item.defaultExpanded)?.id ?? null;

  const [expandedId, setExpandedId] = useState<string | null>(defaultExpandedId);

  const handleToggle = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const items = useMemo(() => REFERRAL_FAQ_ITEMS, []);

  return (
    <ReferralCardShell u={u} width={L.contentWidth}>
      <ReferralCardHeader
        u={u}
        Icon={REFERRAL_ICONS.questions}
        title={copy.questionsTitle}
        subtitle={copy.questionsSubtitle}
      />
      <View style={{ paddingHorizontal: u(16) }}>
        {items.map((item) => (
          <ReferralFaqRow
            key={item.id}
            u={u}
            item={item}
            expanded={expandedId === item.id}
            onToggle={() => handleToggle(item.id)}
          />
        ))}
      </View>
    </ReferralCardShell>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTimeAgo(dateString: string): string {
  const now = new Date();
  const d = new Date(dateString);
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  const days = Math.floor(diff / 86400);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cardIconTile: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardHeaderTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#0e0e0e',
  },
  cardHeaderSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#626262',
  },
  cardDivider: {},
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3ee',
    borderWidth: 1,
    borderColor: '#ffd8c5',
  },
  coinAmount: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#b43e06',
  },
  bannerOuter: {
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    alignSelf: 'center',
  },
  bannerContent: {
    flex: 1,
  },
  bannerLabel: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#fe5200',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  bannerTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#101010',
  },
  bannerTitleAccent: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#fe5200',
  },
  bannerDescription: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
  },
  bannerImage: {
    position: 'absolute',
  },
  sectionTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#101010',
  },
  sectionSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#626262',
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
  },
  stepConnector: {
    position: 'absolute',
  },
  stepItem: {
    alignItems: 'center',
  },
  stepTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#101010',
    textAlign: 'center',
  },
  stepSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#626262',
    textAlign: 'center',
  },
  stepPointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPointsValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#fe5200',
  },
  codeBox: {
    backgroundColor: '#fff8f5',
    borderWidth: 1,
    justifyContent: 'center',
  },
  codeText: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#b43e06',
    textTransform: 'uppercase',
  },
  codeHint: {
    fontFamily: FIGMA_FONT.regular,
    color: '#626262',
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButtonText: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  emptyTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#101010',
    textAlign: 'center',
  },
  emptyDescription: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
    textAlign: 'center',
  },
  faqRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  faqQuestion: {
    fontFamily: FIGMA_FONT.regular,
    color: '#101010',
  },
  faqQuestionExpanded: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#fe5200',
  },
  faqAnswer: {
    fontFamily: FIGMA_FONT.regular,
    color: '#626262',
  },
  faqDivider: {},
});
