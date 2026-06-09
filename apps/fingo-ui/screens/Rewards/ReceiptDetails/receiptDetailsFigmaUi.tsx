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
  RECEIPT_DETAILS_ICONS,
  RECEIPT_DETAILS_LAYOUT as L,
  RECEIPT_DETAILS_SHADOW,
  type ReceiptDetailData,
  type ReceiptLineItem,
  type ReceiptSummaryRow,
} from './receiptDetailsScreenAssets';

type ScaleProps = { u: (n: number) => number };

function RewardsShadowCard({
  u,
  children,
  height,
  style,
}: ScaleProps & {
  children: React.ReactNode;
  height?: number;
  style?: object;
}) {
  return (
    <View
      style={[
        styles.shadowCard,
        RECEIPT_DETAILS_SHADOW,
        {
          borderRadius: u(L.cardRadius),
          borderColor: L.cardBorderColor,
          minHeight: height ? u(height) : undefined,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ReceiptDetailsSuccessBlock({
  u,
  title,
  subtitle,
}: ScaleProps & { title: string; subtitle: string }) {
  const SuccessIcon = RECEIPT_DETAILS_ICONS.paymentSuccess;

  return (
    <View style={[styles.successBlock, { marginTop: u(12) }]}>
      <SuccessIcon width={u(70)} height={u(70)} />
      <Text
        style={[
          styles.successTitle,
          { fontSize: u(L.successTitleSize), lineHeight: u(35), marginTop: u(10) },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.successSubtitle,
          { fontSize: u(L.successSubtitleSize), lineHeight: u(20), marginTop: u(4) },
        ]}
      >
        {subtitle}
      </Text>
    </View>
  );
}

export function ReceiptDetailsPaymentCard({
  u,
  amountPaid,
  paidAt,
  transactionId,
}: ScaleProps & Pick<ReceiptDetailData, 'amountPaid' | 'paidAt' | 'transactionId'>) {
  const PaidClockIcon = RECEIPT_DETAILS_ICONS.paidClock;

  return (
    <View style={[styles.paymentWrap, { marginTop: u(14) }]}>
      <LinearGradient
        colors={[L.paymentGradientStart, L.paymentGradientEnd]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={[
          styles.paymentCard,
          {
            width: u(L.paymentCardWidth),
            minHeight: u(L.paymentCardHeight),
            borderRadius: u(L.paymentCardRadius),
            borderColor: L.paymentCardBorderColor,
            paddingHorizontal: u(24),
            paddingTop: u(22),
            paddingBottom: u(18),
          },
        ]}
      >
        <View style={styles.paymentTopRow}>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.amountLabel,
                {
                  fontSize: u(L.amountLabelSize),
                  letterSpacing: u(L.amountLabelTracking),
                },
              ]}
            >
              Amount Paid
            </Text>
            <Text
              style={[
                styles.amountValue,
                { fontSize: u(L.amountValueSize), lineHeight: u(35), marginTop: u(6) },
              ]}
            >
              {amountPaid}
            </Text>
          </View>

          <View
            style={[
              styles.paidPill,
              {
                width: u(L.paidPillWidth),
                height: u(L.paidPillHeight),
                borderRadius: u(L.paidPillRadius),
                paddingHorizontal: u(10),
              },
            ]}
          >
            <PaidClockIcon width={u(14)} height={u(14)} />
            <Text style={[styles.paidPillText, { fontSize: u(14), marginLeft: u(6) }]}>
              Paid
            </Text>
          </View>
        </View>

        <View style={[styles.paymentFooterRow, { marginTop: u(22) }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.metaLabel, { fontSize: u(16), lineHeight: u(24) }]}>
              Date
            </Text>
            <Text style={[styles.metaValue, { fontSize: u(16), lineHeight: u(24), marginTop: u(2) }]}>
              {paidAt}
            </Text>
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text style={[styles.metaLabel, { fontSize: u(16), lineHeight: u(24) }]}>
              Transaction ID
            </Text>
            <Text style={[styles.metaValue, { fontSize: u(16), lineHeight: u(24), marginTop: u(2) }]}>
              {transactionId}
            </Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

export function ReceiptDetailsStoreCard({
  u,
  storeName,
  storeAddress,
  storeImage,
  storeRating,
  storeDistance,
  storeCategory,
}: ScaleProps &
  Pick<
    ReceiptDetailData,
    'storeName' | 'storeAddress' | 'storeImage' | 'storeRating' | 'storeDistance' | 'storeCategory'
  >) {
  const LocationIcon = RECEIPT_DETAILS_ICONS.locationPin;
  const StarIcon = RECEIPT_DETAILS_ICONS.star;

  return (
    <RewardsShadowCard
      u={u}
      height={L.storeCardHeight}
      style={{ marginTop: u(14), width: u(L.paymentCardWidth), alignSelf: 'center' }}
    >
      <View
        style={[
          styles.storeCardInner,
          {
            minHeight: u(L.storeCardHeight),
            paddingHorizontal: u(15),
            paddingVertical: u(12),
          },
        ]}
      >
        <Image
          source={storeImage}
          style={{
            width: u(L.storeImageSize),
            height: u(L.storeImageSize),
            borderRadius: u(L.storeImageRadius),
            borderWidth: 1,
            borderColor: '#f3f3f3',
          }}
          resizeMode="cover"
          accessibilityLabel={storeName}
        />

        <View style={[styles.storeContent, { marginLeft: u(10), flex: 1 }]}>
          <Text
            style={[styles.storeName, { fontSize: u(16), lineHeight: u(20) }]}
            numberOfLines={1}
          >
            {storeName}
          </Text>

          <View style={[styles.storeAddressRow, { marginTop: u(6) }]}>
            <LocationIcon width={u(12)} height={u(12)} />
            <Text
              style={[styles.storeAddress, { fontSize: u(12), lineHeight: u(16), marginLeft: u(6) }]}
              numberOfLines={1}
            >
              {storeAddress}
            </Text>
          </View>

          <View style={[styles.storeMetaRow, { marginTop: u(6) }]}>
            <StarIcon width={u(12)} height={u(12)} />
            <Text style={[styles.storeMetaText, { fontSize: u(12), marginLeft: u(4) }]}>
              {storeRating}
            </Text>
            <View
              style={{
                width: u(4.317),
                height: u(4.317),
                borderRadius: u(2.1585),
                backgroundColor: '#fe5200',
                marginHorizontal: u(8),
              }}
            />
            <Text style={[styles.storeMetaText, { fontSize: u(12) }]}>{storeDistance}</Text>
          </View>
        </View>

        <View
          style={[
            styles.categoryPill,
            {
              height: u(L.storeCategoryPillHeight),
              minWidth: u(L.storeCategoryPillWidth),
              borderRadius: u(L.paidPillRadius),
              paddingHorizontal: u(14),
            },
          ]}
        >
          <Text style={[styles.categoryPillText, { fontSize: u(14) }]}>{storeCategory}</Text>
        </View>
      </View>
    </RewardsShadowCard>
  );
}

export function ReceiptDetailsSectionHeader({
  u,
  title,
  trailing,
  style,
}: ScaleProps & {
  title: string;
  trailing?: string;
  style?: object;
}) {
  return (
    <View style={[styles.sectionHeaderRow, style]}>
      <Text style={[styles.sectionTitle, { fontSize: u(L.sectionTitleSize) }]}>{title}</Text>
      {trailing ? (
        <Text style={[styles.sectionTrailing, { fontSize: u(L.sectionTitleSize) }]}>
          {trailing}
        </Text>
      ) : null}
    </View>
  );
}

export function ReceiptDetailsLineItemCard({
  u,
  item,
}: ScaleProps & { item: ReceiptLineItem }) {
  return (
    <RewardsShadowCard
      u={u}
      height={L.lineItemCardHeight}
      style={{ width: u(L.paymentCardWidth), alignSelf: 'center', marginBottom: u(10) }}
    >
      <View
        style={[
          styles.lineItemInner,
          {
            minHeight: u(L.lineItemCardHeight),
            paddingHorizontal: u(16),
            paddingVertical: u(14),
          },
        ]}
      >
        <Text style={[styles.lineItemName, { fontSize: u(16), lineHeight: u(22) }]}>
          {item.name}
        </Text>
        <View style={[styles.lineItemBottomRow, { marginTop: u(8) }]}>
          <Text style={[styles.lineItemQty, { fontSize: u(14), lineHeight: u(20) }]}>
            QTY: <Text style={styles.lineItemQtyValue}>{item.quantity}</Text>
          </Text>
          <Text style={[styles.lineItemPrice, { fontSize: u(14), lineHeight: u(20) }]}>
            {item.price}
          </Text>
        </View>
      </View>
    </RewardsShadowCard>
  );
}

function SummaryValueText({
  u,
  row,
}: ScaleProps & { row: ReceiptSummaryRow }) {
  const color =
    row.tone === 'discount'
      ? '#63270b'
      : row.tone === 'cashback'
        ? '#04c129'
        : '#2a2a2a';

  return (
    <Text style={[styles.summaryValue, { fontSize: u(16), lineHeight: u(24), color }]}>
      {row.value}
    </Text>
  );
}

export function ReceiptDetailsSummaryCard({
  u,
  summaryRows,
  totalPaid,
  cashbackMessage,
}: ScaleProps &
  Pick<ReceiptDetailData, 'summaryRows' | 'totalPaid' | 'cashbackMessage'>) {
  const DividerIcon = RECEIPT_DETAILS_ICONS.summaryDivider;

  return (
    <RewardsShadowCard
      u={u}
      style={{
        width: u(L.paymentCardWidth),
        alignSelf: 'center',
        marginTop: u(10),
        overflow: 'hidden',
      }}
    >
      <View style={{ paddingHorizontal: u(16), paddingTop: u(18), paddingBottom: u(12) }}>
        {summaryRows.map((row) => (
          <View key={row.label} style={[styles.summaryRow, { marginBottom: u(10) }]}>
            <Text style={[styles.summaryLabel, { fontSize: u(16), lineHeight: u(24) }]}>
              {row.label}
            </Text>
            <SummaryValueText u={u} row={row} />
          </View>
        ))}

        <View style={{ alignSelf: 'center', marginVertical: u(8) }}>
          <DividerIcon width={u(384.496)} height={u(1)} />
        </View>

        <View style={styles.summaryRow}>
          <Text style={[styles.totalPaidLabel, { fontSize: u(18), lineHeight: u(24) }]}>
            Total Paid
          </Text>
          <Text style={[styles.totalPaidValue, { fontSize: u(18), lineHeight: u(24) }]}>
            {totalPaid}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.cashbackFooter,
          {
            minHeight: u(L.summaryFooterHeight),
            paddingHorizontal: u(16),
            paddingVertical: u(14),
          },
        ]}
      >
        <Text style={[styles.cashbackText, { fontSize: u(16), lineHeight: u(24) }]}>
          {cashbackMessage}
        </Text>
      </View>
    </RewardsShadowCard>
  );
}

function ReceiptActionButton({
  u,
  label,
  onPress,
  variant,
  icon: Icon,
  width,
}: ScaleProps & {
  label: string;
  onPress?: () => void;
  variant: 'primary' | 'neutral' | 'danger';
  icon: React.ComponentType<{ width?: number; height?: number }>;
  width: number;
}) {
  const borderColor =
    variant === 'primary' ? '#fe5200' : variant === 'danger' ? '#f53636' : '#6c6c6c';
  const textColor =
    variant === 'primary' ? '#fe5200' : variant === 'danger' ? '#f53636' : '#999999';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.actionButton,
        {
          width: u(width),
          height: u(L.actionButtonHeight),
          borderRadius: u(L.actionButtonRadius),
          borderColor,
        },
      ]}
    >
      <Icon width={u(18)} height={u(18)} />
      <Text
        style={[
          styles.actionButtonText,
          {
            fontSize: u(16),
            lineHeight: u(23),
            color: textColor,
            marginLeft: u(8),
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ReceiptDetailsActions({
  u,
  onDownload,
  onShare,
  onReport,
}: ScaleProps & {
  onDownload?: () => void;
  onShare?: () => void;
  onReport?: () => void;
}) {
  const DownloadIcon = RECEIPT_DETAILS_ICONS.download;
  const ShareIcon = RECEIPT_DETAILS_ICONS.share;
  const ReportIcon = RECEIPT_DETAILS_ICONS.report;

  return (
    <View style={{ gap: u(12), marginTop: u(10) }}>
      <ReceiptActionButton
        u={u}
        label="Download PDF"
        variant="primary"
        icon={DownloadIcon}
        width={L.paymentCardWidth}
        onPress={onDownload}
      />
      <View style={[styles.actionRow, { gap: u(15) }]}>
        <ReceiptActionButton
          u={u}
          label="Share Receipt"
          variant="neutral"
          icon={ShareIcon}
          width={L.actionButtonHalfWidth}
          onPress={onShare}
        />
        <ReceiptActionButton
          u={u}
          label="Report Issue"
          variant="danger"
          icon={ReportIcon}
          width={L.actionButtonHalfWidth}
          onPress={onReport}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowCard: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
    overflow: 'hidden',
  },
  successBlock: {
    alignItems: 'center',
    alignSelf: 'center',
  },
  successTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  successSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#191818',
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  paymentWrap: {
    alignSelf: 'center',
  },
  paymentCard: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  paymentTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  amountLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#8c5021',
    textTransform: 'capitalize',
  },
  amountValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  paidPill: {
    backgroundColor: '#fe5200',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paidPillText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#ffffff',
  },
  paymentFooterRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontFamily: FIGMA_FONT.regular,
    color: '#020202',
    opacity: 0.7,
  },
  metaValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
  },
  storeCardInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  storeContent: {
    minWidth: 0,
  },
  storeName: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#141414',
    textTransform: 'capitalize',
  },
  storeAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storeAddress: {
    fontFamily: FIGMA_FONT.regular,
    color: '#141414',
    flex: 1,
    textTransform: 'capitalize',
  },
  storeMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storeMetaText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#999999',
  },
  categoryPill: {
    backgroundColor: 'rgba(254,82,0,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  categoryPillText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#fe5200',
    textAlign: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  sectionTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#191818',
    textTransform: 'capitalize',
  },
  sectionTrailing: {
    fontFamily: FIGMA_FONT.medium,
    color: '#191818',
    textTransform: 'capitalize',
  },
  lineItemInner: {
    justifyContent: 'center',
  },
  lineItemName: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#0b0b0b',
  },
  lineItemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lineItemQty: {
    fontFamily: FIGMA_FONT.regular,
    color: '#2a2a2a',
  },
  lineItemQtyValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#2a2a2a',
  },
  lineItemPrice: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#191818',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontFamily: FIGMA_FONT.regular,
    color: '#020202',
  },
  summaryValue: {
    fontFamily: FIGMA_FONT.semibold,
    textAlign: 'right',
  },
  totalPaidLabel: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
  },
  totalPaidValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textAlign: 'right',
  },
  cashbackFooter: {
    backgroundColor: '#ffecdf',
    justifyContent: 'center',
  },
  cashbackText: {
    fontFamily: FIGMA_FONT.medium,
    color: '#fe5200',
  },
  actionButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  actionButtonText: {
    fontFamily: FIGMA_FONT.semibold,
    textTransform: 'uppercase',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
