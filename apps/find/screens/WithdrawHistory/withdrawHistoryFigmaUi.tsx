import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  WITHDRAW_HISTORY_COPY,
  WITHDRAW_HISTORY_ICONS,
  WITHDRAW_HISTORY_LAYOUT,
  WITHDRAW_HISTORY_STATUS_STYLES,
  type WithdrawHistoryFilter,
  type WithdrawHistoryStatusKey,
} from './withdrawHistoryScreenAssets';
import type { WithdrawalRecord } from '@/services';

type ScaleProps = { u: (n: number) => number };
type SvgIcon = React.ComponentType<{ width?: number; height?: number }>;

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const SUMMARY_GRADIENT = ['#ffffff', '#ffe6d5'] as const;
const CARD_GRADIENT = ['#ffffff', '#fffdfb'] as const;

// ─── Status helpers ──────────────────────────────────────────────────────────

function normalizeStatus(record: WithdrawalRecord): WithdrawHistoryStatusKey {
  if (record.status === 'completed' || record.status === 'failed') {
    return record.status;
  }
  if (record.status === 'processing') return 'processing';
  return 'pending';
}

function statusLabel(status: WithdrawHistoryStatusKey): string {
  const copy = WITHDRAW_HISTORY_COPY;
  if (status === 'completed') return copy.statusCompleted;
  if (status === 'processing') return copy.statusProcessing;
  if (status === 'failed') return copy.statusFailed;
  return copy.statusPending;
}

function statusIcon(status: WithdrawHistoryStatusKey): SvgIcon {
  const I = WITHDRAW_HISTORY_ICONS;
  if (status === 'completed') return I.statusCompleted;
  if (status === 'processing') return I.statusProcessing;
  if (status === 'failed') return I.statusFailed;
  return I.statusPending;
}

function methodIcon(methodHint: string | undefined): SvgIcon {
  const I = WITHDRAW_HISTORY_ICONS;
  if (!methodHint) return I.methodPayPal;
  const lower = methodHint.toLowerCase();
  if (lower.includes('bank')) return I.methodBank;
  return I.methodPayPal;
}

function methodLabel(methodHint: string | undefined): string {
  const copy = WITHDRAW_HISTORY_COPY;
  if (!methodHint) return copy.methodPaypal;
  const lower = methodHint.toLowerCase();
  if (lower.includes('bank')) return copy.methodBank;
  return copy.methodPaypal;
}

function formatAmount(amount: number): string {
  const sign = '-';
  return `${sign}$${amount.toFixed(2)}`;
}

function formatTimeAgo(dateString: string): string {
  const copy = WITHDRAW_HISTORY_COPY;
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '—';
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diff < 60) return copy.toastJustNow;
  if (diff < 3600) return copy.toastMinutesAgo(Math.floor(diff / 60));
  if (diff < 86400) return copy.toastHoursAgo(Math.floor(diff / 3600));
  const days = Math.floor(diff / 86400);
  if (days === 1) return copy.toastOneDayAgo;
  if (days < 7) return copy.toastDaysAgo(days);
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? copy.toastOneWeekAgo : copy.toastWeeksAgo(weeks);
}

// ─── Summary Metric Column ──────────────────────────────────────────────────

function SummaryMetricColumn({
  u,
  Icon,
  iconWidth,
  iconHeight,
  tileBg,
  tileBorder,
  value,
  label,
  columnFlex = 1,
  padLeft = 0,
  padRight = 0,
}: ScaleProps & {
  Icon: SvgIcon;
  iconWidth: number;
  iconHeight: number;
  tileBg: string;
  tileBorder: string;
  value: string | number;
  label: string;
  columnFlex?: number;
  padLeft?: number;
  padRight?: number;
}) {
  const L = WITHDRAW_HISTORY_LAYOUT;
  return (
    <View
      style={{
        flex: columnFlex,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingLeft: u(padLeft),
        paddingRight: u(padRight),
      }}
    >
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
          flexShrink: 0,
        }}
      >
        <Icon width={u(iconWidth)} height={u(iconHeight)} />
      </View>
      <View style={{ marginLeft: u(L.summaryIconTextGap), flexShrink: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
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
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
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

// ─── Summary Card ───────────────────────────────────────────────────────────

export function WithdrawHistorySummaryCard({
  u,
  totalWithdrawn,
  pendingCount,
}: ScaleProps & { totalWithdrawn: string; pendingCount: number }) {
  const L = WITHDRAW_HISTORY_LAYOUT;
  const copy = WITHDRAW_HISTORY_COPY;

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
          left: `${(L.summaryTotalColumnFlex / (L.summaryTotalColumnFlex + L.summaryPendingColumnFlex)) * 100}%`,
          top: 0,
          bottom: 0,
          width: 1,
          backgroundColor: L.summaryDividerColor,
        }}
      />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
        <SummaryMetricColumn
          u={u}
          columnFlex={L.summaryTotalColumnFlex}
          padLeft={L.summaryTotalColumnPadLeft}
          padRight={L.summaryTotalColumnPadRight}
          Icon={WITHDRAW_HISTORY_ICONS.totalWithdrawn}
          iconWidth={L.summaryTotalIconWidth}
          iconHeight={L.summaryTotalIconHeight}
          tileBg="#ffefe8"
          tileBorder="#ffdece"
          value={totalWithdrawn}
          label={copy.totalWithdrawnLabel}
        />
        <SummaryMetricColumn
          u={u}
          columnFlex={L.summaryPendingColumnFlex}
          padLeft={L.summaryPendingColumnPadLeft}
          padRight={L.summaryPendingColumnPadRight}
          Icon={WITHDRAW_HISTORY_ICONS.pendingCount}
          iconWidth={L.summaryPendingIconSize}
          iconHeight={L.summaryPendingIconSize}
          tileBg="#ffecdb"
          tileBorder="#ffdece"
          value={pendingCount}
          label={copy.pendingLabel}
        />
      </View>
    </View>
  );
}

// ─── Filter Bar (All / Pending / Completed) ─────────────────────────────────

export function WithdrawHistoryFilterBar({
  u,
  active,
  onChange,
}: ScaleProps & {
  active: WithdrawHistoryFilter;
  onChange: (next: WithdrawHistoryFilter) => void;
}) {
  const L = WITHDRAW_HISTORY_LAYOUT;
  const copy = WITHDRAW_HISTORY_COPY;
  const filters: { key: WithdrawHistoryFilter; label: string }[] = [
    { key: 'all', label: copy.filterAll },
    { key: 'pending', label: copy.filterPending },
    { key: 'completed', label: copy.filterCompleted },
  ];

  return (
    <View
      style={{
        width: u(L.contentWidth),
        height: u(L.filterBarHeight),
        alignSelf: 'center',
        borderRadius: u(L.filterBarRadius),
        backgroundColor: L.filterBarBg,
        borderWidth: 1,
        borderColor: L.filterBarBorder,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: u(L.filterBarPadX),
        marginBottom: u(L.filterBarMarginBottom),
      }}
      accessibilityRole="tablist"
    >
      {filters.map((f) => {
        const isActive = active === f.key;
        return (
          <Pressable
            key={f.key}
            onPress={() => onChange(f.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`Filter ${f.label}`}
            style={{
              flex: 1,
              height: u(L.filterBarHeight - 10),
              borderRadius: u(L.filterPillRadius),
              backgroundColor: isActive ? L.filterPillActiveBg : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontFamily: isActive ? FIGMA_FONT.semibold : FIGMA_FONT.medium,
                fontSize: u(L.filterLabelSize),
                lineHeight: u(L.filterLabelLineHeight),
                color: isActive
                  ? L.filterPillTextActive
                  : L.filterPillTextInactive,
                ...androidFont,
              }}
            >
              {f.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ─── Status Badge ───────────────────────────────────────────────────────────

function StatusBadge({
  u,
  status,
}: ScaleProps & { status: WithdrawHistoryStatusKey }) {
  const L = WITHDRAW_HISTORY_LAYOUT;
  const style = WITHDRAW_HISTORY_STATUS_STYLES[status];
  const Icon = statusIcon(status);

  return (
    <View
      style={{
        minWidth: u(L.statusBadgeMinWidth),
        height: u(L.statusBadgeHeight),
        borderRadius: u(L.statusBadgeRadius),
        backgroundColor: style.badgeBg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: u(L.statusBadgePadHorizontal),
        gap: u(L.filterLabelGap),
        flexShrink: 0,
      }}
    >
      <Icon width={u(L.statusBadgeTextSize + 1)} height={u(L.statusBadgeTextSize + 1)} />
      <Text
        numberOfLines={1}
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.statusBadgeTextSize),
          lineHeight: u(L.statusBadgeTextLineHeight),
          color: style.badgeText,
          textAlign: 'center',
          ...androidFont,
        }}
      >
        {statusLabel(status)}
      </Text>
    </View>
  );
}

// ─── Item Card ──────────────────────────────────────────────────────────────

export function WithdrawHistoryItemCard({
  u,
  record,
  onCancel,
  cancelInFlight,
}: ScaleProps & {
  record: WithdrawalRecord;
  onCancel?: (record: WithdrawalRecord) => void;
  cancelInFlight?: boolean;
}) {
  const L = WITHDRAW_HISTORY_LAYOUT;
  const copy = WITHDRAW_HISTORY_COPY;

  const status = normalizeStatus(record);
  const isCancellable = status === 'pending';
  const MethodIcon = methodIcon(record.bankAccountMask);
  const methodText = methodLabel(record.bankAccountMask);
  const timeDisplay = formatTimeAgo(record.createdAt);
  const amountDisplay = formatAmount(record.amount);
  const coinsLine =
    record.coinsDebited != null && record.coinsDebited > 0
      ? `${record.coinsDebited.toLocaleString()} coins`
      : null;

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

      {/* Top row: method icon tile, method label, time, amount */}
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
            width: u(L.methodIconTileSize),
            height: u(L.methodIconTileSize),
            borderRadius: u(L.methodIconTileRadius),
            borderWidth: 1,
            borderColor: L.methodIconTileBorder,
            backgroundColor: L.methodIconTileBg,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <MethodIcon width={u(L.methodIconSize)} height={u(L.methodIconSize)} />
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
            {methodText}
          </Text>
          <Text
            numberOfLines={1}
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
            {timeDisplay}
          </Text>
          {coinsLine ? (
            <Text
              numberOfLines={1}
              style={{
                fontFamily: FIGMA_FONT.regular,
                fontSize: u(11),
                lineHeight: u(14),
                color: L.timeColor,
                opacity: 0.65,
                marginTop: u(2),
                ...androidFont,
              }}
            >
              {coinsLine}
            </Text>
          ) : null}
        </View>

        <Text
          numberOfLines={1}
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.amountSize),
            lineHeight: u(L.amountLineHeight),
            color: L.amountDebitColor,
            flexShrink: 0,
            ...androidFont,
          }}
        >
          {amountDisplay}
        </Text>
      </View>

      {/* Divider */}
      <View
        style={{
          height: 1,
          backgroundColor: L.rowDividerColor,
          marginHorizontal: u(0.81),
        }}
      />

      {/* Bottom row: status badge + optional cancel button */}
      <View
        style={{
          minHeight: u(L.statusBadgeHeight + 16),
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: u(L.bottomRowPadLeft),
          paddingRight: u(14),
          paddingTop: u(L.bottomRowPadTop),
          paddingBottom: u(L.bottomRowPadBottom),
        }}
      >
        <StatusBadge u={u} status={status} />

        <View style={{ flex: 1 }} />

        {isCancellable && onCancel ? (
          <Pressable
            onPress={() => onCancel(record)}
            disabled={cancelInFlight}
            accessibilityRole="button"
            accessibilityLabel={copy.cancelButton}
            style={({ pressed }) => [
              {
                height: u(L.cancelBtnHeight),
                borderRadius: u(L.cancelBtnRadius),
                borderWidth: 1,
                borderColor: '#FECACA',
                backgroundColor: '#FEF2F2',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: u(L.cancelBtnPadHorizontal),
                opacity: pressed || cancelInFlight ? 0.7 : 1,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(L.cancelBtnTextSize),
                lineHeight: u(L.cancelBtnTextLineHeight),
                color: '#EF4444',
                ...androidFont,
              }}
            >
              {copy.cancelButton}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

// ─── Skeleton shimmer ───────────────────────────────────────────────────────

function useShimmer(): Animated.Value {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [anim]);
  return anim;
}

function ShimmerBox({
  u,
  width,
  height,
  borderRadius = 8,
  shimmer,
  style,
}: ScaleProps & {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  shimmer: Animated.Value;
  style?: any;
}) {
  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1],
  });
  return (
    <Animated.View
      style={[
        {
          width: typeof width === 'number' ? u(width) : width,
          height: typeof height === 'number' ? u(height) : height,
          borderRadius: u(borderRadius),
          backgroundColor: '#f0f0f0',
          opacity,
        },
        style,
      ]}
    />
  );
}

export function WithdrawHistorySummarySkeleton({
  u,
  shimmer,
}: ScaleProps & { shimmer: Animated.Value }) {
  const L = WITHDRAW_HISTORY_LAYOUT;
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
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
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
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <ShimmerBox
          u={u}
          width={L.summaryIconTileSize}
          height={L.summaryIconTileSize}
          borderRadius={L.summaryIconTileRadius}
          shimmer={shimmer}
        />
        <View style={{ marginLeft: u(L.summaryIconTextGap), gap: u(4) }}>
          <ShimmerBox u={u} width={42} height={18} borderRadius={4} shimmer={shimmer} />
          <ShimmerBox u={u} width={72} height={10} borderRadius={3} shimmer={shimmer} />
        </View>
      </View>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <ShimmerBox
          u={u}
          width={L.summaryIconTileSize}
          height={L.summaryIconTileSize}
          borderRadius={L.summaryIconTileRadius}
          shimmer={shimmer}
        />
        <View style={{ marginLeft: u(L.summaryIconTextGap), gap: u(4) }}>
          <ShimmerBox u={u} width={20} height={18} borderRadius={4} shimmer={shimmer} />
          <ShimmerBox u={u} width={48} height={10} borderRadius={3} shimmer={shimmer} />
        </View>
      </View>
    </View>
  );
}

export function WithdrawHistoryItemSkeleton({
  u,
  shimmer,
}: ScaleProps & { shimmer: Animated.Value }) {
  const L = WITHDRAW_HISTORY_LAYOUT;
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
        backgroundColor: '#ffffff',
      }}
    >
      {/* Top row: method tile + method label + amount */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: u(14),
          paddingTop: u(L.topSectionPadTop),
          paddingBottom: u(L.topSectionPadBottom),
        }}
      >
        <ShimmerBox
          u={u}
          width={L.methodIconTileSize}
          height={L.methodIconTileSize}
          borderRadius={L.methodIconTileRadius}
          shimmer={shimmer}
        />
        <View style={{ flex: 1, marginLeft: u(12), gap: u(6) }}>
          <ShimmerBox u={u} width={100} height={12} borderRadius={4} shimmer={shimmer} />
          <ShimmerBox u={u} width={60} height={10} borderRadius={3} shimmer={shimmer} />
        </View>
        <ShimmerBox u={u} width={50} height={14} borderRadius={4} shimmer={shimmer} />
      </View>

      {/* Divider */}
      <View
        style={{
          height: 1,
          backgroundColor: L.rowDividerColor,
          marginHorizontal: u(0.81),
        }}
      />

      {/* Bottom row: status badge placeholder */}
      <View
        style={{
          minHeight: u(L.statusBadgeHeight + 16),
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: u(L.bottomRowPadLeft),
          paddingRight: u(14),
          paddingTop: u(L.bottomRowPadTop),
          paddingBottom: u(L.bottomRowPadBottom),
        }}
      >
        <ShimmerBox
          u={u}
          width={L.statusBadgeMinWidth}
          height={L.statusBadgeHeight}
          borderRadius={L.statusBadgeRadius}
          shimmer={shimmer}
        />
      </View>
    </View>
  );
}

export function WithdrawHistorySkeleton({ u }: ScaleProps) {
  const L = WITHDRAW_HISTORY_LAYOUT;
  const shimmer = useShimmer();
  return (
    <View style={{ flex: 1 }}>
      <WithdrawHistorySummarySkeleton u={u} shimmer={shimmer} />
      <View
        style={{
          width: u(L.contentWidth),
          alignSelf: 'center',
          height: u(L.filterBarHeight),
          marginBottom: u(L.filterBarMarginBottom),
        }}
      >
        <ShimmerBox
          u={u}
          width={L.contentWidth}
          height={L.filterBarHeight}
          borderRadius={L.filterBarRadius}
          shimmer={shimmer}
        />
      </View>
      {Array.from({ length: L.skeletonCardCount }).map((_, i) => (
        <WithdrawHistoryItemSkeleton key={i} u={u} shimmer={shimmer} />
      ))}
    </View>
  );
}
