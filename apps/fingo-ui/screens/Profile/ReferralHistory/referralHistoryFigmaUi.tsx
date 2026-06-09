import React from 'react';
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  REFERRAL_HISTORY_COPY,
  REFERRAL_HISTORY_IMAGES,
  REFERRAL_HISTORY_LAYOUT,
  REFERRAL_HISTORY_STATUS_STYLES,
  type ReferralHistoryItem,
  type ReferralHistorySignedUpVariant,
  type ReferralHistoryStatus,
} from './referralHistoryScreenAssets';

type ScaleProps = { u: (n: number) => number };

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

const CARD_GRADIENT = ['#ffffff', '#fffdfb'] as const;
const SUMMARY_GRADIENT = ['#ffffff', '#ffe6d5'] as const;

function signedUpCheckSource(variant: ReferralHistorySignedUpVariant) {
  if (variant === 'orange') return REFERRAL_HISTORY_IMAGES.checkOrange;
  if (variant === 'blue') return REFERRAL_HISTORY_IMAGES.checkBlue;
  return REFERRAL_HISTORY_IMAGES.checkGreen;
}

function statusLabel(status: ReferralHistoryStatus) {
  const copy = REFERRAL_HISTORY_COPY;
  if (status === 'pending') return copy.statusPending;
  if (status === 'in_progress') return copy.statusInProgress;
  return copy.statusCompleted;
}

function ReferralStepIcon({
  u,
  source,
}: ScaleProps & { source: number }) {
  const L = REFERRAL_HISTORY_LAYOUT;
  return (
    <Image
      source={source}
      style={{ width: u(L.stepIconSize), height: u(L.stepIconSize) }}
      resizeMode="contain"
      accessibilityLabel=""
    />
  );
}

function ReferralHistoryStepColumn({
  u,
  label,
  iconSource,
}: ScaleProps & { label: string; iconSource: number }) {
  const L = REFERRAL_HISTORY_LAYOUT;
  return (
    <View style={{ alignItems: 'center', width: u(72) }}>
      <ReferralStepIcon u={u} source={iconSource} />
      <Text
        style={{
          marginTop: u(4),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.stepLabelSize),
          lineHeight: u(L.stepLabelLineHeight),
          color: L.stepLabelColor,
          opacity: 0.7,
          textAlign: 'center',
          ...androidFont,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function ReferralHistorySummaryCard({
  u,
  totalReferrals,
  completeCount,
}: ScaleProps & { totalReferrals: number; completeCount: string }) {
  const L = REFERRAL_HISTORY_LAYOUT;
  const copy = REFERRAL_HISTORY_COPY;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        height: u(L.summaryCardHeight),
        alignSelf: 'center',
        borderRadius: u(L.summaryCardRadius),
        borderWidth: 1,
        borderColor: L.summaryCardBorderColor,
        overflow: 'hidden',
        marginBottom: u(L.listTopGap),
      }}
    >
      <LinearGradient
        colors={[...SUMMARY_GRADIENT]}
        start={{ x: 0.15, y: 0.2 }}
        end={{ x: 0.85, y: 0.85 }}
        style={StyleSheet.absoluteFillObject}
      />

      <View
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          bottom: 0,
          width: 1,
          backgroundColor: L.summaryDividerColor,
        }}
      />

      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ flex: 1, paddingLeft: u(38.12 - L.contentPadX), justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(8) }}>
            <View
              style={{
                width: u(L.summaryIconTileSize),
                height: u(L.summaryIconTileSize),
                borderRadius: u(L.summaryIconTileRadius),
                backgroundColor: '#ffefe8',
                borderWidth: 1,
                borderColor: '#ffdece',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Image
                source={REFERRAL_HISTORY_IMAGES.totalReferralIcon}
                style={{ width: u(21.945), height: u(24.415) }}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(L.summaryValueSize),
                  lineHeight: u(L.summaryValueLineHeight),
                  color: '#191818',
                  letterSpacing: u(0.27),
                  textTransform: 'uppercase',
                  ...androidFont,
                }}
              >
                {totalReferrals}
              </Text>
              <Text
                style={{
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(L.summaryLabelSize),
                  lineHeight: u(L.summaryLabelLineHeight),
                  color: '#0a0a0a',
                  textTransform: 'uppercase',
                  ...androidFont,
                }}
              >
                {copy.totalReferralLabel}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flex: 1, paddingLeft: u(16), justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(8) }}>
            <View
              style={{
                width: u(L.summaryIconTileSize),
                height: u(L.summaryIconTileSize),
                borderRadius: u(L.summaryIconTileRadius),
                backgroundColor: '#dbffe2',
                borderWidth: 1,
                borderColor: '#baf4c6',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Image
                source={REFERRAL_HISTORY_IMAGES.completeChartIcon}
                style={{ width: u(19.292), height: u(19.292) }}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(L.summaryValueSize),
                  lineHeight: u(L.summaryValueLineHeight),
                  color: '#191818',
                  letterSpacing: u(0.27),
                  textTransform: 'uppercase',
                  ...androidFont,
                }}
              >
                {completeCount}
              </Text>
              <Text
                style={{
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(L.summaryLabelSize),
                  lineHeight: u(L.summaryLabelLineHeight),
                  color: '#0a0a0a',
                  textTransform: 'uppercase',
                  ...androidFont,
                }}
              >
                {copy.completeLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

export function ReferralHistoryItemCard({
  u,
  item,
}: ScaleProps & { item: ReferralHistoryItem }) {
  const L = REFERRAL_HISTORY_LAYOUT;
  const copy = REFERRAL_HISTORY_COPY;
  const statusStyle = REFERRAL_HISTORY_STATUS_STYLES[item.status];
  const scanIcon = item.firstScanComplete
    ? REFERRAL_HISTORY_IMAGES.checkGreen
    : REFERRAL_HISTORY_IMAGES.stepEmpty;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        height: u(L.cardHeight),
        alignSelf: 'center',
        borderRadius: u(L.cardRadius),
        borderWidth: 1,
        borderColor: L.cardBorderColor,
        overflow: 'hidden',
        marginBottom: u(L.cardGap),
      }}
    >
      <LinearGradient
        colors={[...CARD_GRADIENT]}
        start={{ x: 0.15, y: 0.2 }}
        end={{ x: 0.85, y: 0.85 }}
        style={StyleSheet.absoluteFillObject}
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: u(14),
          paddingTop: u(14),
          paddingBottom: u(12),
        }}
      >
        <View
          style={{
            width: u(L.avatarSize),
            height: u(L.avatarSize),
            borderRadius: u(L.avatarSize / 2),
            borderWidth: 1,
            borderColor: L.avatarBorderColor,
            overflow: 'hidden',
            backgroundColor: '#eeeeee',
          }}
        >
          <Image
            source={REFERRAL_HISTORY_IMAGES.avatar}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
            accessibilityLabel={`${item.name} avatar`}
          />
        </View>

        <View style={{ flex: 1, marginLeft: u(12), marginRight: u(8) }}>
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.nameSize),
              lineHeight: u(L.nameLineHeight),
              color: L.nameColor,
              ...androidFont,
            }}
          >
            {item.name}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.timeSize),
              lineHeight: u(L.timeLineHeight),
              color: L.timeColor,
              opacity: 0.7,
              marginTop: u(2),
              ...androidFont,
            }}
          >
            {item.timeAgo}
          </Text>
        </View>

        {item.amount ? (
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.amountSize),
              lineHeight: u(L.amountLineHeight),
              color: L.amountColor,
              ...androidFont,
            }}
          >
            {item.amount}
          </Text>
        ) : null}
      </View>

      <View
        style={{
          height: 1,
          backgroundColor: L.rowDividerColor,
          marginHorizontal: u(0.81),
        }}
      />

      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'flex-start',
          paddingHorizontal: u(14),
          paddingTop: u(10),
          paddingBottom: u(12),
        }}
      >
        <ReferralHistoryStepColumn
          u={u}
          label={copy.stepSignedUp}
          iconSource={signedUpCheckSource(item.signedUpVariant)}
        />

        <View
          style={{
            marginTop: u(7),
            width: u(L.progressLineWidth),
            height: u(L.progressLineHeight),
            borderRadius: u(100),
            backgroundColor: item.progressLineGreen ? L.progressLineGreen : L.progressLineGrey,
          }}
        />

        <ReferralHistoryStepColumn u={u} label={copy.stepFirstScan} iconSource={scanIcon} />

        <View style={{ flex: 1 }} />

        <View
          style={{
            marginTop: u(2),
            width: u(L.statusBadgeWidth),
            height: u(L.statusBadgeHeight),
            borderRadius: u(L.statusBadgeRadius),
            backgroundColor: statusStyle.badgeBg,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: u(8),
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(statusStyle.fontSize),
              lineHeight: u(L.statusBadgeTextLineHeight),
              color: statusStyle.badgeText,
              opacity: item.status === 'completed' ? 0.7 : 1,
              textAlign: 'center',
              ...androidFont,
            }}
          >
            {statusLabel(item.status)}
          </Text>
        </View>
      </View>
    </View>
  );
}
