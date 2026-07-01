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

import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  RECEIPT_DETAILS_ICONS,
  RECEIPT_DETAILS_LAYOUT as L,
  type ReceiptDetailData,
  type ReceiptLineItem,
  type ReceiptSummaryRow,
} from './receiptDetailsScreenAssets';

type ScaleProps = { u: (n: number) => number };

function ReceiptDetailCardShell({
  u,
  children,
  height,
  style,
  contentStyle,
}: ScaleProps & {
  children: React.ReactNode;
  height?: number;
  style?: object;
  contentStyle?: object;
}) {
  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.cardRadius}
      shadowBackgroundColor="#fefefe"
      style={[{ width: u(L.paymentCardWidth), alignSelf: 'center' as const }, style]}
      contentStyle={[
        {
          backgroundColor: '#fefefe',
          borderWidth: 1,
          borderColor: L.cardBorderColor,
          minHeight: height ? u(height) : undefined,
        },
        contentStyle,
      ]}
    >
      {children}
    </ProductCardShadowShell>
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
      <SuccessIcon width={u(L.successIconSize)} height={u(L.successIconSize)} />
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
  const DecorStarIcon = RECEIPT_DETAILS_ICONS.paymentCardStar;

  return (
    <View style={[styles.paymentWrap, { marginTop: u(14), marginBottom: u(10) }]}>
      <LinearGradient
        colors={[L.paymentGradientEnd, L.paymentGradientStart]}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.88, y: 1 }}
        style={[
          styles.paymentCard,
          {
            width: u(L.paymentCardWidth),
            height: u(L.paymentCardHeight),
            borderRadius: u(L.paymentCardRadius),
            borderColor: L.paymentCardBorderColor,
            paddingLeft: u(L.paymentCardPadLeft),
            paddingRight: u(L.paymentCardPadLeft),
            paddingTop: u(L.paymentCardPadTop),
            paddingBottom: u(L.paymentCardPadBottom),
          },
        ]}
      >
        <View
          pointerEvents="none"
          style={[
            styles.paymentDecorStar,
            {
              width: u(L.paymentDecorStarWidth),
              height: u(L.paymentDecorStarHeight),
              borderTopRightRadius: u(L.paymentDecorStarTopRightRadius),
            },
          ]}
        >
          <DecorStarIcon
            width={u(L.paymentDecorStarWidth)}
            height={u(L.paymentDecorStarHeight)}
          />
        </View>

        <View style={styles.paymentCardBody}>
          <View>
            <Text
              style={[
                styles.amountLabel,
                {
                  fontSize: u(L.amountLabelSize),
                  lineHeight: u(16),
                  letterSpacing: u(L.amountLabelTracking),
                },
              ]}
            >
              Amount Paid
            </Text>

            <Text
              style={[
                styles.amountValue,
                { fontSize: u(L.amountValueSize), lineHeight: u(35), marginTop: u(2) },
              ]}
            >
              {amountPaid}
            </Text>
          </View>

          <View style={styles.paymentFooterRow}>
            <View style={{ flex: 1.4, minWidth: 0 }}>
              <Text style={[styles.metaLabel, { fontSize: u(L.metaLabelSize), lineHeight: u(20) }]}>
                Date
              </Text>
              <Text
                style={[
                  styles.metaValueDate,
                  { fontSize: u(12), lineHeight: u(18), marginTop: u(2) },
                ]}
              >
                {paidAt}
              </Text>
            </View>

            <View style={{ flex: 0.9, alignItems: 'flex-end', minWidth: 0 }}>
              <Text style={[styles.metaLabel, { fontSize: u(L.metaLabelSize), lineHeight: u(20) }]}>
                Transaction ID
              </Text>
              <Text
                style={[
                  styles.metaValueTxn,
                  { fontSize: u(12), lineHeight: u(18), marginTop: u(2) },
                ]}
              >
                {transactionId}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.paidPill,
            {
              width: u(L.paidPillWidth),
              height: u(L.paidPillHeight),
              borderRadius: u(L.paidPillRadius),
              top: u(35),
              right: u(L.paidPillRight),
            },
          ]}
        >
          <PaidClockIcon width={u(14)} height={u(14)} />
          <Text style={[styles.paidPillText, { fontSize: u(14), marginLeft: u(6) }]}>
            Paid
          </Text>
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
  const LocationIcon = RECEIPT_DETAILS_ICONS.locationPinYellow;
  const StarIcon = RECEIPT_DETAILS_ICONS.star;
  const DotIcon = RECEIPT_DETAILS_ICONS.dotSeparator;
  const DistancePinIcon = RECEIPT_DETAILS_ICONS.distancePin;

  return (
    <ReceiptDetailCardShell u={u} style={{ marginTop: u(14) }}>
      <View
        style={[
          styles.storeCardInner,
          {
            paddingHorizontal: u(15),
            paddingVertical: u(12),
          },
        ]}
      >
        {storeImage ? (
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
        ) : (
          <View
            style={{
              width: u(L.storeImageSize),
              height: u(L.storeImageSize),
              borderRadius: u(L.storeImageRadius),
              backgroundColor: '#FFF1E7',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: '#f3f3f3',
            }}
          >
            <Text style={{ fontFamily: FIGMA_FONT.semibold, fontSize: u(16), color: '#FE5200' }}>
              {storeName ? storeName.charAt(0) : 'S'}
            </Text>
          </View>
        )}

        <View style={[styles.storeContent, { marginLeft: u(10), flex: 1, minWidth: 0, paddingRight: u(8) }]}>
          <Text
            style={[styles.storeName, { fontSize: u(16), lineHeight: u(20) }]}
            numberOfLines={1}
            ellipsizeMode="clip"
          >
            {storeName}
          </Text>

          <View style={[styles.storeAddressRow, { marginTop: u(6), alignItems: 'flex-start' }]}>
            <LocationIcon width={u(10)} height={u(13)} />
            <Text
              style={[
                styles.storeAddress,
                { fontSize: u(12), lineHeight: u(16), marginLeft: u(6), flex: 1 },
              ]}
              numberOfLines={2}
              ellipsizeMode="clip"
            >
              {storeAddress}
            </Text>
          </View>

          <View style={[styles.storeMetaRow, { marginTop: u(6) }]}>
            <StarIcon width={u(10)} height={u(10)} />
            <Text style={[styles.storeMetaText, { fontSize: u(12), marginLeft: u(4) }]}>
              {storeRating}
            </Text>
            <DotIcon
              width={u(4.317)}
              height={u(4.317)}
              style={{ marginHorizontal: u(6) }}
            />
            <DistancePinIcon width={u(8)} height={u(10)} style={{ marginRight: u(4) }} />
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
              flexShrink: 0,
            },
          ]}
        >
          <Text style={[styles.categoryPillText, { fontSize: u(14) }]}>{storeCategory}</Text>
        </View>
      </View>
    </ReceiptDetailCardShell>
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
    <ReceiptDetailCardShell
      u={u}
      height={L.lineItemCardHeight}
      style={{ marginBottom: u(10) }}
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
    </ReceiptDetailCardShell>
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
    <ReceiptDetailCardShell u={u} style={{ marginTop: u(10) }}>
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

      {cashbackMessage ? (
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
      ) : null}
    </ReceiptDetailCardShell>
  );
}

function ReceiptActionButton({
  u,
  label,
  onPress,
  variant,
  icon: Icon,
  iconWidth,
  iconHeight,
  width,
  disabled,
}: ScaleProps & {
  label: string;
  onPress?: () => void;
  variant: 'primary' | 'neutral' | 'danger';
  icon: React.ComponentType<{ width?: number; height?: number }>;
  iconWidth: number;
  iconHeight: number;
  width: number;
  disabled?: boolean;
}) {
  const borderColor =
    variant === 'primary' ? '#fe5200' : variant === 'danger' ? '#f53636' : '#6c6c6c';
  const textColor =
    variant === 'primary' ? '#fe5200' : variant === 'danger' ? '#f53636' : '#999999';
  const textFamily = variant === 'neutral' ? FIGMA_FONT.medium : FIGMA_FONT.semibold;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || !onPress }}
      style={[
        styles.actionButton,
        {
          width: u(width),
          height: u(L.actionButtonHeight),
          borderRadius: u(L.actionButtonRadius),
          borderColor,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Icon width={u(iconWidth)} height={u(iconHeight)} />
      <Text
        style={[
          styles.actionButtonText,
          {
            fontFamily: textFamily,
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
  busy,
}: ScaleProps & {
  onDownload?: () => void;
  onShare?: () => void;
  onReport?: () => void;
  busy?: boolean;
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
        iconWidth={L.downloadIconWidth}
        iconHeight={L.downloadIconHeight}
        width={L.paymentCardWidth}
        onPress={onDownload}
        disabled={busy}
      />
      <ReceiptActionButton
        u={u}
        label="Share Receipt"
        variant="neutral"
        icon={ShareIcon}
        iconWidth={L.shareIconWidth}
        iconHeight={L.shareIconHeight}
        width={L.paymentCardWidth}
        onPress={onShare}
        disabled={busy}
      />
      <ReceiptActionButton
        u={u}
        label="Report Issue"
        variant="danger"
        icon={ReportIcon}
        iconWidth={L.reportIconWidth}
        iconHeight={L.reportIconHeight}
        width={L.paymentCardWidth}
        onPress={onReport}
        disabled={busy}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
    maxWidth: 340,
  },
  paymentWrap: {
    alignSelf: 'center',
  },
  paymentCard: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  paymentCardBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  paymentDecorStar: {
    position: 'absolute',
    top: 0,
    right: 0,
    overflow: 'hidden',
    opacity: 0.4,
  },
  amountLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#8c5021',
    textTransform: 'capitalize',
  },
  amountValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
  },
  paidPill: {
    position: 'absolute',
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
    gap: 12,
  },
  paymentFooterCol: {
    flex: 1,
    minWidth: 0,
  },
  paymentFooterColRight: {
    alignItems: 'flex-end',
  },
  metaLabel: {
    fontFamily: FIGMA_FONT.regular,
    color: '#020202',
    opacity: 0.7,
  },
  metaValueDate: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
  },
  metaValueTxn: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textAlign: 'right',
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
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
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
    textTransform: 'uppercase',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
