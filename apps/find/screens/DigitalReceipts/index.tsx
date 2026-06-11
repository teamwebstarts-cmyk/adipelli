import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Modal,
  Pressable,
  Dimensions,
  Alert,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Receipt,
  X,
  Clock,
  AlertCircle,
  FileText,
  ListChecks,
  Sparkles,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserRole } from '@adipeli/shared-types/src/user';

import {
  purchaseRewardsService,
  type CustomerReceiptDetail,
  type DigitalReceiptListItem,
} from '../../services/purchaseRewards';
import { taskCustomerService, type RewardsWallet } from '../../services/task';
import { session } from '../../services/sessionManager';
import type { SavedReceiptItem } from '@/screens/Rewards/shared/rewardsSharedAssets';
import { DigitalReceiptsFigma } from './DigitalReceiptsFigma';
import Toast, { ToastType } from '../../components/Toast';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { REWARDS_SHARED_LAYOUT } from '../Rewards/shared/rewardsSharedAssets';
import {
  getMockReceiptDetail,
  mergeDigitalReceipts,
} from '../Rewards/rewardsMockData';
import {
  ReceiptDetailsActions,
  ReceiptDetailsLineItemCard,
  ReceiptDetailsPaymentCard,
  ReceiptDetailsSectionHeader,
  ReceiptDetailsStoreCard,
  ReceiptDetailsSuccessBlock,
  ReceiptDetailsSummaryCard,
} from './receiptDetailsFigmaUi';

const RECEIPT_DETAIL_SHEET_HEIGHT = Math.round(Dimensions.get('window').height * 0.72);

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

function mapReceiptItem(r: DigitalReceiptListItem, index: number): SavedReceiptItem {
  return {
    id: r._id,
    label: `RECEIPT #${index + 1}`,
    title: r.notes || 'Receipt scan',
    lines: `${r.lineCount} Line${r.lineCount === 1 ? '' : 's'}`,
    date: formatReceiptDate(r.createdAt),
    amount: formatCash(r.grandTotal),
  };
}

const DigitalReceiptsScreen = () => {
  const insets = useSafeAreaInsets();
  const [wallet, setWallet] = useState<RewardsWallet | null>(null);
  const [totalSpending, setTotalSpending] = useState(0);
  const [receipts, setReceipts] = useState<DigitalReceiptListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accessMessage, setAccessMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const showFeedback = useCallback((message: string, type: ToastType = 'error') => {
    setToast({ visible: true, message, type });
  }, []);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<CustomerReceiptDetail | null>(null);
  const hasLoadedRef = useRef(false);

  const { u } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);

  const handleDownload = useCallback(() => {
    Alert.alert('Download PDF', 'Receipt PDF download will be available soon.');
  }, []);

  const handleShare = useCallback(() => {
    Alert.alert('Share Receipt', 'Receipt sharing will be available soon.');
  }, []);

  const handleReport = useCallback(() => {
    Alert.alert('Report Issue', 'Receipt issue reporting will be available soon.');
  }, []);

  const load = useCallback(async () => {
    const user = await session.getUser();
    if (!user?._id) {
      setAccessMessage('Sign in to see your receipts.');
      setTotalSpending(0);
      setReceipts([]);
      setWallet(null);
      return;
    }
    if (user.role !== UserRole.CUSTOMER) {
      setAccessMessage('Receipts are for customers only.');
      setTotalSpending(0);
      setReceipts([]);
      setWallet(null);
      return;
    }
    setAccessMessage(null);
    const [data, w] = await Promise.all([
      purchaseRewardsService.listDigitalReceipts(),
      taskCustomerService.getWallet(),
    ]);
    const merged = mergeDigitalReceipts(data.receipts, data.totalSpending);
    setWallet(w);
    setTotalSpending(merged.totalSpending);
    setReceipts(merged.receipts);
  }, []);

  const refresh = useCallback(async () => {
    const user = await session.getUser();
    if (!user?._id || user.role !== UserRole.CUSTOMER) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      await load();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Unable to load receipts. Please check your connection.';
      showFeedback(msg, 'error');
      setTotalSpending(0);
      setReceipts([]);
      setWallet(null);
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
      setRefreshing(false);
    }
  }, [load, showFeedback]);

  useFocusEffect(
    useCallback(() => {
      if (!hasLoadedRef.current) setLoading(true);
      void refresh();
    }, [refresh]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refresh();
  }, [refresh]);

  const receiptRows = useMemo(
    () => receipts.map((r, i) => mapReceiptItem(r, i)),
    [receipts],
  );

  const openReceipt = useCallback(async (id: string) => {
    setDetail(null);
    setDetailError(null);
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const mockDetail = getMockReceiptDetail(id);
      if (mockDetail) {
        setDetail(mockDetail);
        return;
      }
      const d = await purchaseRewardsService.getCustomerReceipt(id);
      setDetail(d);
    } catch (e: unknown) {
      const mockDetail = getMockReceiptDetail(id);
      if (mockDetail) {
        setDetail(mockDetail);
        return;
      }
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setDetailError(msg || 'Could not load receipt.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
    setDetailError(null);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <DigitalReceiptsFigma
        totalSpending={totalSpending}
        receipts={receiptRows}
        wallet={wallet}
        loading={loading}
        refreshing={refreshing}
        accessMessage={accessMessage}
        onRefresh={onRefresh}
        onReceiptPress={(id) => void openReceipt(id)}
      />

      <Modal visible={detailOpen} animationType="slide" transparent onRequestClose={closeDetail}>
        <View style={styles.detailOverlay}>
          <Pressable style={styles.detailBackdrop} onPress={closeDetail} accessibilityRole="button" accessibilityLabel="Close" />
          <View
            style={[
              styles.detailSheet,
              { paddingBottom: Math.max(insets.bottom, 10), height: Math.round(Dimensions.get('window').height * 0.85) },
            ]}
          >
            <View style={styles.detailHandleWrap}>
              <View style={styles.detailHandle} />
            </View>
            <View style={styles.detailHeadBar}>
              <View style={styles.detailHeadTextBlock}>
                <Text style={styles.detailHeadTitle} numberOfLines={1}>
                  Receipt Details
                </Text>
              </View>
              <Pressable onPress={closeDetail} style={styles.detailCloseBtn} accessibilityRole="button" accessibilityLabel="Close">
                <X size={20} color="#475569" strokeWidth={2.2} />
              </Pressable>
            </View>
            {detailLoading ? (
              <View style={styles.detailLoading}>
                <ActivityIndicator color="#FE5200" size="large" />
                <Text style={styles.detailLoadingText}>Loading…</Text>
              </View>
            ) : detailError ? (
              <View style={styles.detailErrorCard}>
                <View style={styles.detailErrorIconWrap}>
                  <AlertCircle size={22} color="#B45309" strokeWidth={2.2} />
                </View>
                <Text style={styles.detailErrorTitle}>Something went wrong</Text>
                <Text style={styles.detailErrorText}>{detailError}</Text>
              </View>
            ) : detail ? (
              <ScrollView
                style={styles.detailScroll}
                contentContainerStyle={{ paddingHorizontal: u(16), paddingBottom: Math.max(insets.bottom, 16) + u(32) }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                bounces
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
                  <ReceiptDetailsSectionHeader
                    u={u}
                    title="Transaction Summary"
                    trailing="2 Totals"
                  />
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
      </Modal>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

export default DigitalReceiptsScreen;

const styles = StyleSheet.create({
  detailOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  detailBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
  },
  detailSheet: {
    backgroundColor: '#ECF4F0',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    width: '100%',
    flexDirection: 'column',
    flexShrink: 1,
    overflow: 'hidden',
    zIndex: 2,
    elevation: 20,
    shadowColor: '#064E3B',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  detailHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
    backgroundColor: '#ECF4F0',
  },
  detailHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  detailHeadBar: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  detailHeadTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  detailHeadTitle: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    flex: 1,
  },
  detailCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  detailLoading: {
    flex: 1,
    minHeight: 0,
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    gap: 14,
  },
  detailLoadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  detailErrorCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
    padding: 18,
    borderRadius: 16,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
  },
  detailErrorIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  detailErrorTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#92400E',
    marginBottom: 6,
    textAlign: 'center',
  },
  detailErrorText: {
    fontSize: 14,
    color: '#A16207',
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 20,
  },
  detailScroll: {
    flex: 1,
    minHeight: 120,
    backgroundColor: 'transparent',
  },
});
