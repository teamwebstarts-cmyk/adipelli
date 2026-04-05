import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Pressable,
} from 'react-native';
import { CommonActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import { Receipt, Camera, X } from 'lucide-react-native';
import { UserRole } from '@adipeli/shared-types/src/user';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { Header } from '../../components/Header';
import { ReceiptScanModal } from '../Rewards/ReceiptScanModal';
import {
  purchaseRewardsService,
  type CustomerReceiptDetail,
  type DigitalReceiptListItem,
} from '../../services/purchaseRewards';
import { taskCustomerService, type RewardsWallet } from '../../services/task';
import { session } from '../../services/sessionManager';
import { styles } from './styles';

function formatCash(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function formatReceiptDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

function highestUnlockedScanTier(w: RewardsWallet | null): TaskLevel {
  if (!w) return 'bronze';
  if (w.unlockGold) return 'gold';
  if (w.unlockSilver) return 'silver';
  return 'bronze';
}

const DigitalReceiptsScreen = () => {
  const navigation = useNavigation();
  const [wallet, setWallet] = useState<RewardsWallet | null>(null);
  const [totalSpending, setTotalSpending] = useState(0);
  const [receipts, setReceipts] = useState<DigitalReceiptListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [accessMessage, setAccessMessage] = useState<string | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<CustomerReceiptDetail | null>(null);

  const load = useCallback(async () => {
    const user = await session.getUser();
    if (!user?._id) {
      setAccessMessage('Sign in to view your digital receipts.');
      setTotalSpending(0);
      setReceipts([]);
      setWallet(null);
      return;
    }
    if (user.role !== UserRole.CUSTOMER) {
      setAccessMessage('Digital receipts are available for customer accounts.');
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
      setLoading(false);
      setRefreshing(false);
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void refresh();
    }, [refresh])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refresh();
  }, [refresh]);

  const goBackToRewards = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.dispatch(
        CommonActions.navigate({ name: 'AppTabs', params: { screen: 'rewards' } })
      );
    }
  }, [navigation]);

  const canScan = !accessMessage;

  const scanTier = useMemo(() => highestUnlockedScanTier(wallet), [wallet]);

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
      setDetailError(msg || 'Could not load this receipt.');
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
    <View style={styles.container}>
      <Header title="Digital Receipts" icon={Receipt} onBackPress={goBackToRewards} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#166534" />}
      >
        {accessMessage ? (
          <View style={styles.guestBanner}>
            <Text style={styles.guestBannerText}>{accessMessage}</Text>
          </View>
        ) : null}

        <View style={styles.topRow}>
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total spending</Text>
            {loading ? (
              <ActivityIndicator color="#166534" style={{ marginTop: 8 }} />
            ) : (
              <Text style={styles.totalValue}>{formatCash(totalSpending)}</Text>
            )}
          </View>
          <TouchableOpacity
            style={[styles.scanReceiptBtn, !canScan && styles.scanReceiptBtnDisabled]}
            onPress={() => canScan && setScanOpen(true)}
            activeOpacity={0.9}
            disabled={!canScan}
          >
            <Camera size={20} color={canScan ? '#fff' : '#9CA3AF'} strokeWidth={2.2} />
            <Text style={[styles.scanReceiptLabel, !canScan && styles.scanReceiptLabelDisabled]}>Scan receipt</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Saved receipts</Text>

        {loading && receipts.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#166534" />
          </View>
        ) : receipts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No receipts yet. Scan one using the button on the right — each scan is saved here and adds to your total
              spending.
            </Text>
          </View>
        ) : (
          <View style={styles.receiptList}>
            {receipts.map((r, index) => (
              <TouchableOpacity
                key={r._id}
                style={styles.receiptCard}
                onPress={() => void openReceipt(r._id)}
                activeOpacity={0.88}
              >
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptDate}>Receipt #{index + 1}</Text>
                  <Text style={styles.receiptAmount}>{formatCash(r.grandTotal)}</Text>
                </View>
                <Text style={styles.receiptMeta}>
                  {r.lineCount} line{r.lineCount === 1 ? '' : 's'} · {formatReceiptDate(r.createdAt)}
                </Text>
                {r.notes ? <Text style={styles.receiptNotes}>{r.notes}</Text> : null}
                <Text style={styles.tapToOpen}>Tap to open details</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <ReceiptScanModal
        visible={scanOpen}
        rewardsTier={scanTier}
        onClose={() => setScanOpen(false)}
        onCompleted={() => {
          void refresh();
        }}
      />

      <Modal visible={detailOpen} animationType="slide" transparent onRequestClose={closeDetail}>
        <View style={styles.detailOverlay}>
          <Pressable style={styles.detailBackdrop} onPress={closeDetail} />
          <View style={styles.detailSheet}>
            <View style={styles.detailHeader}>
              <Text style={styles.detailTitle}>Receipt</Text>
              <TouchableOpacity onPress={closeDetail} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            {detailLoading ? (
              <View style={styles.detailLoading}>
                <ActivityIndicator color="#166534" />
              </View>
            ) : detailError ? (
              <Text style={styles.detailError}>{detailError}</Text>
            ) : detail ? (
              <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detailScrollContent}>
                <Text style={styles.detailMeta}>{formatReceiptDate(detail.createdAt)}</Text>
                {detail.notes ? <Text style={styles.detailNotes}>{detail.notes}</Text> : null}
                <View style={styles.detailTotalsRow}>
                  <Text style={styles.detailTotalsLabel}>Subtotal</Text>
                  <Text style={styles.detailTotalsVal}>{formatCash(detail.totals.subTotal)}</Text>
                </View>
                <View style={styles.detailTotalsRow}>
                  <Text style={styles.detailTotalsLabel}>Tax</Text>
                  <Text style={styles.detailTotalsVal}>{formatCash(detail.totals.tax)}</Text>
                </View>
                <View style={[styles.detailTotalsRow, styles.detailGrandRow]}>
                  <Text style={styles.detailGrandLabel}>Total</Text>
                  <Text style={styles.detailGrandVal}>{formatCash(detail.totals.grandTotal)}</Text>
                </View>
                <Text style={styles.detailLinesTitle}>Line items</Text>
                {detail.items.map((line, i) => (
                  <View key={`${line.name}-${i}`} style={styles.lineRow}>
                    <View style={styles.lineMain}>
                      <Text style={styles.lineName}>{line.name || 'Item'}</Text>
                      <Text style={styles.lineQty}>Qty {line.qty}</Text>
                    </View>
                    <Text style={styles.linePrice}>{formatCash(line.totalPrice)}</Text>
                  </View>
                ))}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default DigitalReceiptsScreen;
