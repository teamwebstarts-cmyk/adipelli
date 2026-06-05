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
        top: topInset + u(L.headerTop - 47),
        left: u(L.headerSide),
        right: u(L.headerSide),
        alignItems: 'center',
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
        hitSlop={8}
        style={[
          styles.heroShareButton,
          {
            width: u(L.headerButtonSize),
            height: u(L.headerButtonSize),
          },
        ]}
      >
        <ShareIcon width={u(26)} height={u(28)} />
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

export function ProductDetailPointsProgress({
  u,
  deal,
}: ScaleProps & { deal: ProductDetailData }) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const remaining = Math.max(deal.progressTarget - deal.progressCurrent, 0);
  const fillRatio = Math.min(
    deal.progressTarget > 0 ? deal.progressCurrent / deal.progressTarget : 0,
    1,
  );

  return (
    <View style={{ marginBottom: u(20) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: u(8) }}>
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
            width: u(L.contentWidth * fillRatio),
            height: '100%',
            borderRadius: u(L.progressBarRadius),
            backgroundColor: L.progressFillColor,
          }}
        />
      </View>
    </View>
  );
}

export function ProductDetailRedemptionInfo({
  u,
  deal,
}: ScaleProps & { deal: ProductDetailData }) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const Bullet = PRODUCT_DETAIL_ICONS.bullet;

  return (
    <View style={{ marginBottom: u(24) }}>
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.sectionTitleSize),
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
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Bullet
            width={u(L.sectionBulletSize)}
            height={u(L.sectionBulletSize)}
            style={{ marginRight: u(L.sectionBulletGap) }}
          />
          <Text style={[styles.infoLine, { fontSize: u(16), lineHeight: u(L.infoLineHeight) }]}>
            <Text style={styles.infoLabel}>Valid until:</Text>
            {` ${deal.validUntil}`}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Bullet
          width={u(L.sectionBulletSize)}
          height={u(L.sectionBulletSize)}
          style={{ marginRight: u(L.sectionBulletGap) }}
        />
        <Text style={[styles.infoLine, { fontSize: u(16), lineHeight: u(L.infoLineHeight) }]}>
          <Text style={styles.infoLabel}>Limit:</Text>
          {` ${deal.limit}`}
        </Text>
      </View>

    </View>
  );
}

export function ProductDetailFullWidthDivider({
  u,
  screenWidth,
}: ScaleProps & { screenWidth: number }) {
  const L = PRODUCT_DETAIL_LAYOUT;

  return (
    <View
      style={{
        width: screenWidth,
        marginLeft: u(L.fullWidthDividerLeft) - u(L.contentPadX),
        height: u(L.fullWidthDividerHeight),
        backgroundColor: L.sectionDividerColor,
        marginBottom: u(20),
      }}
    />
  );
}

export function ProductDetailChallengeCard({
  u,
  deal,
}: ScaleProps & { deal: ProductDetailData }) {
  const L = PRODUCT_DETAIL_LAYOUT;
  const ActiveRing = PRODUCT_DETAIL_ICONS.challengeStepActiveRing;
  const InactiveRing = PRODUCT_DETAIL_ICONS.challengeStepInactiveRing;
  const steps = deal.challengeRedemptions;
  const completed = deal.challengeCompleted;
  const stepSpacing = L.challengeStepSize + L.challengeStepGap;
  const trackWidth = steps > 1 ? (steps - 1) * stepSpacing : 0;
  const orangeWidth =
    completed >= steps
      ? trackWidth
      : completed > 0
        ? (completed - 0.5) * stepSpacing
        : 0;

  return (
    <View style={{ marginBottom: u(28), alignItems: 'center' }}>
      <LinearGradient
        colors={[...L.challengeGradient]}
        locations={[0, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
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

          <View
            style={{
              position: 'relative',
              height: u(L.challengeStepSize),
              justifyContent: 'center',
            }}
          >
            {trackWidth > 0 ? (
              <>
                <View
                  style={{
                    position: 'absolute',
                    left: u(L.challengeStepSize / 2),
                    width: u(trackWidth),
                    top: u(L.challengeStepSize / 2 - 1),
                    height: u(2),
                    borderRadius: u(100),
                    backgroundColor: '#ffffff',
                    zIndex: 0,
                  }}
                />
                {orangeWidth > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      left: u(L.challengeStepSize / 2),
                      width: u(orangeWidth),
                      top: u(L.challengeStepSize / 2 - 1),
                      height: u(2),
                      borderRadius: u(100),
                      backgroundColor: FIGMA_COLORS.primary,
                      zIndex: 1,
                    }}
                  />
                ) : null}
              </>
            ) : null}

            <View style={{ flexDirection: 'row', alignItems: 'center', zIndex: 2 }}>
              {Array.from({ length: steps }).map((_, index) => {
                const active = index < completed;
                const Ring = active ? ActiveRing : InactiveRing;
                return (
                  <View
                    key={`step-${index}`}
                    style={{
                      marginRight: index < steps - 1 ? u(L.challengeStepGap) : 0,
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
}: ScaleProps & {
  title: string;
  items: readonly string[];
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  showLineChecks?: boolean;
}) {
  const LineCheck = PRODUCT_DETAIL_ICONS.listCheck;
  const L = PRODUCT_DETAIL_LAYOUT;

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

      <View>
        {items.map((item) => (
          <View
            key={item}
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              minHeight: u(L.sectionBodyLineHeight),
            }}
          >
            {showLineChecks ? (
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
            ) : null}
            <Text style={[lineTextStyle, { flex: 1 }]}>{item}</Text>
          </View>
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
  heroShareButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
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
