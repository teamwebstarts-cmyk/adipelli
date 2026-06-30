import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import DealInfoBannerStar from '@/assets/icons/coffee-streak/icon-hero-star.svg';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { FyngoCoinImage } from '@/components/common/FyngoCoinImage';

import {
  PRODUCT_DETAIL_ICONS,
  PRODUCT_DETAIL_IMAGES,
  PRODUCT_DETAIL_LAYOUT,
  type ProductDetailData,
} from './productDetailAssets';
import { NORMAL_PRODUCT_DETAIL_LAYOUT } from './normalProductDetailAssets';
import { getProductPlaceholder } from '../../utils/fallbackImages';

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

export function ProductDetailStickyTitleBar({
  u,
  title,
  spendBadge,
  favorited,
  onToggleFavorite,
  style,
}: ScaleProps & {
  title: string;
  spendBadge?: string;
  favorited: boolean;
  onToggleFavorite?: () => void;
  style?: object;
}) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const HeartIcon = PRODUCT_DETAIL_ICONS.heart;
  const HeartOutline = PRODUCT_DETAIL_ICONS.heartOutline;

  return (
    <View style={[styles.stickyTitleRow, style]}>
      <View style={styles.stickyTitleMain}>
        <Text
          style={[
            styles.stickyTitleText,
            { fontSize: u(16), lineHeight: u(22) },
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {title}
        </Text>
        {spendBadge ? (
          <View
            style={[
              styles.stickySpendBadge,
              {
                marginTop: u(6),
                minWidth: u(L.badgeSpendMinWidth),
                height: u(L.badgeHeight),
                borderRadius: u(L.badgeRadius),
                paddingHorizontal: u(8),
              },
            ]}
          >
            <Text
              style={[
                styles.stickySpendBadgeText,
                { fontSize: u(L.badgeTextSize), lineHeight: u(L.badgeTextLineHeight) },
              ]}
              numberOfLines={1}
            >
              {spendBadge}
            </Text>
          </View>
        ) : null}
      </View>

      <Pressable
        onPress={onToggleFavorite}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
        style={styles.stickyHeartButton}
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
          <FyngoCoinImage size={u(L.coinSize)} accessibilityLabel="Points coin" />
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
            {fillRatio > 0 ? (
              <View
                style={{
                  width: u(L.contentWidth * fillRatio),
                  height: '100%',
                  borderRadius: u(L.progressBarRadius),
                  backgroundColor: L.progressFillColor,
                }}
              />
            ) : null}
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

  // The Redemption Challenge card always shows the first 5 coins
  // directly on the banner — those fit inside the card's inner width
  // even at the Figma design width (5 × 39.326 + 4 × 34 = 332.6 < 341).
  // When a promo has more than 5 claims, the extras are rendered in a
  // horizontal ScrollView so users can swipe through to see them.
  // We never let a coin overflow the banner itself: the ScrollView's
  // default clipping ensures coins past the right edge are physically
  // hidden.
  const VISIBLE_CHALLENGE_COINS = 5;
  const isOverflowing = steps > VISIBLE_CHALLENGE_COINS;
  const stepStride = L.challengeStepSize + L.challengeStepGap;

  // Keep the most recently-completed coin in view inside the
  // overflowed variant so users can see their progress. We never
  // scroll *before* the 5th coin — the first 5 are always anchored
  // on the banner, in their original Figma positions.
  const coinsScrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (!isOverflowing || completed <= VISIBLE_CHALLENGE_COINS) return;
    // Auto-scroll so the most recently completed coin (and the four
    // preceding coins) are visible. We start the scroll only after
    // the user has earned at least one of the overflow claims.
    const overflowClaim = completed - VISIBLE_CHALLENGE_COINS; // 1-based
    coinsScrollRef.current?.scrollTo({
      x: Math.max(0, (overflowClaim - 1) * stepStride),
      animated: true,
    });
  }, [completed, isOverflowing, stepStride]);

  // For the scrollable variant, the static track is too short to show
  // real progress (the row extends past it), so we leave it empty and
  // rely on the active/silver ring state to convey progress as the user
  // scrolls. The non-overflowing variant keeps the orange fill.
  const barFillPercent = isOverflowing ? 0 : progressRatio * 100;
  const barTrackWidth =
    steps > 1 ? u((steps - 1) * stepStride) : 0;

  const renderStep = (index: number) => {
    const claimed = index < completed;
    const Ring = claimed ? ActiveRing : InactiveRing;
    const coinSize = u(L.challengeCoinSize);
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
          source={claimed ? PRODUCT_DETAIL_IMAGES.goldCoin : PRODUCT_DETAIL_IMAGES.silverCoin}
          style={{ width: coinSize, height: coinSize }}
          resizeMode="contain"
          fadeDuration={0}
          accessibilityLabel={claimed ? 'Claimed coin reward' : 'Unclaimed coin reward'}
        />
      </View>
    );
  };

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
            {/* Progress Bar Track in Background. The track is clipped to
                the card's inner width, so even when the coin row
                scrolls past the right edge the bar never visually
                overflows the banner. */}
            <View
              style={{
                position: 'absolute',
                left: u(L.challengeStepSize / 2),
                width: isOverflowing ? undefined : barTrackWidth,
                right: isOverflowing ? u(L.challengeStepSize / 2) : undefined,
                height: 2,
                borderRadius: 100,
                backgroundColor: '#efefef',
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${barFillPercent}%`,
                  height: '100%',
                  backgroundColor: FIGMA_COLORS.primary,
                  borderRadius: 100,
                }}
              />
            </View>

            {isOverflowing ? (
              /* Scrollable variant: when the promo has more than 5
                 claims we render the row in a horizontal ScrollView.
                 The first 5 coins remain anchored at the left of the
                 card (matching their Figma positions), and the
                 remaining coins extend past the right edge — physically
                 clipped by the ScrollView so they never overlap the
                 surrounding text or banner. As the user earns
                 additional claims, the row auto-scrolls to keep the
                 most recently-completed coin in view. */
              <ScrollView
                ref={coinsScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ width: '100%' }}
                contentContainerStyle={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  // Left edge aligns with title/subtitle — no extra inset.
                  paddingRight: u(L.challengeStepSize / 2),
                }}
                accessibilityLabel={`Redemption challenge progress, ${completed} of ${steps} claims earned. Scroll horizontally to see all claims.`}
              >
                {Array.from({ length: steps }).map((_, index) => (
                  <View
                    key={`step-${index}`}
                    style={{
                      marginRight:
                        index === steps - 1 ? 0 : u(L.challengeStepGap),
                    }}
                  >
                    {renderStep(index)}
                  </View>
                ))}
              </ScrollView>
            ) : (
              /* Static layout: ≤ 5 steps, left-aligned with fixed gap (Figma). */
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  columnGap: u(L.challengeStepGap),
                }}
              >
                {Array.from({ length: steps }).map((_, index) => renderStep(index))}
              </View>
            )}
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

export function ProductDetailNormalHeader({
  u,
  category,
  title,
  favorited,
  onToggleFavorite,
}: ScaleProps & {
  category?: string;
  title: string;
  favorited: boolean;
  onToggleFavorite?: () => void;
}) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const N = NORMAL_PRODUCT_DETAIL_LAYOUT;
  const HeartIcon = PRODUCT_DETAIL_ICONS.heart;
  const HeartOutline = PRODUCT_DETAIL_ICONS.heartOutline;

  return (
    <View style={{ marginBottom: u(L.titleMarginBottom) }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: u(L.categoryLineHeight),
          marginBottom: u(L.categoryToTitleGap),
        }}
      >
        <Text
          style={{
            flex: 1,
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.categorySize),
            lineHeight: u(L.categoryLineHeight),
            color: L.categoryColor,
            textTransform: 'uppercase',
            paddingRight: u(12),
          }}
          numberOfLines={1}
        >
          {category || ' '}
        </Text>
        <Pressable
          onPress={onToggleFavorite}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
          style={styles.stickyHeartButton}
        >
          {favorited ? (
            <HeartIcon width={u(N.headerHeartWidth)} height={u(N.headerHeartHeight)} />
          ) : (
            <HeartOutline width={u(N.headerHeartWidth)} height={u(N.headerHeartHeight)} />
          )}
        </Pressable>
      </View>
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(33),
          color: L.titleColor,
          paddingRight: u(N.headerHeartWidth + 12),
        }}
        numberOfLines={2}
        ellipsizeMode="tail"
      >
        {title}
      </Text>
    </View>
  );
}

export function ProductDetailTitleRow({
  u,
  title,
  favorited,
  onToggleFavorite,
}: ScaleProps & {
  title: string;
  favorited: boolean;
  onToggleFavorite?: () => void;
}) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const HeartIcon = PRODUCT_DETAIL_ICONS.heart;
  const HeartOutline = PRODUCT_DETAIL_ICONS.heartOutline;

  return (
    <View style={[styles.stickyTitleRow, { marginBottom: u(L.titleMarginBottom) }]}>
      <View style={styles.stickyTitleMain}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.titleSize),
            lineHeight: u(33),
            color: L.titleColor,
          }}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {title}
        </Text>
      </View>
      <Pressable
        onPress={onToggleFavorite}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={favorited ? 'Remove from favorites' : 'Add to favorites'}
        style={styles.stickyHeartButton}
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

export function ProductDetailPointsRow({
  u,
  points,
}: ScaleProps & { points: string }) {
  const L = PRODUCT_DETAIL_LAYOUT;
  if (Number(points) <= 0) return null;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(L.progressSectionMarginBottom) }}>
      <FyngoCoinImage size={u(L.coinSize)} accessibilityLabel="Points coin" />
      <Text
        style={{
          marginLeft: u(4),
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.pointsSize),
          lineHeight: u(33),
          color: '#000000',
        }}
      >
        {points}
      </Text>
    </View>
  );
}

export function ProductDetailSplitSectionTitle({
  u,
  titleBold,
  titleRegular,
}: ScaleProps & { titleBold: string; titleRegular: string }) {
  const L = PRODUCT_DETAIL_LAYOUT;
  return (
    <Text
      style={{
        fontFamily: FIGMA_FONT.semibold,
        fontSize: u(L.sectionTitleSize),
        lineHeight: u(33),
        color: '#000000',
        marginBottom: u(10),
      }}
    >
      {titleBold}{' '}
      <Text style={{ fontFamily: FIGMA_FONT.regular }}>{titleRegular}</Text>
    </Text>
  );
}

export function ProductDetailDealInfoCard({
  u,
  badge,
  dealPrice,
  originalPrice,
  caption,
}: ScaleProps & {
  badge: string;
  dealPrice: number;
  originalPrice?: number | null;
  caption: string;
}) {
  const N = NORMAL_PRODUCT_DETAIL_LAYOUT;
  const offer = `$${dealPrice.toFixed(2)}`;
  const original =
    originalPrice != null && originalPrice > dealPrice
      ? `$${originalPrice.toFixed(2)}`
      : '';
  const badgeLabel = /%/.test(badge) ? badge : badge.toUpperCase();

  return (
    <View
      style={{
        width: u(PRODUCT_DETAIL_LAYOUT.contentWidth),
        minHeight: u(N.dealCardHeight),
        borderRadius: u(N.dealCardRadius),
        marginBottom: u(N.sectionGap),
        borderWidth: 1,
        borderColor: N.dealCardBorderColor,
        position: 'relative',
      }}
    >
      <View
        style={{
          ...StyleSheet.absoluteFillObject,
          borderRadius: u(N.dealCardRadius),
          overflow: 'hidden',
        }}
      >
        <LinearGradient
          colors={['#fff8f3', '#ffffff']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFillObject}
        />
      </View>
      <DealInfoBannerStar
        width={u(N.dealCardStarWidth)}
        height={u(N.dealCardStarHeight)}
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: u(N.dealCardStarTop),
          right: u(N.dealCardStarRight),
          opacity: N.dealCardStarOpacity,
        }}
      />
      <View
        style={{
          paddingHorizontal: u(N.dealCardPadX),
          paddingVertical: u(N.dealCardPadY),
          zIndex: 1,
        }}
      >
        <View
          style={{
            alignSelf: 'flex-start',
            height: u(N.dealBadgeHeight),
            borderRadius: u(N.dealBadgeRadius),
            backgroundColor: '#fe5200',
            paddingHorizontal: u(10),
            justifyContent: 'center',
            marginBottom: u(10),
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(10),
              lineHeight: u(12),
              color: '#ffffff',
              letterSpacing: /%/.test(badge) ? 0 : 0.4,
            }}
          >
            {badgeLabel}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: u(8) }}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(N.dealPriceSize),
              lineHeight: u(30),
              color: '#141414',
              marginRight: u(8),
            }}
          >
            {offer}
          </Text>
          {original ? (
            <Text
              style={{
                fontFamily: FIGMA_FONT.regular,
                fontSize: u(N.dealOriginalSize),
                lineHeight: u(20),
                color: '#808080',
                textDecorationLine: 'line-through',
              }}
            >
              {original}
            </Text>
          ) : null}
        </View>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(N.dealCaptionSize),
            lineHeight: u(N.dealCaptionLineHeight),
            color: '#3f3f3f',
          }}
        >
          {caption}
        </Text>
      </View>
    </View>
  );
}

export function ProductDetailDescriptionBlock({
  u,
  body,
}: ScaleProps & { body: string }) {
  const L = PRODUCT_DETAIL_LAYOUT;
  if (!body.trim()) return null;

  return (
    <Text
      style={{
        fontFamily: FIGMA_FONT.regular,
        fontSize: u(L.sectionBodySize),
        lineHeight: u(L.sectionBodyLineHeight),
        color: L.sectionBodyColor,
      }}
    >
      {body}
    </Text>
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

/**
 * Swipeable + auto-advancing multi-image hero.
 *
 * The container is always the same fixed aspect ratio (Figma
 * `heroHeight` × `screenWidth`) so the screen does not reflow between
 * slides — every image is rendered with `resizeMode="cover"` into that
 * same box, and the carousel itself sits in a `FlatList` with
 * `pagingEnabled` so swipes snap to a slide.
 *
 * Auto-advance:
 *   - When the list has 2+ images we advance the slide every
 *     `L.carouselAutoplayMs` ms.
 *   - The timer pauses while the user is touching the carousel and
 *     resumes a full interval after release, so a swipe doesn't get
 *     hijacked mid-motion.
 *   - The timer also pauses when the screen is unmounted.
 *
 * Pager:
 *   - When the list has 2+ images we render a strip of small
 *     thumbnail previews at the bottom of the hero. Each tile shows a
 *     scaled preview of the corresponding image. The active tile is
 *     highlighted with a brand-orange border and full opacity; the
 *     rest are dimmed. Tapping a thumb jumps the carousel to that
 *     image. Tiles are sized from `L.thumbSize` / `L.thumbGap`.
 *
 * When `images.length <= 1` the carousel collapses to a single
 * `Image` with the same aspect ratio and no pager, so the
 * "promo with one image" case looks identical to the previous
 * single-image hero.
 */
export function ProductDetailHeroCarousel({
  u,
  images,
  fallbackLetter,
  height,
  width,
  fallbackId,
}: ScaleProps & {
  images: readonly ImageSourcePropType[];
  /** Letter shown in the colored placeholder when `images` is empty. */
  fallbackLetter: string;
  height: number;
  width: number;
  fallbackId?: string | null;
}) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const listRef = useRef<FlatList<ImageSourcePropType>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedIndices, setFailedIndices] = useState<Record<number, boolean>>({});

  /**
   * True while the user's finger is on the carousel. We use this to
   * pause auto-advance so a swipe isn't interrupted mid-motion. The
   * `onScrollBeginDrag` / `onScrollEndDrag` handlers on the FlatList
   * set/clear this flag.
   */
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const list = images.length > 0 ? [...images] : [];
  const showPager = list.length > 1;
  const autoplayMs = L.carouselAutoplayMs;

  useEffect(() => {
    // If the upstream list shrinks (e.g. data refresh), reset the active
    // index so the pager thumbnail doesn't get stuck out of range.
    if (activeIndex >= list.length) {
      setActiveIndex(0);
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [activeIndex, list.length]);

  // Auto-advance. The interval lives for the lifetime of the
  // `list.length` + `isUserScrolling` + `autoplayMs` tuple. While the
  // user is dragging we skip the tick; once they release we wait a
  // full interval before the next advance so they have time to look
  // at the slide they just landed on.
  useEffect(() => {
    if (!showPager) return;
    if (isUserScrolling) return;
    const id = setInterval(() => {
      setActiveIndex((prev) => {
        if (list.length <= 1) return prev;
        const next = (prev + 1) % list.length;
        listRef.current?.scrollToOffset({
          offset: next * width,
          animated: true,
        });
        return next;
      });
    }, autoplayMs);
    return () => clearInterval(id);
  }, [showPager, isUserScrolling, autoplayMs, list.length, width]);

  const getSourceForIndex = (index: number) => {
    const original = list[index];
    if (failedIndices[index] || !original || (typeof original === 'object' && 'uri' in original && !original.uri)) {
      return getProductPlaceholder(fallbackId ?? fallbackLetter);
    }
    return original;
  };

  if (list.length === 0) {
    return (
      <View
        style={{
          width,
          height: u(height),
          backgroundColor: NORMAL_PRODUCT_DETAIL_LAYOUT.heroPlaceholderBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        accessibilityLabel="Product image unavailable"
      >
        <Image
          source={getProductPlaceholder(fallbackId ?? fallbackLetter)}
          style={{ width, height: u(height) }}
          resizeMode="contain"
          accessibilityLabel="Product placeholder"
        />
      </View>
    );
  }

  if (list.length === 1) {
    return (
      <Image
        source={getSourceForIndex(0)}
        onError={() => {
          if (list[0] && typeof list[0] === 'object' && 'uri' in list[0] && list[0].uri) {
            setFailedIndices((prev) => ({ ...prev, 0: true }));
          }
        }}
        style={{ width, height: u(height) }}
        resizeMode="cover"
        accessibilityLabel="Product hero image"
      />
    );
  }

  return (
    <View style={{ width, height: u(height), position: 'relative' }}>
      <FlatList
        ref={listRef}
        data={list}
        keyExtractor={(_item, index) => `hero-${index}`}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={width}
        decelerationRate="fast"
        onScrollBeginDrag={() => setIsUserScrolling(true)}
        onScrollEndDrag={() => setIsUserScrolling(false)}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setActiveIndex(Math.min(Math.max(idx, 0), list.length - 1));
        }}
        getItemLayout={(_data, index) => ({ length: width, offset: width * index, index })}
        initialNumToRender={1}
        windowSize={3}
        removeClippedSubviews
        renderItem={({ index }) => (
          <Image
            source={getSourceForIndex(index)}
            onError={() => {
              if (list[index] && typeof list[index] === 'object' && 'uri' in list[index] && list[index].uri) {
                setFailedIndices((prev) => ({ ...prev, [index]: true }));
              }
            }}
            style={{ width, height: u(height) }}
            resizeMode="cover"
            accessibilityLabel={`Product image ${index + 1} of ${list.length}`}
          />
        )}
      />
      {showPager ? (
        /*
         * Thumbnail preview strip. Each tile is a small rounded
         * rectangle showing a scaled preview of the corresponding
         * hero image. The active tile is highlighted with a
         * brand-orange border and full opacity; the rest are dimmed.
         * Tapping a thumb jumps the carousel to that image and resets
         * the auto-advance cycle.
         */
        <View
          style={{
            position: 'absolute',
            bottom: u(L.thumbStripBottom),
            left: u(L.thumbStripSidePad),
            right: u(L.thumbStripSidePad),
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: u(L.thumbGap),
          }}
          accessibilityLabel={`Image ${activeIndex + 1} of ${list.length}`}
          pointerEvents="box-none"
        >
          {list.map((img, i) => {
            const isActive = i === activeIndex;
            return (
              <Pressable
                key={`thumb-${i}`}
                onPress={() => {
                  setActiveIndex(i);
                  listRef.current?.scrollToOffset({
                    offset: i * width,
                    animated: true,
                  });
                }}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={`Show image ${i + 1} of ${list.length}`}
                accessibilityState={{ selected: isActive }}
                style={{
                  width: u(L.thumbSize),
                  height: u(L.thumbSize),
                  borderRadius: u(L.thumbRadius),
                  borderWidth: u(L.thumbBorderWidth),
                  borderColor: isActive ? FIGMA_COLORS.primary : 'transparent',
                  overflow: 'hidden',
                  opacity: isActive ? 1 : L.thumbInactiveOpacity,
                  backgroundColor: '#FFF1E7',
                }}
              >
                <Image
                  source={getSourceForIndex(i)}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              </Pressable>
            );
          })}
        </View>
      ) : null}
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
  stickyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stickyTitleMain: {
    flex: 1,
    minWidth: 0,
    paddingRight: 12,
  },
  stickyTitleText: {
    fontFamily: FIGMA_FONT.semibold,
    color: PRODUCT_DETAIL_LAYOUT.titleColor,
  },
  stickySpendBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#fe5200',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickySpendBadgeText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#ffffff',
  },
  stickyHeartButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
