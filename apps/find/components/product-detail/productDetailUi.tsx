import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  PRODUCT_DETAIL_ICONS,
  PRODUCT_DETAIL_IMAGES,
  PRODUCT_DETAIL_LAYOUT,
  type ProductDetailData,
} from './productDetailAssets';

type ScaleProps = { u: (n: number) => number };

import Svg, { Path } from 'react-native-svg';

export function ListCrossIcon({ width = 10, height = 10 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 10 10" fill="none">
      <Path
        d="M2.5 2.5L7.5 7.5M7.5 2.5L2.5 7.5"
        stroke="#999999"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ProductDetailHeroHeader({
  u,
  onBack,
  onShare,
  topInset,
}: ScaleProps & {
  onBack: () => void;
  onShare?: () => void;
  topInset: number;
}) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const ShareIcon = PRODUCT_DETAIL_ICONS.share;

  return (
    <View
      style={{
        position: 'absolute',
        top: topInset + u(16),
        left: u(L.headerSide),
        right: u(L.headerSide),
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
            width: u(35),
            height: u(35),
            borderRadius: u(10),
          },
        ]}
      >
        <BackArrowIcon width={u(8)} height={u(13)} />
      </Pressable>

      <Pressable
        onPress={onShare}
        accessibilityRole="button"
        accessibilityLabel="Share"
        style={{
          width: u(35),
          height: u(35),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ShareIcon width={u(22)} height={u(22)} />
      </Pressable>
    </View>
  );
}

export function ProductDetailBadges({
  u,
  deal,
  favorited,
  onToggleFavorite,
}: ScaleProps & {
  deal: ProductDetailData;
  favorited: boolean;
  onToggleFavorite?: () => void;
}) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const BadgeOffIcon = PRODUCT_DETAIL_ICONS.badgeOff;
  const HeartIcon = PRODUCT_DETAIL_ICONS.heart;
  const HeartOutline = PRODUCT_DETAIL_ICONS.heartOutline;

  return (
    <View style={[styles.badgesRow, { marginBottom: u(L.badgeRowMarginBottom) }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(L.badgeGap), flexShrink: 1 }}>
        {deal.discountBadge ? (
          <View
            style={[
              styles.discountBadge,
              {
                minWidth: u(L.badgeOffMinWidth),
                height: u(L.badgeHeight),
                borderRadius: u(L.badgeRadius),
                paddingLeft: u(L.badgeIconPadLeft),
                paddingRight: u(L.badgePadRight),
                gap: u(L.badgeIconTextGap),
              },
            ]}
          >
            <BadgeOffIcon width={u(L.badgeIconSize)} height={u(L.badgeIconSize)} />
            <Text
              style={[
                styles.badgeText,
                {
                  fontSize: u(L.badgeTextSize),
                  lineHeight: u(L.badgeTextLineHeight),
                },
              ]}
            >
              {deal.discountBadge}
            </Text>
          </View>
        ) : null}
        {deal.spendBadge ? (
          <View
            style={[
              styles.spendBadge,
              {
                minWidth: u(L.badgeSpendMinWidth),
                height: u(L.badgeHeight),
                borderRadius: u(L.badgeRadius),
                paddingHorizontal: u(8),
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                {
                  fontSize: u(L.badgeTextSize),
                  lineHeight: u(L.badgeTextLineHeight),
                },
              ]}
              numberOfLines={1}
            >
              {deal.spendBadge}
            </Text>
          </View>
        ) : null}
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

export function ProductDetailPointsProgress({
  u,
  deal,
  showProgressBar = true,
}: ScaleProps & { deal: ProductDetailData; showProgressBar?: boolean }) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const hasPoints = Number(deal.points) > 0;
  const target = Math.max(deal.progressTarget, 0);
  const current = Math.max(deal.progressCurrent, 0);
  const remaining = Math.max(target - current, 0);
  const fillRatio = Math.min(target > 0 ? current / target : 0, 1);
  const showCompletionMessage =
    showProgressBar && deal.challengeIsComplete && target > 0;

  if (!hasPoints && !showProgressBar) return null;

  return (
    <View style={{ marginBottom: u(L.progressSectionMarginBottom) }}>
      {hasPoints ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(6) }}>
          <Image
            source={PRODUCT_DETAIL_IMAGES.goldCoin}
            style={{ width: u(L.coinSize), height: u(L.coinSize) }}
            resizeMode="contain"
            accessibilityLabel="Points coin"
          />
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
      ) : null}

      {showCompletionMessage ? (
        <Text
          accessibilityLabel="All claims earned"
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.progressLabelSize),
            color: '#0f172a',
            marginBottom: u(6),
          }}
        >
          All claims earned
        </Text>
      ) : null}

      {showProgressBar && target > 0 && !showCompletionMessage ? (
        <>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: u(6),
            }}
          >
            <Text
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(L.progressLabelSize),
                color: L.progressLabelColor,
              }}
            >
              ${current.toFixed(2)}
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
                width: u(L.contentWidth * fillRatio),
                height: '100%',
                borderRadius: u(L.progressBarRadius),
                backgroundColor: L.progressFillColor,
              }}
            />
          </View>
        </>
      ) : null}
    </View>
  );
}

export function ProductDetailRedemptionInfo({
  u,
  deal,
}: ScaleProps & { deal: ProductDetailData }) {
  const Bullet = PRODUCT_DETAIL_ICONS.bullet;

  const L = PRODUCT_DETAIL_LAYOUT;

  return (
    <View style={{ marginBottom: u(24) }}>
      <View
        style={{
          height: 1,
          backgroundColor: L.sectionDividerColor,
          marginTop: u(L.redemptionDividerMarginTop),
          marginBottom: u(L.redemptionTitleMarginTop),
          marginLeft: -u(L.contentPadX),
          marginRight: -u(L.contentPadX),
        }}
      />

      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.sectionTitleSize),
          lineHeight: u(33),
          color: '#000000',
          textTransform: 'capitalize',
          marginBottom: u(L.redemptionTitleToItemsGap),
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
    </View>
  );
}

export function ProductDetailChallengeCard({
  u,
  deal,
}: ScaleProps & { deal: ProductDetailData }) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const ActiveRing = PRODUCT_DETAIL_ICONS.challengeStepActiveRing;
  const InactiveRing = PRODUCT_DETAIL_ICONS.challengeStepInactiveRing;
  // v2: read from the per-promo claim row, not the deprecated
  // `challengeRedemptions` / `challengeCompleted` placeholders.
  const steps = Math.max(0, deal.challengeMaxClaims || 0);
  const completed = Math.max(0, Math.min(deal.challengeClaimsUsed, steps));
  const progressRatio = steps > 1 ? (completed - 1) / (steps - 1) : 0;
  const subtitle =
    steps > 0
      ? `you can redeem for ${steps} time${steps === 1 ? '' : 's'}`
      : 'Complete the challenge to earn coins';

  return (
    <View style={{ marginBottom: u(28), alignItems: 'center' }}>
      <LinearGradient
        colors={[...L.challengeGradient]}
        locations={[0.002, 1]}
        start={{ x: 0.15, y: 1 }}
        end={{ x: 0.85, y: 0 }}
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
            {subtitle}
          </Text>

          <View style={{ height: u(L.challengeStepSize), width: '100%', justifyContent: 'center' }}>
            {/* Progress Bar Track in Background */}
            <View
              style={{
                position: 'absolute',
                left: u(L.challengeStepSize / 2),
                right: u(L.challengeStepSize / 2),
                height: 2,
                borderRadius: 100,
                backgroundColor: '#efefef',
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${completed > 0 ? progressRatio * 100 : 0}%`,
                  height: '100%',
                  backgroundColor: FIGMA_COLORS.primary,
                  borderRadius: 100,
                }}
              />
            </View>

            {/* Coins Row on top — active for completed claims. */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
              }}
            >
              {Array.from({ length: steps }).map((_, index) => {
                const active = index < completed;
                const Ring = active ? ActiveRing : InactiveRing;
                return (
                  <View
                    key={`step-${index}`}
                    style={{
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: u(L.challengeStepSize),
                      height: u(L.challengeStepSize),
                    }}
                  >
                    <Ring
                      width={u(L.challengeStepSize)}
                      height={u(L.challengeStepSize)}
                      style={StyleSheet.absoluteFillObject}
                    />
                    <Image
                      source={active ? PRODUCT_DETAIL_IMAGES.goldCoin : PRODUCT_DETAIL_IMAGES.silverCoin}
                      style={{ width: u(L.challengeCoinSize), height: u(L.challengeCoinSize) }}
                      resizeMode="cover"
                    />
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

export function ProductDetailSection({
  u,
  title,
  items,
  Icon,
  showLineChecks = true,
  ItemIcon,
}: ScaleProps & {
  title: string;
  items: readonly string[];
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  showLineChecks?: boolean;
  ItemIcon?: React.ComponentType<{ width?: number; height?: number }>;
}) {
  const LineIcon = ItemIcon || PRODUCT_DETAIL_ICONS.listCheck;
  const L = PRODUCT_DETAIL_LAYOUT;

  const lineTextStyle = {
    fontFamily: FIGMA_FONT.regular,
    fontSize: u(L.sectionBodySize),
    lineHeight: u(L.sectionBodyLineHeight),
    color: L.sectionBodyColor,
  };

  return (
    <View style={{ marginBottom: u(28) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(L.sectionHeadingToListGap) }}>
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
                <LineIcon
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
          marginLeft: -u(L.contentPadX),
          marginRight: -u(L.contentPadX),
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
    overflow: 'hidden',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  discountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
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
