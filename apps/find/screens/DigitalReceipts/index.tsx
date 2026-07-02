import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { UserRole } from '@adipeli/shared-types/src/user';

import {
  purchaseRewardsService,
  type DigitalReceiptListItem,
} from '../../services/purchaseRewards';
import { taskCustomerService, type RewardsWallet } from '../../services/task';
import { session } from '../../services/sessionManager';
import { fetchWithCache, queryKeys, queryTTL } from '../../hooks/query';
import type { SavedReceiptItem } from '@/screens/Rewards/shared/rewardsSharedAssets';
import { DigitalReceiptsFigma } from './DigitalReceiptsFigma';
import Toast, { ToastType } from '../../components/Toast';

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

function receiptCardTitle(notes?: string): string {
  const raw = notes?.trim() || 'Receipt scan';
  const splitAt = raw.indexOf('. ');
  return splitAt === -1 ? raw : raw.slice(0, splitAt + 1);
}

function mapReceiptItem(
  r: DigitalReceiptListItem,
  index: number,
  total: number,
): SavedReceiptItem {
  return {
    id: r._id,
    label: `RECEIPT #${total - index}`,
    title: receiptCardTitle(r.notes),
    lines: `${r.lineCount} Line${r.lineCount === 1 ? '' : 's'}`,
    date: formatReceiptDate(r.createdAt),
    amount: formatCash(r.grandTotal),
  };
}

type DigitalReceiptsNavigation = NativeStackNavigationProp<{
  'receipt-details': { receiptId: string };
}>;

const DigitalReceiptsScreen = () => {
  const navigation = useNavigation<DigitalReceiptsNavigation>();
  const [wallet, setWallet] = useState<RewardsWallet | null>(null);
  const [receipts, setReceipts] = useState<DigitalReceiptListItem[]>([]);
  const [totalSpending, setTotalSpending] = useState(0);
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

  const hasLoadedRef = useRef(false);

  const load = useCallback(async (opts?: { force?: boolean }) => {
    const user = await session.getUser();
    if (!user?._id) {
      setAccessMessage('Sign in to see your receipts.');
      setReceipts([]);
      setTotalSpending(0);
      setWallet(null);
      return;
    }
    if (user.role !== UserRole.CUSTOMER) {
      setAccessMessage('Receipts are for customers only.');
      setReceipts([]);
      setTotalSpending(0);
      setWallet(null);
      return;
    }
    setAccessMessage(null);
    const [data, w] = await Promise.all([
      fetchWithCache(
        queryKeys.digitalReceipts(),
        () => purchaseRewardsService.listDigitalReceipts(),
        { staleTime: queryTTL.short, force: opts?.force === true },
      ),
      taskCustomerService.getWallet(),
    ]);
    const payload = data as { receipts: DigitalReceiptListItem[]; totalSpending?: number };
    setWallet(w);
    setReceipts(payload.receipts);
    setTotalSpending(Number(payload.totalSpending) || 0);
  }, []);

  const refresh = useCallback(async () => {
    const user = await session.getUser();
    if (!user?._id || user.role !== UserRole.CUSTOMER) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      await load({ force: true });
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Unable to load receipts. Please check your connection.';
      showFeedback(msg, 'error');
      setReceipts([]);
      setTotalSpending(0);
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

  const receiptRows = useMemo(() => {
    const sorted = [...receipts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    return sorted.map((r, i) => mapReceiptItem(r, i, sorted.length));
  }, [receipts]);

  const openReceipt = useCallback(
    (id: string) => {
      navigation.navigate('receipt-details', { receiptId: id });
    },
    [navigation],
  );

  return (
    <View style={{ flex: 1 }}>
      <DigitalReceiptsFigma
        receipts={receiptRows}
        wallet={wallet}
        totalSpending={totalSpending}
        loading={loading}
        refreshing={refreshing}
        accessMessage={accessMessage}
        onRefresh={onRefresh}
        onReceiptPress={openReceipt}
      />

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
