import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  REWARDS_ICONS,
  REWARDS_IMAGES,
  type RewardTier,
} from './rewardsSharedAssets';

type ScaleProps = { u: (n: number) => number };

export type TierModalContent = {
  tier: RewardTier;
  title: string;
  subtitle: string;
  unlockTitle: string;
  unlockDescription: string;
  spendCurrent: number;
  spendGoal: number;
  progressRatio: number;
  primaryButtonColor: string;
  headerGradient: readonly [string, string];
  unlockCardGradient?: readonly [string, string];
};

export const SILVER_TIER_MODAL: TierModalContent = {
  tier: 'silver',
  title: 'Silver Tier Locked',
  subtitle: 'Unlock Premium Features',
  unlockTitle: 'Unlock Silver Status',
  unlockDescription: 'Spend $400 on reward receipt scans this month (UTC).',
  spendCurrent: 0,
  spendGoal: 400,
  progressRatio: 0.17,
  primaryButtonColor: '#15110f',
  headerGradient: ['rgba(234, 235, 240, 0.4)', 'rgba(221, 237, 229, 0.4)'],
};

export const GOLD_TIER_MODAL: TierModalContent = {
  tier: 'gold',
  title: 'Gold Tier Locked',
  subtitle: 'Unlock Premium Features',
  unlockTitle: 'Unlock Gold Status',
  unlockDescription: 'Spend $800 on reward receipt scans this month (UTC).',
  spendCurrent: 0,
  spendGoal: 800,
  progressRatio: 0,
  primaryButtonColor: '#fe5200',
  headerGradient: ['#fff8f0', '#ffe8cc'],
  unlockCardGradient: ['#FFEFD0', '#FFC352'],
};

export function RewardsTierModalContent({
  u,
  bottomInset = 0,
  content,
  onEarnCoins,
  onExclusiveOffers,
  onGotIt,
}: ScaleProps & {
  bottomInset?: number;
  content: TierModalContent;
  onEarnCoins: () => void;
  onExclusiveOffers: () => void;
  onGotIt: () => void;
}) {
  const EarnIcon = REWARDS_ICONS.earnCoins;
  const OffersIcon = REWARDS_ICONS.exclusiveOffers;
  const coinImage =
    content.tier === 'gold' ? REWARDS_IMAGES.goldTierCoin : REWARDS_IMAGES.silverTierCoin;

  return (
    <View style={[styles.root, { paddingBottom: bottomInset }]}>
      <View style={[styles.handleWrap, { paddingTop: u(12) }]}>
        <View
          style={[
            styles.handle,
            { width: u(60), height: u(5), borderRadius: u(100) },
          ]}
        />
      </View>

      <LinearGradient
        colors={[...content.headerGradient]}
        style={[
          styles.mainCard,
          {
            width: u(385),
            height: u(320.8),
            borderRadius: u(20),
            alignSelf: 'center',
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: '#ffffff',
            marginTop: u(16),
          },
        ]}
      >
        <View
          style={[
            styles.hero,
            {
              height: u(174),
              justifyContent: 'center',
              alignItems: 'center',
              paddingTop: u(12),
            },
          ]}
        >
          <Image
            source={coinImage}
            style={{ width: Math.round(u(64)), height: Math.round(u(68)), alignSelf: 'center' }}
            resizeMode="contain"
            fadeDuration={0}
            accessibilityLabel={`${content.tier} tier coin`}
          />
          <Text
            style={[
              styles.heroTitle,
              { fontSize: u(22), lineHeight: u(28), marginTop: u(6) },
            ]}
          >
            {content.title}
          </Text>
          <Text
            style={[
              styles.heroSubtitle,
              { fontSize: u(13), lineHeight: u(16), marginTop: u(4) },
            ]}
          >
            {content.subtitle}
          </Text>
        </View>

        {content.unlockCardGradient ? (
          <LinearGradient
            colors={[...content.unlockCardGradient]}
            style={[
              styles.unlockCard,
              {
                width: u(384),
                height: u(146.8),
                alignSelf: 'center',
                borderRadius: u(20),
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.63)',
                paddingHorizontal: u(20),
                paddingVertical: u(16),
                justifyContent: 'center',
              },
            ]}
          >
            <UnlockCardBody u={u} content={content} darkText />
          </LinearGradient>
        ) : (
          <LinearGradient
            colors={['#EAEBF0', '#DDEDE5']}
            style={[
              styles.unlockCardPlain,
              {
                width: u(384),
                height: u(146.8),
                alignSelf: 'center',
                borderRadius: u(20),
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.63)',
                paddingHorizontal: u(20),
                paddingVertical: u(16),
                justifyContent: 'center',
              },
            ]}
          >
            <UnlockCardBody u={u} content={content} />
          </LinearGradient>
        )}
      </LinearGradient>

      <LinearGradient
        colors={['rgba(234, 235, 240, 0.2)', 'rgba(221, 224, 229, 0.2)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.actionsRow,
          {
            width: u(385),
            alignSelf: 'center',
            marginTop: u(16),
            borderRadius: u(15),
            height: u(82),
            borderWidth: 1,
            borderColor: 'rgba(229, 229, 229, 0.63)',
          },
        ]}
      >
        <Pressable
          onPress={onEarnCoins}
          accessibilityRole="button"
          accessibilityLabel="Scan a Receipt"
          style={[styles.actionHalf, { paddingVertical: u(12) }]}
        >
          <EarnIcon width={u(28)} height={u(28)} />
          <Text style={[styles.actionLabel, { fontSize: u(14), marginTop: u(8) }]}>
            Scan a Receipt
          </Text>
        </Pressable>
        <View style={[styles.actionDivider, { height: '100%' }]} />
        <Pressable
          onPress={onExclusiveOffers}
          accessibilityRole="button"
          accessibilityLabel="Exclusive offers"
          style={[styles.actionHalf, { paddingVertical: u(12) }]}
        >
          <OffersIcon width={u(28)} height={u(28)} />
          <Text style={[styles.actionLabel, { fontSize: u(14), marginTop: u(8) }]}>
            Exclusive Offers
          </Text>
        </Pressable>
      </LinearGradient>

      <Pressable
        onPress={onGotIt}
        accessibilityRole="button"
        accessibilityLabel="Got it"
        style={[
          styles.primaryButtonWrap,
          { width: u(385), alignSelf: 'center', marginTop: u(18), marginBottom: u(24) },
        ]}
      >
        <LinearGradient
          colors={
            content.primaryButtonColor === '#fe5200'
              ? ['#fe5200', '#fe5200']
              : ['#787878', '#020202']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.primaryButton,
            { height: u(60), borderRadius: u(13) },
          ]}
        >
          <Text
            style={[
              styles.primaryButtonText,
              { fontSize: u(16), letterSpacing: u(1) },
            ]}
          >
            GOT it
          </Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

function UnlockCardBody({
  u,
  content,
  darkText,
}: ScaleProps & { content: TierModalContent; darkText?: boolean }) {
  const textColor = darkText ? '#0f0f0f' : '#3f3f3f';
  const titleColor = darkText ? '#101010' : '#101010';
  const progressFill = darkText ? '#000000' : '#000000';
  const progressTrack = darkText ? '#ffffff' : '#ffffff';

  return (
    <>
      <Text
        style={[
          styles.unlockTitle,
          { fontSize: u(18), lineHeight: u(22), color: titleColor },
        ]}
      >
        {content.unlockTitle}
      </Text>
      <Text
        style={[
          styles.unlockDescription,
          { fontSize: u(12), lineHeight: u(16), marginTop: u(4), color: textColor },
        ]}
      >
        {content.unlockDescription}
      </Text>
      <View
        style={[
          styles.progressTrack,
          {
            marginTop: u(12),
            height: u(6),
            borderRadius: u(100),
            backgroundColor: progressTrack,
          },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${content.progressRatio * 100}%`,
              height: u(6),
              borderRadius: u(100),
              backgroundColor: progressFill,
            },
          ]}
        />
      </View>
      <View style={[styles.progressLabels, { marginTop: u(6) }]}>
        <Text style={[styles.progressLabel, { fontSize: u(12), color: textColor }]}>
          Spend progress :{' '}
          <Text style={styles.progressLabelBold}>
            ${content.spendCurrent}/${content.spendGoal}
          </Text>
        </Text>
        <Text style={[styles.progressLabelBold, { fontSize: u(12), color: textColor }]}>
          {content.spendGoal}
        </Text>
      </View>
    </>
  );
}

export function RewardsTierDetailSheet({
  u,
  visible,
  bottomInset,
  content,
  loading,
  onClose,
  onEarnCoins,
  onExclusiveOffers,
}: ScaleProps & {
  visible: boolean;
  bottomInset: number;
  content: TierModalContent | null;
  loading?: boolean;
  onClose: () => void;
  onEarnCoins: () => void;
  onExclusiveOffers: () => void;
}) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sheetStyles.root}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <Pressable
          style={sheetStyles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close tier details"
        />
        <View style={sheetStyles.host}>
          {loading || !content ? (
            <View style={[sheetStyles.loader, { paddingBottom: bottomInset }]}>
              <ActivityIndicator color="#FE5200" />
            </View>
          ) : (
            <RewardsTierModalContent
              u={u}
              bottomInset={bottomInset}
              content={content}
              onEarnCoins={onEarnCoins}
              onExclusiveOffers={onExclusiveOffers}
              onGotIt={onClose}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const sheetStyles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  host: {
    width: '100%',
  },
  loader: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingVertical: 48,
    alignItems: 'center',
  },
});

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
  mainCard: {
    overflow: 'hidden',
  },
  hero: {
    alignItems: 'center',
  },
  heroTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#101010',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  heroSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  unlockCard: {
    overflow: 'hidden',
  },
  unlockCardPlain: {
    overflow: 'hidden',
  },
  unlockTitle: {
    fontFamily: FIGMA_FONT.medium,
    textTransform: 'capitalize',
  },
  unlockDescription: {
    fontFamily: FIGMA_FONT.regular,
  },
  progressTrack: {
    overflow: 'hidden',
  },
  progressFill: {},
  progressLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontFamily: FIGMA_FONT.regular,
  },
  progressLabelBold: {
    fontFamily: FIGMA_FONT.semibold,
  },
  actionsRow: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  actionHalf: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: '#ececec',
    alignSelf: 'center',
  },
  actionLabel: {
    fontFamily: FIGMA_FONT.regular,
    color: '#000000',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  primaryButtonWrap: {},
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
    textTransform: 'uppercase',
  },
});
