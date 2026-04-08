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
import { LinearGradient } from 'expo-linear-gradient';
import { CommonActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  Receipt,
  Camera,
  X,
  Gift,
  ChevronRight,
  Sparkles,
  FileText,
  Clock,
} from 'lucide-react-native';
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

const HERO_GRADIENT: [string, string, string] = ['#064E3B', '#166534', '#22C55E'];
const DETAIL_HEADER_GRADIENT: [string, string] = ['#022C22', '#166534'];
const DAILY_CASHBACK_STEPS: Array<{ tier: TaskLevel; minReceipts: number; minSpend: number; rateLabel: string }> = [
  { tier: 'bronze', minReceipts: 10, minSpend: 200, rateLabel: '0.8%' },
  { tier: 'silver', minReceipts: 15, minSpend: 300, rateLabel: '1%' },
  { tier: 'gold', minReceipts: 20, minSpend: 400, rateLabel: '1.2%' },
];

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
  const todayUtcKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const todayReceipts = useMemo(
    () => receipts.filter((r) => String(r.createdAt || '').slice(0, 10) === todayUtcKey),
    [receipts, todayUtcKey]
  );
  const todayReceiptCount = todayReceipts.length;
  const todaySpend = useMemo(
    () => Math.round(todayReceipts.reduce((sum, r) => sum + (Number(r.grandTotal) || 0), 0) * 100) / 100,
    [todayReceipts]
  );
  const progressStep = useMemo(() => {
    const bronzeDone = todayReceiptCount >= 10 || todaySpend >= 200;
    const silverDone = todayReceiptCount >= 15 || todaySpend >= 300;
    if (!bronzeDone) return DAILY_CASHBACK_STEPS[0];
    if (!silverDone) return DAILY_CASHBACK_STEPS[1];
    return DAILY_CASHBACK_STEPS[2];
  }, [todayReceiptCount, todaySpend]);
  const receiptsProgressPct = Math.min(100, Math.round((todayReceiptCount / progressStep.minReceipts) * 100));
  const spendProgressPct = Math.min(100, Math.round((todaySpend / progressStep.minSpend) * 100));
  const progressDone = todayReceiptCount >= progressStep.minReceipts || todaySpend >= progressStep.minSpend;
  const progressTitle = progressDone && progressStep.tier === 'gold'
    ? 'Gold daily goal completed'
    : `${progressStep.tier.charAt(0).toUpperCase() + progressStep.tier.slice(1)} daily progress`;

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
      <Header
        title="Digital Receipts"
        subtitle="Saved scans & total spending"
        icon={Receipt}
        onBackPress={goBackToRewards}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#166534" />}
      >
        {accessMessage ? (
          <View style={styles.guestBanner}>
            <View style={styles.guestBannerIconWrap}>
              <Gift size={22} color="#B45309" strokeWidth={2.2} />
            </View>
            <Text style={styles.guestBannerText}>{accessMessage}</Text>
          </View>
        ) : null}

        {canScan ? (
          <LinearGradient colors={HERO_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
            <View style={styles.heroDecor1} />
            <View style={styles.heroDecor2} />
            <Text style={styles.heroKicker}>Rewards receipt spend</Text>
            {loading ? (
              <ActivityIndicator color="#fff" style={{ marginVertical: 8 }} />
            ) : (
              <Text style={styles.heroAmount}>{formatCash(totalSpending)}</Text>
            )}
            <Text style={styles.heroHint}>Running total from receipts you have scanned and saved here.</Text>
            <TouchableOpacity
              style={[styles.heroScanBtn, !canScan && styles.heroScanBtnDisabled]}
              onPress={() => canScan && setScanOpen(true)}
              activeOpacity={0.9}
              disabled={!canScan}
            >
              <Camera size={20} color="#166534" strokeWidth={2.2} />
              <Text style={[styles.heroScanLabel, !canScan && styles.heroScanLabelDisabled]}>Scan receipt</Text>
            </TouchableOpacity>
          </LinearGradient>
        ) : null}

        {canScan ? (
          <View style={styles.progressCard}>
            <View style={styles.progressHeadRow}>
              <Text style={styles.progressTitle}>{progressTitle}</Text>
              <Text style={styles.progressTierPill}>
                {progressStep.tier.toUpperCase()} {progressStep.rateLabel}
              </Text>
            </View>
            <Text style={styles.progressHint}>
              Track today (UTC): hit either receipts or spending to unlock this tier’s daily cashback.
            </Text>

            <View style={styles.progressMetricRow}>
              <Text style={styles.progressMetricLabel}>Receipts</Text>
              <Text style={styles.progressMetricValue}>
                {Math.min(todayReceiptCount, progressStep.minReceipts)}/{progressStep.minReceipts}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${receiptsProgressPct}%` }]} />
            </View>

            <View style={[styles.progressMetricRow, { marginTop: 12 }]}>
              <Text style={styles.progressMetricLabel}>Spending</Text>
              <Text style={styles.progressMetricValue}>
                {formatCash(Math.min(todaySpend, progressStep.minSpend))}/{formatCash(progressStep.minSpend)}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${spendProgressPct}%` }]} />
            </View>
          </View>
        ) : null}

        <View style={styles.sectionHeaderCard}>
          <View style={styles.sectionIconCircle}>
            <FileText size={22} color="#166534" strokeWidth={2.2} />
          </View>
          <View style={styles.sectionHeaderText}>
            <Text style={styles.sectionTitle}>Saved receipts</Text>
            <Text style={styles.sectionSubtitle}>Tap a card for line items and totals</Text>
          </View>
        </View>

        {loading && receipts.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#166534" />
          </View>
        ) : receipts.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Sparkles size={28} color="#166534" strokeWidth={1.8} />
            </View>
            <Text style={styles.emptyTitle}>No receipts yet</Text>
            <Text style={styles.emptyText}>
              Scan a receipt with the button above. Each scan is stored here and adds to your total spending for rewards.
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
                <View style={styles.receiptCardTop}>
                  <View style={styles.receiptLabelCol}>
                    <View style={styles.receiptBadge}>
                      <Text style={styles.receiptBadgeText}>Receipt #{index + 1}</Text>
                    </View>
                    <View style={styles.receiptMetaRow}>
                      <View style={styles.receiptMetaIcon}>
                        <Clock size={13} color="#94A3B8" strokeWidth={2.2} />
                      </View>
                      <Text style={styles.receiptMeta} numberOfLines={2}>
                        {r.lineCount} line{r.lineCount === 1 ? '' : 's'} · {formatReceiptDate(r.createdAt)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.receiptAmount}>{formatCash(r.grandTotal)}</Text>
                </View>
                {r.notes ? <Text style={styles.receiptNotes}>{r.notes}</Text> : null}
                <View style={styles.receiptFooter}>
                  <Text style={styles.tapToOpen}>View details</Text>
                  <ChevronRight size={18} color="#166534" strokeWidth={2.2} />
                </View>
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
          <Pressable style={styles.detailBackdrop} onPress={closeDetail} accessibilityRole="button" accessibilityLabel="Close" />
          <View style={styles.detailSheet}>
            <View style={styles.detailHandle} />
            <LinearGradient colors={DETAIL_HEADER_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.detailHeadGradient}>
              <Text style={styles.detailHeadTitle} numberOfLines={2}>
                Receipt details
              </Text>
              <Pressable
                onPress={closeDetail}
                style={styles.detailCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <X size={22} color="#FFFFFF" strokeWidth={2.2} />
              </Pressable>
            </LinearGradient>
            {detailLoading ? (
              <View style={styles.detailLoading}>
                <ActivityIndicator color="#166534" size="large" />
              </View>
            ) : detailError ? (
              <Text style={styles.detailError}>{detailError}</Text>
            ) : detail ? (
              <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detailScrollContent}>
                <View style={styles.detailSummaryCard}>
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
