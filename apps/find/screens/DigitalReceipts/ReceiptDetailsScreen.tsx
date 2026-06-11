import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { RewardsFlowHeader } from '@/screens/Rewards/shared/rewardsFlowHeaderFigmaUi';
import { REWARDS_SHARED_LAYOUT } from '@/screens/Rewards/shared/rewardsSharedAssets';
import { getMockReceiptDetail } from '@/screens/Rewards/rewardsMockData';
import {
  purchaseRewardsService,
  type CustomerReceiptDetail,
} from '../../services/purchaseRewards';
import {
  ReceiptDetailsActions,
  ReceiptDetailsLineItemCard,
  ReceiptDetailsPaymentCard,
  ReceiptDetailsSectionHeader,
  ReceiptDetailsStoreCard,
  ReceiptDetailsSuccessBlock,
  ReceiptDetailsSummaryCard,
} from './receiptDetailsFigmaUi';

type RouteParams = { receiptId: string };

type ReceiptDetailsNavigation = NativeStackNavigationProp<{
  'receipt-details': RouteParams;
}>;

function formatCash(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function formatReceiptDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

export default function ReceiptDetailsScreen() {
  const navigation = useNavigation<ReceiptDetailsNavigation>();
  const route = useRoute();
  const receiptId = (route.params as RouteParams | undefined)?.receiptId ?? '';
  const { u, screenWidth } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = REWARDS_SHARED_LAYOUT;

  const [detail, setDetail] = useState<CustomerReceiptDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const mockDetail = getMockReceiptDetail(receiptId);
        if (mockDetail) {
          if (mounted) setDetail(mockDetail);
          return;
        }
        const d = await purchaseRewardsService.getCustomerReceipt(receiptId);
        if (mounted) setDetail(d);
      } catch (e: unknown) {
        const mockDetail = getMockReceiptDetail(receiptId);
        if (mockDetail) {
          if (mounted) setDetail(mockDetail);
          return;
        }
        const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
        if (mounted) setError(msg || 'Could not load receipt.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [receiptId]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const handleDownload = useCallback(() => {
    Alert.alert('Download PDF', 'Receipt PDF download will be available soon.');
  }, []);

  const handleShare = useCallback(() => {
    Alert.alert('Share Receipt', 'Receipt sharing will be available soon.');
  }, []);

  const handleReport = useCallback(() => {
    Alert.alert('Report Issue', 'Receipt issue reporting will be available soon.');
  }, []);

  const subtitle = detail?.notes
    ? detail.notes.split('—')[0]?.trim() || 'Receipt scan'
    : 'Receipt scan';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        body: { flex: 1 },
        scrollContent: {
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(32),
        },
        loader: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: u(48),
        },
        errorText: {
          textAlign: 'center',
          color: '#92400E',
          paddingHorizontal: u(24),
          paddingVertical: u(24),
        },
      }),
    [insets.bottom, insets.top, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
      </View>

      <View style={styles.body}>
        <RewardsFlowHeader
          u={u}
          insetsTop={insets.top}
          title="Receipt Details"
          subtitle={loading ? 'Loading receipt…' : subtitle}
          onBack={handleBack}
        />

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator color="#FE5200" size="large" />
          </View>
        ) : error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : detail ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <ReceiptDetailsSuccessBlock
              u={u}
              title="Payment Successful!"
              subtitle={detail.notes || 'Your receipt scan is complete'}
            />

            <ReceiptDetailsPaymentCard
              u={u}
              amountPaid={formatCash(detail.totals.grandTotal)}
              paidAt={formatReceiptDate(detail.createdAt)}
              transactionId={detail._id.substring(Math.max(0, detail._id.length - 12)).toUpperCase()}
            />

            <ReceiptDetailsStoreCard
              u={u}
              storeName={detail.notes || 'Fyngo Merchant'}
              storeAddress="Brooklyn, NY"
              storeImage={undefined}
              storeRating="4.9"
              storeDistance="0.5 mi"
              storeCategory="Merchant"
            />

            <View style={{ marginTop: u(18) }}>
              <ReceiptDetailsSectionHeader
                u={u}
                title="Line Items"
                trailing={`${detail.items.length} ${detail.items.length === 1 ? 'Item' : 'Items'}`}
              />
            </View>

            <View style={{ marginTop: u(12) }}>
              {detail.items.map((line, idx) => (
                <ReceiptDetailsLineItemCard
                  key={`${line.name}-${idx}`}
                  u={u}
                  item={{
                    id: idx.toString(),
                    name: line.name || 'Item',
                    quantity: line.qty,
                    price: formatCash(line.totalPrice),
                  }}
                />
              ))}
            </View>

            <View style={{ marginTop: u(18) }}>
              <ReceiptDetailsSectionHeader u={u} title="Transaction Summary" trailing="2 Totals" />
            </View>

            <ReceiptDetailsSummaryCard
              u={u}
              summaryRows={[
                { label: 'Subtotal', value: formatCash(detail.totals.subTotal) },
                { label: 'Tax', value: formatCash(detail.totals.tax) },
              ]}
              totalPaid={formatCash(detail.totals.grandTotal)}
              cashbackMessage=""
            />

            <View style={{ marginTop: u(18) }}>
              <ReceiptDetailsSectionHeader u={u} title="Receipt Actions" />
            </View>

            <ReceiptDetailsActions
              u={u}
              onDownload={handleDownload}
              onShare={handleShare}
              onReport={handleReport}
            />
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}
