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
  REFERRAL_HISTORY_ICONS,
  REFERRAL_HISTORY_IMAGES,
  REFERRAL_HISTORY_LAYOUT,
  REFERRAL_HISTORY_STATUS_STYLES,
  type ReferralHistoryItem,
  type ReferralHistoryStatus,
} from './referralHistoryScreenAssets';

type ScaleProps = { u: (n: number) => number };

type SvgIcon = React.ComponentType<{ width?: number; height?: number }>;

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

const CARD_GRADIENT = ['#ffffff', '#fffdfb'] as const;
const SUMMARY_GRADIENT = ['#ffffff', '#ffe6d5'] as const;

function statusLabel(status: ReferralHistoryStatus) {
  const copy = REFERRAL_HISTORY_COPY;
  if (status === 'pending') return copy.statusPending;
  if (status === 'in_progress') return copy.statusInProgress;
  return copy.statusCompleted;
}

function signedUpStepIcon(status: ReferralHistoryStatus): SvgIcon {
  if (status === 'in_progress') return REFERRAL_HISTORY_ICONS.stepCheckBlue;
  if (status === 'pending') return REFERRAL_HISTORY_ICONS.stepCheckYellow;
  return REFERRAL_HISTORY_ICONS.stepCheckGreen;
}

function firstScanStepIcon(item: ReferralHistoryItem): SvgIcon {
  if (item.firstScanComplete) return REFERRAL_HISTORY_ICONS.stepCheckGreen;
  return REFERRAL_HISTORY_ICONS.stepEmpty;
}

function SummaryMetricColumn({
  u,
  Icon,
  iconWidth,
  iconHeight,
  tileBg,
  tileBorder,
  value,
  label,
}: ScaleProps & {
  Icon: SvgIcon;
  iconWidth: number;
  iconHeight: number;
  tileBg: string;
  tileBorder: string;
  value: string | number;
  label: string;
}) {
  const L = REFERRAL_HISTORY_LAYOUT;

  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: u(L.summaryIconTileSize),
          height: u(L.summaryIconTileSize),
          borderRadius: u(L.summaryIconTileRadius),
          backgroundColor: tileBg,
          borderWidth: 1,
          borderColor: tileBorder,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon width={u(iconWidth)} height={u(iconHeight)} />
      </View>
      <View style={{ marginLeft: u(L.summaryIconTextGap) }}>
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
          {value}
        </Text>
        <Text
          style={{
            marginTop: u(L.summaryValueLabelGap),
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(L.summaryLabelSize),
            lineHeight: u(L.summaryLabelLineHeight),
            color: '#0a0a0a',
            textTransform: 'uppercase',
            ...androidFont,
          }}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

function ReferralHistoryStepGroup({
  u,
  label,
  Icon,
  shrink,
}: ScaleProps & { label: string; Icon: SvgIcon; shrink?: boolean }) {
  const L = REFERRAL_HISTORY_LAYOUT;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: u(L.stepIconLabelGap),
        flexShrink: shrink ? 1 : 0,
        maxWidth: shrink ? u(92) : undefined,
      }}
    >
      <Icon width={u(L.stepIconSize)} height={u(L.stepIconSize)} />
      <Text
        numberOfLines={1}
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.stepLabelSize),
          lineHeight: u(L.stepLabelLineHeight),
          color: L.stepLabelColor,
          opacity: 0.7,
          flexShrink: 1,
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

      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
        <SummaryMetricColumn
          u={u}
          Icon={REFERRAL_HISTORY_ICONS.totalReferral}
          iconWidth={L.summaryTotalIconWidth}
          iconHeight={L.summaryTotalIconHeight}
          tileBg="#ffefe8"
          tileBorder="#ffdece"
          value={totalReferrals}
          label={copy.totalReferralLabel}
        />
        <SummaryMetricColumn
          u={u}
          Icon={REFERRAL_HISTORY_ICONS.completeChart}
          iconWidth={L.summaryCompleteIconSize}
          iconHeight={L.summaryCompleteIconSize}
          tileBg="#dbffe2"
          tileBorder="#baf4c6"
          value={completeCount}
          label={copy.completeLabel}
        />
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
  const SignedUpIcon = signedUpStepIcon(item.status);
  const FirstScanIcon = firstScanStepIcon(item);

  return (
    <View
      style={{
        width: u(L.contentWidth),
        minHeight: u(L.cardMinHeight),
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
          paddingTop: u(L.topSectionPadTop),
          paddingBottom: u(L.topSectionPadBottom),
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
          minHeight: u(L.stepRowMinHeight),
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: u(L.stepRowPadLeft),
          paddingRight: u(14),
          paddingTop: u(L.stepRowPadTop),
          paddingBottom: u(L.stepRowPadBottom),
        }}
      >
        <ReferralHistoryStepGroup u={u} label={copy.stepSignedUp} Icon={SignedUpIcon} />

        <View
          style={{
            marginHorizontal: u(L.stepGroupGap),
            width: u(L.progressLineWidth),
            height: u(L.progressLineHeight),
            borderRadius: u(100),
            backgroundColor: item.progressLineGreen ? L.progressLineGreen : L.progressLineGrey,
            flexShrink: 0,
          }}
        />

        <ReferralHistoryStepGroup u={u} label={copy.stepFirstScan} Icon={FirstScanIcon} shrink />

        <View style={{ flex: 1, minWidth: u(6) }} />

        <View
          style={{
            minWidth: u(L.statusBadgeMinWidth),
            height: u(L.statusBadgeHeight),
            borderRadius: u(L.statusBadgeRadius),
            backgroundColor: statusStyle.badgeBg,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: u(L.statusBadgePadHorizontal),
            flexShrink: 0,
          }}
        >
          <Text
            numberOfLines={1}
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
