import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import {
  TOP_DEALS_DETAIL_ASSETS,
  TOP_DEALS_DETAIL_ICONS,
  TOP_DEALS_DETAIL_LAYOUT,
  type TopDealDetail,
} from './topDealsDetailAssets';

type ScaleProps = { u: (n: number) => number };

export function TopDealDetailHeroHeader({
  u,
  onBack,
  onShare,
  topInset,
}: ScaleProps & {
  onBack: () => void;
  onShare?: () => void;
  topInset: number;
}) {
  const L = TOP_DEALS_DETAIL_LAYOUT;
  const ShareIcon = TOP_DEALS_DETAIL_ICONS.share;

  return (
    <View
      style={{
        position: 'absolute',
        top: topInset + u(L.headerTop - 47),
        left: u(L.headerSide),
        right: u(L.headerSide),
        flexDirection: 'row',
        justifyContent: 'space-between',
        zIndex: 10,
      }}
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[
          styles.heroButton,
          {
            width: u(L.headerButtonSize),
            height: u(L.headerButtonSize),
            borderRadius: u(L.headerButtonRadius),
          },
        ]}
      >
        <BackArrowIcon width={u(8)} height={u(13)} />
      </Pressable>

      <Pressable
        onPress={onShare}
        accessibilityRole="button"
        accessibilityLabel="Share"
        style={[
          styles.heroButton,
          {
            width: u(L.headerButtonSize),
            height: u(L.headerButtonSize),
            borderRadius: u(L.headerButtonRadius),
          },
        ]}
      >
        <ShareIcon width={u(22)} height={u(22)} />
      </Pressable>
    </View>
  );
}

export function TopDealDetailBadges({
  u,
  deal,
  favorited,
  onToggleFavorite,
}: ScaleProps & {
  deal: TopDealDetail;
  favorited: boolean;
  onToggleFavorite?: () => void;
}) {
  const L = TOP_DEALS_DETAIL_LAYOUT;
  const BadgeOffIcon = TOP_DEALS_DETAIL_ICONS.badgeOff;
  const HeartIcon = TOP_DEALS_DETAIL_ICONS.heart;
  const HeartOutline = TOP_DEALS_DETAIL_ICONS.heartOutline;

  return (
    <View style={[styles.badgesRow, { marginBottom: u(12) }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(6.5) }}>
        <View
          style={[
            styles.discountBadge,
            {
              width: u(L.badgeOffWidth),
              height: u(L.badgeHeight),
              borderRadius: u(L.badgeRadius),
            },
          ]}
        >
          <BadgeOffIcon width={u(12)} height={u(12)} style={{ marginRight: u(4) }} />
          <Text style={[styles.badgeText, { fontSize: u(10) }]}>{deal.discountBadge}</Text>
        </View>
        <View
          style={[
            styles.spendBadge,
            {
              width: u(L.badgeSpendWidth),
              height: u(L.badgeHeight),
              borderRadius: u(100),
            },
          ]}
        >
          <Text style={[styles.badgeText, { fontSize: u(10) }]}>{deal.spendBadge}</Text>
        </View>
      </View>

      <Pressable
        onPress={onToggleFavorite}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
      >
        {favorited ? (
          <HeartIcon width={u(24)} height={u(20)} />
        ) : (
          <HeartOutline width={u(24)} height={u(20)} />
        )}
      </Pressable>
    </View>
  );
}

export function TopDealDetailPointsProgress({
  u,
  deal,
}: ScaleProps & { deal: TopDealDetail }) {
  const L = TOP_DEALS_DETAIL_LAYOUT;
  const CoinIcon = TOP_DEALS_DETAIL_ICONS.coin;
  const remaining = Math.max(deal.progressTarget - deal.progressCurrent, 0);

  return (
    <View style={{ marginBottom: u(20) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(8) }}>
        <CoinIcon width={u(16.282)} height={u(16.282)} />
        <Text
          style={{
            marginLeft: u(4),
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(L.pointsSize),
            lineHeight: u(33),
            color: '#000000',
            textTransform: 'capitalize',
          }}
        >
          {deal.points}
        </Text>
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: u(8),
        }}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(L.progressLabelSize),
            color: L.progressLabelColor,
          }}
        >
          ${deal.progressCurrent.toFixed(2)}
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(L.progressLabelSize),
            color: L.progressLabelColor,
            textAlign: 'right',
          }}
        >
          ${remaining.toFixed(2)} to go
        </Text>
      </View>

      <View
        style={{
          width: u(L.contentWidth),
          height: u(L.progressBarHeight),
          borderRadius: u(L.progressBarRadius),
          backgroundColor: L.progressTrackColor,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: u(L.contentWidth * L.progressFillRatio),
            height: '100%',
            borderRadius: u(L.progressBarRadius),
            backgroundColor: L.progressFillColor,
          }}
        />
      </View>
    </View>
  );
}

export function TopDealDetailRedemptionInfo({
  u,
  deal,
}: ScaleProps & { deal: TopDealDetail }) {
  const Bullet = TOP_DEALS_DETAIL_ICONS.bullet;

  return (
    <View style={{ marginBottom: u(24) }}>
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(TOP_DEALS_DETAIL_LAYOUT.sectionTitleSize),
          lineHeight: u(33),
          color: '#000000',
          textTransform: 'capitalize',
          marginBottom: u(16),
        }}
      >
        Redemption{' '}
        <Text style={{ fontFamily: FIGMA_FONT.regular }}>info</Text>
      </Text>

      <View style={{ marginBottom: u(12) }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Bullet width={u(6.162)} height={u(6.162)} style={{ marginTop: u(8), marginRight: u(9) }} />
          <Text style={[styles.infoLine, { fontSize: u(16), lineHeight: u(26) }]}>
            <Text style={styles.infoLabel}>Valid until:</Text>
            {` ${deal.validUntil}`}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <Bullet width={u(6.162)} height={u(6.162)} style={{ marginTop: u(8), marginRight: u(9) }} />
        <Text style={[styles.infoLine, { fontSize: u(16), lineHeight: u(26) }]}>
          <Text style={styles.infoLabel}>Limit:</Text>
          {` ${deal.limit}`}
        </Text>
      </View>

      <View
        style={{
          height: 1,
          backgroundColor: '#eeeeee',
          marginTop: u(20),
          marginBottom: u(20),
          width: '100%',
        }}
      />
    </View>
  );
}

export function TopDealDetailChallengeCard({
  u,
  deal,
}: ScaleProps & { deal: TopDealDetail }) {
  const L = TOP_DEALS_DETAIL_LAYOUT;
  const CoinIcon = TOP_DEALS_DETAIL_ICONS.coin;
  const steps = deal.challengeRedemptions;
  const completed = deal.challengeCompleted;

  return (
    <View style={{ marginBottom: u(28), alignItems: 'center' }}>
      <LinearGradient
        colors={['#fe5200', '#341cc2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: u(L.challengeCardWidth),
          height: u(L.challengeCardHeight),
          borderRadius: u(L.challengeCardRadius),
          padding: u(6),
        }}
      >
        <View
          style={{
            flex: 1,
            borderRadius: u(L.challengeCardRadius - 2),
            borderWidth: 1,
            borderColor: L.challengeInnerBorder,
            paddingHorizontal: u(16),
            paddingTop: u(18),
            paddingBottom: u(14),
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(18),
              lineHeight: u(33),
              color: '#ffffff',
              textTransform: 'capitalize',
            }}
          >
            Redemption{' '}
            <Text style={{ fontFamily: FIGMA_FONT.regular }}>Challenge</Text>
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(16),
              lineHeight: u(26),
              color: '#ffffff',
              marginTop: u(4),
              marginBottom: u(20),
            }}
          >
            you can redeem for {steps} times
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(10) }}>
            {Array.from({ length: steps }).map((_, index) => {
              const active = index < completed;
              return (
                <View
                  key={`step-${index}`}
                  style={{
                    marginRight: index < steps - 1 ? u(34) : 0,
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      width: u(L.challengeStepSize),
                      height: u(L.challengeStepSize),
                      borderRadius: u(L.challengeStepSize / 2),
                      backgroundColor: active ? '#ffffff' : 'rgba(255,255,255,0.35)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {active ? (
                      <CoinIcon width={u(30)} height={u(30)} />
                    ) : (
                      <Image
                        source={TOP_DEALS_DETAIL_ASSETS.silverCoin}
                        style={{ width: u(30), height: u(30) }}
                        resizeMode="cover"
                      />
                    )}
                  </View>
                </View>
              );
            })}
          </View>

          <View
            style={{
              height: 2,
              borderRadius: 100,
              backgroundColor: '#efefef',
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${(completed / steps) * 100}%`,
                height: '100%',
                backgroundColor: FIGMA_COLORS.primary,
                borderRadius: 100,
              }}
            />
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

export function TopDealDetailSection({
  u,
  title,
  items,
  Icon,
  showLineChecks = true,
}: ScaleProps & {
  title: string;
  items: readonly string[];
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  /** Figma: Includes & Conditions use gray swoosh checks; Excludes is plain text only. */
  showLineChecks?: boolean;
}) {
  const LineCheck = TOP_DEALS_DETAIL_ICONS.listCheck;
  const L = TOP_DEALS_DETAIL_LAYOUT;

  const lineTextStyle = {
    fontFamily: FIGMA_FONT.regular,
    fontSize: u(L.sectionBodySize),
    lineHeight: u(L.sectionBodyLineHeight),
    color: L.sectionBodyColor,
  };

  return (
    <View style={{ marginBottom: u(28) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(14) }}>
        <Icon width={u(L.sectionIconSize)} height={u(L.sectionIconSize)} />
        <Text
          style={{
            marginLeft: u(L.sectionTitleGap),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.sectionTitleSize),
            lineHeight: u(33),
            color: '#000000',
            textTransform: 'capitalize',
          }}
        >
          {title}
        </Text>
      </View>

      <View style={{ paddingLeft: showLineChecks ? 0 : u(L.sectionListTextLeft) }}>
        {showLineChecks
          ? items.map((item) => (
            <View
              key={item}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                minHeight: u(L.sectionBodyLineHeight),
              }}
            >
              <View
                style={{
                  width: u(L.sectionListTextLeftWithChecks),
                  paddingTop: u(L.sectionCheckMarginTop),
                }}
              >
                <LineCheck
                  width={u(L.sectionCheckWidth)}
                  height={u(L.sectionCheckHeight)}
                />
              </View>
              <Text style={[lineTextStyle, { flex: 1 }]}>{item}</Text>
            </View>
          ))
          : items.map((item) => (
            <Text key={item} style={lineTextStyle}>
              {item}
            </Text>
          ))}
      </View>

      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: L.sectionDividerColor,
          marginTop: u(20),
          width: '100%',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heroButton: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffe6d5',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  discountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#04c129',
    borderWidth: 1,
    borderColor: '#27c546',
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 22.5,
    elevation: 4,
  },
  spendBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff5b0d',
  },
  badgeText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#ffffff',
    textTransform: 'capitalize',
    lineHeight: 14,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  infoLine: {
    flex: 1,
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
  },
  infoLabel: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#191818',
  },
});
