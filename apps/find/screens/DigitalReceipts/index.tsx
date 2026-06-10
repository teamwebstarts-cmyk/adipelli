import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Modal,
  Pressable,
  Dimensions,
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
import { styles } from './styles';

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

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<CustomerReceiptDetail | null>(null);
  const hasLoadedRef = useRef(false);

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
    setWallet(w);
    setTotalSpending(data.totalSpending);
    setReceipts(data.receipts);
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
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (msg) setAccessMessage(msg);
      setTotalSpending(0);
      setReceipts([]);
      setWallet(null);
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
      setRefreshing(false);
    }
  }, [load]);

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
      const d = await purchaseRewardsService.getCustomerReceipt(id);
      setDetail(d);
    } catch (e: unknown) {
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
              { paddingBottom: Math.max(insets.bottom, 10), height: RECEIPT_DETAIL_SHEET_HEIGHT },
            ]}
          >
            <View style={styles.detailHandleWrap}>
              <View style={styles.detailHandle} />
            </View>
            <View style={styles.detailHeadBar}>
              <View style={styles.detailHeadIconCircle}>
                <Receipt size={22} color="#FE5200" strokeWidth={2.1} />
              </View>
              <View style={styles.detailHeadTextBlock}>
                <Text style={styles.detailHeadKicker}>Receipt</Text>
                <Text style={styles.detailHeadTitle} numberOfLines={2}>
                  Details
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
                contentContainerStyle={styles.detailScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                bounces
              >
                <View style={styles.detailTotalCard}>
                  <View style={styles.detailTotalCardAccent} />
                  <View style={styles.detailTotalCardInner}>
                    <Text style={styles.detailTotalKicker}>Total paid</Text>
                    <Text style={styles.detailTotalAmount}>{formatCash(detail.totals.grandTotal)}</Text>
                    <View style={styles.detailDatePill}>
                      <Clock size={14} color="#64748B" strokeWidth={2.2} />
                      <Text style={styles.detailDatePillText}>{formatReceiptDate(detail.createdAt)}</Text>
                    </View>
                  </View>
                </View>

                {detail.notes ? (
                  <View style={styles.detailNotesCallout}>
                    <FileText size={16} color="#92400E" strokeWidth={2.1} />
                    <Text style={styles.detailNotesCalloutText}>{detail.notes}</Text>
                  </View>
                ) : null}

                <View style={styles.detailBreakdownCard}>
                  <Text style={styles.detailBreakdownTitle}>Summary</Text>
                  <View style={styles.detailBreakdownRow}>
                    <Text style={styles.detailBreakdownLabel}>Subtotal</Text>
                    <Text style={styles.detailBreakdownVal}>{formatCash(detail.totals.subTotal)}</Text>
                  </View>
                  <View style={styles.detailBreakdownDivider} />
                  <View style={styles.detailBreakdownRow}>
                    <Text style={styles.detailBreakdownLabel}>Tax</Text>
                    <Text style={styles.detailBreakdownVal}>{formatCash(detail.totals.tax)}</Text>
                  </View>
                </View>

                <View style={styles.detailLinesSectionHead}>
                  <View style={styles.detailLinesSectionLeft}>
                    <ListChecks size={16} color="#FE5200" strokeWidth={2.2} />
                    <Text style={styles.detailLinesSectionTitle}>Line items</Text>
                  </View>
                  <View style={styles.detailLinesCountPill}>
                    <Text style={styles.detailLinesCountText}>
                      {detail.items.length} {detail.items.length === 1 ? 'item' : 'items'}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailLinesCard}>
                  {detail.items.length === 0 ? (
                    <View style={styles.detailLinesEmpty}>
                      <Sparkles size={22} color="#94A3B8" strokeWidth={1.8} />
                      <Text style={styles.detailLinesEmptyText}>No line items for this receipt.</Text>
                    </View>
                  ) : (
                    detail.items.map((line, i) => {
                      const isLast = i === detail.items.length - 1;
                      return (
                        <View key={`${line.name}-${i}`} style={[styles.lineRowInner, !isLast && styles.lineRowInnerBorder]}>
                          <View style={styles.lineMain}>
                            <Text style={styles.lineName} numberOfLines={3}>
                              {line.name || 'Item'}
                            </Text>
                            <View style={styles.lineMetaRow}>
                              <View style={styles.lineQtyPill}>
                                <Text style={styles.lineQtyPillText}>Qty {line.qty}</Text>
                              </View>
                              {line.qty > 1 ? (
                                <Text style={styles.lineUnitHint}>{formatCash(line.unitPrice)} each</Text>
                              ) : null}
                            </View>
                          </View>
                          <Text style={styles.linePrice}>{formatCash(line.totalPrice)}</Text>
                        </View>
                      );
                    })
                  )}
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default DigitalReceiptsScreen;
