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
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CommonActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Receipt,
  Camera,
  X,
  Gift,
  ChevronRight,
  Sparkles,
  FileText,
  Clock,
  AlertCircle,
  ListChecks,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserRole } from '@adipeli/shared-types/src/user';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { Header } from '../../components/Header';
import {
  purchaseRewardsService,
  type CustomerReceiptDetail,
  type DigitalReceiptListItem,
} from '../../services/purchaseRewards';
import { taskCustomerService, type RewardsWallet } from '../../services/task';
import { session } from '../../services/sessionManager';
import { styles } from './styles';

const RECEIPT_DETAIL_SHEET_HEIGHT = Math.round(Dimensions.get('window').height * 0.72);

const HERO_GRADIENT: [string, string, string] = ['#064E3B', '#166534', '#22C55E'];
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

type DigitalReceiptsNavigation = NativeStackNavigationProp<{
  'rewards-receipt-scan': { rewardsTier: TaskLevel };
  AppTabs: { screen?: string; params?: object };
}>;

const DigitalReceiptsScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<DigitalReceiptsNavigation>();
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
    ? 'Gold goal done today'
    : `${progressStep.tier.charAt(0).toUpperCase() + progressStep.tier.slice(1)} today`;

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
    <View style={styles.container}>
      <Header
        title="Digital Receipts"
        subtitle="Your scans & spend"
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
            <Text style={styles.heroKicker}>Reward spend</Text>
            {loading ? (
              <ActivityIndicator color="#fff" style={{ marginVertical: 8 }} />
            ) : (
              <Text style={styles.heroAmount}>{formatCash(totalSpending)}</Text>
            )}
            <Text style={styles.heroHint}>Total from scans saved here.</Text>
            <TouchableOpacity
              style={[styles.heroScanBtn, !canScan && styles.heroScanBtnDisabled]}
              onPress={() =>
                canScan && navigation.navigate('rewards-receipt-scan', { rewardsTier: scanTier })
              }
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
              Today (UTC): meet receipts or spend to unlock daily cash back for this tier.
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
            <Text style={styles.sectionSubtitle}>Tap for details</Text>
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
            <Text style={styles.emptyText}>Tap Scan receipt above. Scans save here and count toward rewards.</Text>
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
                <Receipt size={22} color="#166534" strokeWidth={2.1} />
              </View>
              <View style={styles.detailHeadTextBlock}>
                <Text style={styles.detailHeadKicker}>Receipt</Text>
                <Text style={styles.detailHeadTitle} numberOfLines={2}>
                  Details
                </Text>
              </View>
              <Pressable
                onPress={closeDetail}
                style={styles.detailCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <X size={20} color="#475569" strokeWidth={2.2} />
              </Pressable>
            </View>
            {detailLoading ? (
              <View style={styles.detailLoading}>
                <ActivityIndicator color="#166534" size="large" />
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
                    <ListChecks size={16} color="#166534" strokeWidth={2.2} />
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
                        <View
                          key={`${line.name}-${i}`}
                          style={[styles.lineRowInner, !isLast && styles.lineRowInnerBorder]}
                        >
                          <View style={styles.lineMain}>
                            <Text style={styles.lineName} numberOfLines={3}>
                              {line.name || 'Item'}
                            </Text>
                            <View style={styles.lineMetaRow}>
                              <View style={styles.lineQtyPill}>
                                <Text style={styles.lineQtyPillText}>Qty {line.qty}</Text>
                              </View>
                              {line.qty > 1 ? (
                                <Text style={styles.lineUnitHint}>
                                  {formatCash(line.unitPrice)} each
                                </Text>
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
