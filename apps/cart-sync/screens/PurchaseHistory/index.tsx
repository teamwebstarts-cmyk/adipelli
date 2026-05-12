import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  SafeAreaView,
  Modal,
  RefreshControl,
  Alert,
  Dimensions,
  Image,
  Platform,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import { purchaseService } from '../../services';
import { IPurchase, PaymentType, PurchaseStatus } from '@adipeli/shared-types/src/purchase';
import { useAuth } from '../../hooks/useAuth';
import { Package, AlertCircle, Store, ArrowRight, Clock } from 'lucide-react-native';
import { useFeedback } from '../../components/FeedbackSystem';
import { Skeleton } from '../../components/SkeletonLoader';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { PurchaseHistoryChart } from './PurchaseHistoryChart';
import { ReceiptScanModal } from './ReceiptScanModal';
import { PurchaseHistoryActivityModal } from './PurchaseHistoryActivityModal';
import { PurchaseHistoryDetailModal } from './PurchaseHistoryDetailModal';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BAND_SCALE,
  FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT,
  FIGMA_CHECKOUT_SUMMARY_HEADER_BOTTOM_GAP_PT,
  FIGMA_CHECKOUT_SUMMARY_STAT_CARD_H_PT,
} from '../constants/screenHeader';
import {
  storeNotFoundTitleStyle,
  storeNotFoundSubtitleStyle,
  storeNotFoundCtaLabelStyle,
} from '../../styles/storeNotFoundEmptyState';
import {
  pendingApprovalHeaderStyle,
  pendingApprovalScrollContent,
  pendingApprovalScreenBackground,
} from '../../styles/pendingApprovalEmptyState';

/** Display payment in purchase history aligned with scanned receipt semantics. */
function formatPurchasePaymentLabel(payment: string | undefined): string {
  if (!payment) return 'N/A';
  switch (payment.toLowerCase()) {
    case PaymentType.COD:
      return 'Cash';
    case PaymentType.PREPAID:
      return 'Card / digital';
    case PaymentType.CREDIT:
      return 'Store credit';
    default:
      return payment.toUpperCase();
  }
}

// Memoized Search Input Component to prevent re-renders and fix typing issues
const SearchInput = React.memo(({
  value,
  onChangeText,
  placeholder
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}) => {
  // Use ref to avoid dependency on onChangeText which might change
  const onChangeTextRef = useRef(onChangeText);
  useEffect(() => {
    onChangeTextRef.current = onChangeText;
  }, [onChangeText]);

  const handleChange = useCallback((text: string) => {
    onChangeTextRef.current(text);
  }, []); // No dependencies - stable function

  return (
    <TextInput
      style={styles.searchInput}
      placeholder={placeholder}
      placeholderTextColor="#9CA3AF"
      value={value}
      onChangeText={handleChange}
      blurOnSubmit={false}
      autoCorrect={false}
      autoCapitalize="none"
      returnKeyType="search"
    />
  );
});

/** Figma 101:11464 — Purchase History */
const FIGMA_W = 428;

const PH = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#7d7b7b',
  muted2: '#9f9e9e',
  inStock: '#04c129',
  cardBorder: '#ebebeb',
  inputBorder: '#dddddd',
  screenBg: '#ffffff',
  forgottenAccent: '#ffc508',
  redWell: '#ffeded',
  redWellBorder: '#ff6c6c',
};

const PH_ASSETS = {
  bodyGradientBg: require('../../assets/images/dashboard/body-gradient-bg.png'),
  headerBgShared: require('../../assets/images/dashboard/header-bg.png'),
  backChevron: require('../../assets/images/dashboard/back-chevron-figma.png'),
  headerBarcodeScanner: require('../../assets/images/purchase-history/header-barcode-scanner.png'),
  headerTrend: require('../../assets/images/purchase-history/header-trend-white.png'),
  statTotalPurchase: require('../../assets/images/purchase-history/stat-total-purchase.png'),
  statThisMonth: require('../../assets/images/purchase-history/stat-this-month.png'),
  statPending: require('../../assets/images/purchase-history/stat-pending.png'),
  dotSep: require('../../assets/images/inventory/dot-in-stock.png'),
};

function phU(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function phCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

function phStatMiniShadow() {
  return {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.01,
    shadowRadius: 10,
    elevation: 2,
  };
}

const phStyles = StyleSheet.create({
  miniStatCard: { borderWidth: 1 },
  miniStatIconRow: { width: '100%', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  miniStatIconWell: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  miniStatValue: { fontFamily: 'Parkinsans_600SemiBold', color: PH.primaryText },
  miniStatLabel: { fontFamily: 'Parkinsans_400Regular', color: PH.muted },
});

type MiniKind = 'total' | 'month' | 'pending';

function PurchaseMiniStat({
  kind,
  value,
  label,
  sx,
  minHeight,
}: {
  kind: MiniKind;
  value: string;
  label: string;
  sx: number;
  minHeight: number;
}) {
  const border =
    kind === 'pending' ? 'rgba(255,197,8,0.35)' : 'rgba(4,193,41,0.28)';
  const grad =
    kind === 'pending'
      ? (['#ffffff', '#fff5cd'] as const)
      : (['#ffffff', '#e3f8e6'] as const);
  const iconBorder = kind === 'pending' ? PH.forgottenAccent : PH.inStock;
  const iconWell = phU(35.697, sx);
  const iconSize = Math.round(phU(19, sx));
  const iconInner = (() => {
    switch (kind) {
      case 'total':
        return (
          <Image
            source={PH_ASSETS.statTotalPurchase}
            style={{ width: iconSize, height: iconSize }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        );
      case 'month':
        return (
          <Image
            source={PH_ASSETS.statThisMonth}
            style={{ width: iconSize, height: iconSize * (11.2649 / 19.3182) }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        );
      default:
        return (
          <Image
            source={PH_ASSETS.statPending}
            style={{ width: iconSize, height: iconSize }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        );
    }
  })();

  return (
    <View
      style={[
        phStyles.miniStatCard,
        {
          flex: 1,
          minWidth: 0,
          minHeight,
          borderRadius: phU(10, sx),
          borderColor: border,
          paddingHorizontal: phU(10, sx),
          paddingTop: phU(13, sx),
          paddingBottom: phU(12, sx),
          overflow: 'hidden',
        },
        phStatMiniShadow(),
      ]}
    >
      <LinearGradient colors={[...grad]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <View style={phStyles.miniStatIconRow}>
        <View
          style={[
            phStyles.miniStatIconWell,
            {
              width: iconWell,
              height: iconWell,
              borderRadius: phU(10, sx),
              borderColor: iconBorder,
              backgroundColor: 'rgba(255,255,255,0.9)',
            },
          ]}
        >
          {iconInner}
        </View>
      </View>
      <Text style={[phStyles.miniStatValue, { fontSize: phU(18, sx), lineHeight: phU(23, sx), marginTop: phU(12, sx) }]}>
        {value}
      </Text>
      <Text
        style={[phStyles.miniStatLabel, { fontSize: phU(12, sx), lineHeight: phU(16, sx), marginTop: phU(4, sx) }]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </View>
  );
}

export default function PurchaseHistory() {
  const navigation = useNavigation();
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { user, store, isLoading: authLoading } = useAuth();
  const feedback = useFeedback();
  // const [searchQuery, setSearchQuery] = useState('');
  const [selectedPurchase, setSelectedPurchase] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [graphModalVisible, setGraphModalVisible] = useState(false);
  const [receiptScanVisible, setReceiptScanVisible] = useState(false);
  const now = new Date();
  const [exportStartDate, setExportStartDate] = useState<Date>(() => {
    const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d;
  });
  const [exportEndDate, setExportEndDate] = useState<Date>(() => {
    const d = new Date(); d.setHours(23, 59, 59, 999); return d;
  });
  const [exportDatePickerVisible, setExportDatePickerVisible] = useState(false);
  const [exportPickingFor, setExportPickingFor] = useState<'start' | 'end'>('start');
  const [iosPickerTempDate, setIosPickerTempDate] = useState<Date>(new Date());
  const [purchases, setPurchases] = useState<IPurchase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Fetch purchases from backend
  const fetchPurchases = useCallback(async (isRefresh: boolean = false, isInitial: boolean = false) => {
    if (!store?._id) {
      setPurchases([]);
      setIsLoading(false);
      setIsInitialLoading(false);
      if (isRefresh) {
        setIsRefreshing(false);
      }
      return;
    }

    try {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        // Only set initial loading on first fetch
        if (isInitial) {
          setIsInitialLoading(true);
        }
      }

      const fetchedPurchases = await purchaseService.find({ storeId: store._id });
      setPurchases(fetchedPurchases || []);
    } catch (err: any) {
      console.error('[PurchaseHistory] Error fetching purchases:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to load purchase history');
      setPurchases([]);
    } finally {
      setIsLoading(false);
      setIsInitialLoading(false);
      if (isRefresh) {
        setIsRefreshing(false);
      }
    }
  }, [store?._id, feedback]);

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    fetchPurchases(true);
  }, [fetchPurchases]);

  // Initial check: if no store, show empty state only after auth loading is complete
  useEffect(() => {
    if (!authLoading && !store?._id) {
      setPurchases([]);
      setIsLoading(false);
      setIsInitialLoading(false);
    }
  }, [store?._id, authLoading]);

  const hasLoadedDataRef = useRef(false);
  const lastStoreIdRef = useRef<string | null>(null);
  const isInitialFetchRef = useRef(true);

  // Fetch purchases every time screen is focused so new purchases (e.g. from Save History) show immediately
  useFocusEffect(
    useCallback(() => {
      if (authLoading) return;
      const currentStoreId = store?._id;

      if (currentStoreId) {
        if (currentStoreId !== lastStoreIdRef.current) {
          isInitialFetchRef.current = true;
        }
        lastStoreIdRef.current = currentStoreId;
        const isInitial = isInitialFetchRef.current;
        isInitialFetchRef.current = false;
        fetchPurchases(false, isInitial);
        hasLoadedDataRef.current = true;
      } else {
        setPurchases([]);
        setIsLoading(false);
        setIsInitialLoading(false);
      }
    }, [store?._id, fetchPurchases, authLoading])
  );

  // Helper functions to format purchase data for display
  const formatDate = (dateString: Date | undefined) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };

  const formatPurchaseCardDate = (dateString: Date | undefined) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatTime = (dateString: Date | undefined) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const formatCurrency = (amount: number | undefined) => {
    if (amount === undefined || amount === null) return '$0';
    return `$${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getPurchaseTotalAmount = (purchase: IPurchase | null | undefined): number => {
    if (!purchase) return 0;
    const lineSum = (purchase.items || []).reduce((sum, item: any) => sum + (Number(item?.totalPrice) || 0), 0);
    const raw = purchase.totals?.grandTotal ?? purchase.totals?.subTotal ?? lineSum;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const getPurchaseSupplierLabel = (purchase: IPurchase): string => {
    const wh = purchase.warehouseId as any;
    if (wh && typeof wh === 'object' && wh.name) return String(wh.name);
    const rw = (purchase as any).receiptWarehouseName;
    if (rw && String(rw).trim()) return String(rw).trim();
    const st = purchase.storeId as any;
    if (st && typeof st === 'object' && st.name) return String(st.name);
    return store?.name || 'Store';
  };

  const pdfMoney = (amount: number | undefined) => {
    const n = amount === undefined || amount === null || !Number.isFinite(amount) ? 0 : amount;
    return `$${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getPurchasePdfBodyContent = (purchase: IPurchase, supplierLabel: string): string => {
    const date = formatDate(purchase.createdAt);
    const time = formatTime(purchase.createdAt);
    const status = purchase.status ? purchase.status.charAt(0).toUpperCase() + purchase.status.slice(1) : 'N/A';
    const payment = formatPurchasePaymentLabel(purchase.payment);
    const items = (purchase.items || []).map((item: any) => {
      const upcValue = item.snapshot?.upc || item.productId?.upc || '';
      const unit = item.unitPrice;
      const lineTot = item.totalPrice ?? (typeof unit === 'number' && item.qty ? unit * item.qty : 0);
      return `<tr>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${escapeHtml(item.snapshot?.name || 'Product')}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${item.qty ?? 0}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${pdfMoney(unit)}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${pdfMoney(lineTot)}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${upcValue ? escapeHtml(String(upcValue)) : '-'}</td>
      </tr>`;
    }).join('');
    const sub = purchase.totals?.subTotal;
    const tax = purchase.totals?.tax;
    const grand = purchase.totals?.grandTotal;
    return `
  <div style="font-family:sans-serif;padding:20px;color:#1f2937;">
  <h1 style="color:#166534;margin-bottom:4px;">Purchase Receipt</h1>
  <p style="color:#6b7280;margin-bottom:20px;">${escapeHtml(supplierLabel)}</p>
  <table style="width:100%;margin-bottom:16px;">
    <tr><td style="padding:4px 8px 4px 0;color:#6b7280;">Date</td><td>${escapeHtml(date)}</td></tr>
    <tr><td style="padding:4px 8px 4px 0;color:#6b7280;">Time</td><td>${escapeHtml(time)}</td></tr>
    <tr><td style="padding:4px 8px 4px 0;color:#6b7280;">Status</td><td>${escapeHtml(status)}</td></tr>
    <tr><td style="padding:4px 8px 4px 0;color:#6b7280;">Payment</td><td>${escapeHtml(payment)}</td></tr>
  </table>
  <h2 style="font-size:16px;margin-bottom:8px;">Items</h2>
  <table style="width:100%;border-collapse:collapse;">
    <thead><tr style="background:#f3f4f6;">
      <th style="text-align:left;padding:8px;">Product</th>
      <th style="text-align:right;padding:8px;">Qty</th>
      <th style="text-align:right;padding:8px;">Unit price</th>
      <th style="text-align:right;padding:8px;">Line total</th>
      <th style="text-align:left;padding:8px;">UPC</th>
    </tr></thead>
    <tbody>${items}</tbody>
  </table>
  <div style="margin-top:20px;padding-top:12px;border-top:2px solid #e5e7eb;max-width:320px;margin-left:auto;">
    <table style="width:100%;font-size:14px;">
      <tr><td style="padding:4px 0;color:#6b7280;">Subtotal</td><td style="padding:4px 0;text-align:right;font-weight:600;">${pdfMoney(sub)}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;">Tax</td><td style="padding:4px 0;text-align:right;font-weight:600;">${pdfMoney(tax)}</td></tr>
      <tr><td style="padding:8px 0 0;font-size:16px;font-weight:800;color:#166534;">Grand total</td><td style="padding:8px 0 0;text-align:right;font-size:16px;font-weight:800;color:#166534;">${pdfMoney(grand)}</td></tr>
    </table>
  </div>
  </div>`;
  };

  const getPurchasePdfHtml = (purchase: IPurchase, supplierLabel: string): string => {
    const date = formatDate(purchase.createdAt);
    const body = getPurchasePdfBodyContent(purchase, supplierLabel);
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Purchase ${escapeHtml(date)}</title>
  <style>@page{margin:20px;}</style>
</head>
<body style="font-family:sans-serif;padding:20px;color:#1f2937;">${body}</body>
</html>`;
  };

  const getConsolidatedPdfHtml = (purchases: IPurchase[], title: string): string => {
    const pageBreaks = purchases.map((p, i) =>
      getPurchasePdfBodyContent(p, getPurchaseSupplierLabel(p)) + (i < purchases.length - 1 ? '<div style="page-break-after: always;"></div>' : '')
    ).join('');
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>${escapeHtml(title)}</title>
  <style>@page{margin:20px;}</style>
</head>
<body style="font-family:sans-serif;color:#1f2937;">${pageBreaks}</body>
</html>`;
  };

  const escapeHtml = (text: string): string => {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  const handleDownloadPurchasePdf = useCallback(async (purchase: IPurchase) => {
    try {
      const html = getPurchasePdfHtml(purchase, getPurchaseSupplierLabel(purchase));
      await Print.printAsync({ html });
    } catch (err: any) {
      const msg: string = err?.message || err?.toString() || 'Failed to generate PDF';
      console.error('[PurchaseHistory] PDF download error:', msg);
      Alert.alert('PDF Error', msg);
    }
  }, [store?.name]);

  const purchasesByRange = React.useMemo(() => {
    const start = exportStartDate.getTime();
    const end = exportEndDate.getTime();
    return purchases.filter(p => {
      const d = new Date(p.createdAt || 0).getTime();
      return d >= start && d <= end;
    });
  }, [purchases, exportStartDate, exportEndDate]);

  const openExportDatePicker = (which: 'start' | 'end') => {
    setIosPickerTempDate(which === 'start' ? exportStartDate : exportEndDate);
    setExportPickingFor(which);
    setExportDatePickerVisible(true);
  };

  const onDatePickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setExportDatePickerVisible(false);
      if (event.type === 'dismissed' || !selected) return;
      applyPickedDate(selected);
    } else {
      // iOS: track temp value, confirm on button press
      if (selected) setIosPickerTempDate(selected);
    }
  };

  const applyPickedDate = (date: Date) => {
    if (exportPickingFor === 'start') {
      const d = new Date(date); d.setHours(0, 0, 0, 0);
      setExportStartDate(d);
      if (d.getTime() > exportEndDate.getTime()) {
        const e = new Date(date); e.setHours(23, 59, 59, 999);
        setExportEndDate(e);
      }
    } else {
      const d = new Date(date); d.setHours(23, 59, 59, 999);
      setExportEndDate(d);
      if (d.getTime() < exportStartDate.getTime()) {
        const s = new Date(date); s.setHours(0, 0, 0, 0);
        setExportStartDate(s);
      }
    }
  };

  const confirmIosPicker = () => {
    applyPickedDate(iosPickerTempDate);
    setExportDatePickerVisible(false);
  };

  const formatPickerDate = (date: Date) =>
    date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const handleDownloadRangePdf = useCallback(async () => {
    if (purchasesByRange.length === 0) {
      feedback.error('No purchases in selected date range');
      return;
    }
    try {
      const title = `Purchases ${formatPickerDate(exportStartDate)} - ${formatPickerDate(exportEndDate)}`;
      const html = getConsolidatedPdfHtml(purchasesByRange, title);
      await Print.printAsync({ html });
    } catch (err: any) {
      const msg: string = err?.message || err?.toString() || 'Failed to generate PDF';
      console.error('[PurchaseHistory] Range PDF error:', msg);
      Alert.alert('PDF Error', msg);
    }
  }, [purchasesByRange, exportStartDate, exportEndDate, feedback]);

  const filteredPurchases = purchases;

  const getPurchaseAmount = useCallback((purchase: IPurchase) => {
    const lineSum = (purchase.items || []).reduce((sum, item: any) => sum + (Number(item?.totalPrice) || 0), 0);
    const raw = purchase.totals?.grandTotal ?? purchase.totals?.subTotal ?? lineSum;
    const amount = Number(raw);
    return Number.isFinite(amount) && amount > 0 ? amount : 0;
  }, []);

  const thisMonthSpend = purchases.reduce((sum, p) => {
    const d = new Date(p.createdAt || 0);
    const isThisMonth = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return sum + (isThisMonth ? getPurchaseAmount(p) : 0);
  }, 0);

  const thisYearSpend = purchases.reduce((sum, p) => {
    const d = new Date(p.createdAt || 0);
    return sum + (d.getFullYear() === now.getFullYear() ? getPurchaseAmount(p) : 0);
  }, 0);

  const handlePurchaseClick = (purchase: IPurchase) => {
    setSelectedPurchase(purchase);
    setModalVisible(true);
  };

  const handleDeletePurchase = useCallback((purchase: IPurchase) => {
    Alert.alert(
      'Delete Purchase',
      'Are you sure you want to delete this purchase? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!purchase._id) {
              Alert.alert('Error', 'Purchase ID is missing');
              return;
            }

            try {
              setIsLoading(true);
              await purchaseService.delete(purchase._id);
              Alert.alert('Success', 'Purchase deleted successfully');
              // Refresh the purchases list
              await fetchPurchases();
            } catch (err: any) {
              console.error('[PurchaseHistory] Error deleting purchase:', err);
              const errorMessage = getUserFriendlyErrorMessage(err);
              feedback.error(errorMessage || 'Failed to delete purchase');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  }, [fetchPurchases]);

  // Store not setup: show empty state with CTA to setup store
  if (user && !store) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={styles.header}>
          <View style={styles.headerPattern}>
            <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
            <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
            <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
          </View>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Purchase History</Text>
              <Text style={styles.headerSubtitle}>Store setup required</Text>
            </View>
          </View>
        </View>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, paddingVertical: isShortScreen ? 16 : 24 }}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Decorative Background Circles */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={{
              position: 'absolute',
              width: 200,
              height: 200,
              borderRadius: 100,
              backgroundColor: 'rgba(22, 101, 52, 0.05)',
              top: -50,
              right: -50,
            }} />
            <View style={{
              position: 'absolute',
              width: 150,
              height: 150,
              borderRadius: 75,
              backgroundColor: 'rgba(22, 101, 52, 0.03)',
              bottom: -30,
              left: -30,
            }} />
          </View>

          {/* Icon Container with Gradient */}
          {(() => {
            const iconContainerSize = isSmallScreen || isShortScreen ? 100 : 120;
            const iconInnerSize = isSmallScreen || isShortScreen ? 84 : 100;
            const iconSize = isSmallScreen || isShortScreen ? 40 : 48;
            return (
              <View style={{
                width: iconContainerSize,
                height: iconContainerSize,
                borderRadius: iconContainerSize / 2,
                marginBottom: isShortScreen ? 16 : 24,
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: '#166534',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.25,
                shadowRadius: 16,
                elevation: 10,
              }}>
                <LinearGradient
                  colors={['#15803d', '#166534', '#14532d']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: iconContainerSize / 2,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <View style={{
                    width: iconInnerSize,
                    height: iconInnerSize,
                    borderRadius: iconInnerSize / 2,
                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 2,
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                  }}>
                    <Store color="#FFFFFF" size={iconSize} strokeWidth={2.5} />
                  </View>
                </LinearGradient>
              </View>
            );
          })()}

          {/* Title */}
          <Text style={storeNotFoundTitleStyle(isSmallScreen, isShortScreen)}>
            Store Not Found
          </Text>

          {/* Subtitle */}
          <Text style={storeNotFoundSubtitleStyle(isSmallScreen, isShortScreen)}>
            Set up your store to start viewing purchase history, tracking orders, and managing your business.
          </Text>

          {/* Action Button */}
          <TouchableOpacity
            style={{
              width: '100%',
              maxWidth: 300,
              marginTop: 4,
            }}
            onPress={() => (navigation as any).navigate('store-setup')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#15803d', '#166534', '#14532d']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: isSmallScreen || isShortScreen ? 13 : 15,
                paddingHorizontal: 24,
                borderRadius: 16,
                gap: 10,
                shadowColor: '#166534',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.35,
                shadowRadius: 12,
                elevation: 8,
              }}
            >
              <Store color="#FFFFFF" size={18} strokeWidth={2.5} />
              <Text style={storeNotFoundCtaLabelStyle(isSmallScreen, isShortScreen)}>
                Set Up Store
              </Text>
              <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Store pending approval
  if (user && store && !store.verified) {
    return (
      <View style={[styles.container, { backgroundColor: pendingApprovalScreenBackground }]}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={[styles.header, pendingApprovalHeaderStyle]}>
          <View style={styles.headerPattern}>
            <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
            <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
            <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
          </View>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Purchase History</Text>
              <Text style={styles.headerSubtitle}>Pending approval</Text>
            </View>
            <View style={styles.headerRight} />
          </View>
        </View>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={pendingApprovalScrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(22, 101, 52, 0.05)', top: -50, right: -50 }} />
            <View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(22, 101, 52, 0.03)', bottom: -30, left: -30 }} />
          </View>

          {(() => {
            const iconContainerSize = isSmallScreen || isShortScreen ? 100 : 120;
            const iconInnerSize = isSmallScreen || isShortScreen ? 84 : 100;
            const iconSize = isSmallScreen || isShortScreen ? 40 : 48;
            return (
              <View style={{ width: iconContainerSize, height: iconContainerSize, borderRadius: iconContainerSize / 2, marginBottom: isShortScreen ? 16 : 24, justifyContent: 'center', alignItems: 'center', shadowColor: '#166534', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 10 }}>
                <LinearGradient colors={['#15803d', '#166534', '#14532d']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: '100%', height: '100%', borderRadius: iconContainerSize / 2, justifyContent: 'center', alignItems: 'center' }}>
                  <View style={{ width: iconInnerSize, height: iconInnerSize, borderRadius: iconInnerSize / 2, backgroundColor: 'rgba(255, 255, 255, 0.15)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'rgba(255, 255, 255, 0.3)' }}>
                    <Clock color="#FFFFFF" size={iconSize} strokeWidth={2.5} />
                  </View>
                </LinearGradient>
              </View>
            );
          })()}

          <Text style={storeNotFoundTitleStyle(isSmallScreen, isShortScreen)}>
            Pending Approval
          </Text>

          <Text style={storeNotFoundSubtitleStyle(isSmallScreen, isShortScreen)}>
            Under review. We'll notify you when it's approved.
          </Text>

          <TouchableOpacity
            style={{ width: '100%', maxWidth: 300, marginTop: 4 }}
            onPress={() => (navigation as any).navigate('store-setup')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#15803d', '#166534', '#14532d']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: isSmallScreen || isShortScreen ? 13 : 15, paddingHorizontal: 24, borderRadius: 16, gap: 10, shadowColor: '#166534', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8 }}
            >
              <Clock color="#FFFFFF" size={18} strokeWidth={2.5} />
              <Text style={storeNotFoundCtaLabelStyle(isSmallScreen, isShortScreen)}>
                View Store Status
              </Text>
              <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }


  const sx = screenW / FIGMA_W;
  const contentW = phU(385, sx);
  const insetX = phU(21.38, sx);
  const headerImgH = phU(FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = phU(FIGMA_CHECKOUT_SUMMARY_HEADER_BOTTOM_GAP_PT, sx);
  const miniStatCardMinH = phU(FIGMA_CHECKOUT_SUMMARY_STAT_CARD_H_PT, sx);
  const bodyGradH = screenW * (960 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const thisMonthPurchaseCount = purchases.filter((p) => {
    const purchaseDate = new Date(p.createdAt || '');
    return purchaseDate.getMonth() === now.getMonth() && purchaseDate.getFullYear() === now.getFullYear();
  }).length;
  const pendingPurchaseCount = purchases.filter(
    (p) => p.status === PurchaseStatus.CREATED || p.status === PurchaseStatus.PARTIAL,
  ).length;

  return (
    <View style={{ flex: 1, backgroundColor: PH.screenBg, paddingBottom: 80 }}>
      <StatusBar barStyle="light-content" backgroundColor={PH.headerGreen} />

      <View style={{ zIndex: 10, elevation: 10, backgroundColor: PH.screenBg, width: screenW }} pointerEvents="box-none">
        <View style={{ height: headerBlockH, width: '100%', overflow: 'hidden', backgroundColor: PH.headerGreen }}>
          <View style={{ height: insets.top, width: screenW, backgroundColor: PH.headerGreen }} />
          <View style={{ width: screenW, height: headerImgH, overflow: 'hidden', backgroundColor: PH.headerGreen }}>
            <Image
              source={PH_ASSETS.headerBgShared}
              style={{ width: screenW, height: headerImgH }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              StyleSheet.absoluteFillObject,
              {
                zIndex: 2,
                flexDirection: 'column',
                justifyContent: 'flex-start',
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={{ paddingHorizontal: insetX, width: '100%' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', width: '100%' }}>
                <Pressable
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  onPress={() => {
                    if ((navigation as any).canGoBack?.()) {
                      navigation.goBack();
                    } else {
                      (navigation as any).navigate('home');
                    }
                  }}
                  style={{ alignSelf: 'flex-start', paddingVertical: 2, paddingRight: 12, marginLeft: phU(8, sx) }}
                >
                  <Image
                    source={PH_ASSETS.backChevron}
                    style={{ height: phU(15, sx), aspectRatio: 23 / 18 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', width: '100%', marginTop: phU(18, sx) }}>
                <View style={{ flex: 1, minWidth: 0, marginRight: phU(12, sx) }}>
                  <Text
                    style={{
                      fontFamily: 'Parkinsans_700Bold',
                      color: '#ffffff',
                      textTransform: 'capitalize',
                      fontSize: phU(24, sx),
                      lineHeight: phU(33, sx),
                    }}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Purchase History
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'Parkinsans_400Regular',
                      color: '#ffffff',
                      fontSize: phU(14, sx),
                      lineHeight: phU(25, sx),
                      marginTop: phU(4, sx),
                    }}
                  >
                    Track all your orders
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Scan receipt with OCR"
                    hitSlop={8}
                    style={{ padding: 4 }}
                    onPress={() => setReceiptScanVisible(true)}
                  >
                    <Image
                      source={PH_ASSETS.headerBarcodeScanner}
                      style={{ width: phU(28, sx), height: phU(28, sx) }}
                      resizeMode="contain"
                    />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View purchase history graph"
                    hitSlop={8}
                    style={{ padding: 4, marginLeft: phU(10, sx) }}
                    onPress={() => setGraphModalVisible(true)}
                  >
                    <Image
                      source={PH_ASSETS.headerTrend}
                      style={{
                        width: phU(30, sx),
                        height: phU((30 * 11.2649) / 19.3182, sx),
                      }}
                      resizeMode="contain"
                    />
                  </Pressable>
                  {purchases.length > 0 ? (
                    <View
                      style={{
                        marginLeft: phU(10, sx),
                        minWidth: phU(36, sx),
                        paddingHorizontal: phU(8, sx),
                        height: phU(36, sx),
                        borderRadius: phU(8, sx),
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.35)',
                      }}
                    >
                      <Text style={{ fontFamily: 'Parkinsans_600SemiBold', color: '#ffffff', fontSize: phU(14, sx) }}>
                        {purchases.length}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'stretch', width: '100%', marginTop: phU(18, sx), gap: phU(8, sx) }}>
                <PurchaseMiniStat
                  kind="total"
                  value={String(purchases.length)}
                  label="Total Purchase"
                  sx={sx}
                  minHeight={miniStatCardMinH}
                />
                <PurchaseMiniStat
                  kind="month"
                  value={String(thisMonthPurchaseCount)}
                  label="This Month"
                  sx={sx}
                  minHeight={miniStatCardMinH}
                />
                <PurchaseMiniStat
                  kind="pending"
                  value={String(pendingPurchaseCount)}
                  label="Pending"
                  sx={sx}
                  minHeight={miniStatCardMinH}
                />
              </View>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: navInset + phU(16, sx) }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={[PH.headerGreen]} tintColor={PH.headerGreen} />
        }
      >
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: -1, height: bodyGradH }} pointerEvents="none">
          <Image
            source={PH_ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        {purchases.length > 0 && (
          <View style={{ paddingHorizontal: insetX, marginTop: phU(18, sx) }}>
            <View
              style={[
                {
                  width: contentW,
                  backgroundColor: '#ffffff',
                  borderRadius: phU(10, sx),
                  padding: phU(14, sx),
                  borderWidth: 1,
                  borderColor: PH.cardBorder,
                },
                phCardShadow(),
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    width: phU(45, sx),
                    height: phU(45, sx),
                    borderRadius: phU(10, sx),
                    borderWidth: 1,
                    borderColor: 'rgba(4,193,41,0.08)',
                    backgroundColor: '#f8f8f8',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="clipboard-outline" size={Math.round(phU(24, sx))} color={PH.inStock} />
                </View>
                <View style={{ flex: 1, minWidth: 0, marginLeft: phU(12, sx) }}>
                  <Text
                    style={{
                      fontFamily: 'Parkinsans_500Medium',
                      color: PH.primaryText,
                      textTransform: 'capitalize',
                      fontSize: phU(14, sx),
                      lineHeight: phU(18, sx),
                    }}
                  >
                    Export Reports
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'Parkinsans_400Regular',
                      color: PH.muted2,
                      textTransform: 'capitalize',
                      fontSize: phU(12, sx),
                      lineHeight: phU(20, sx),
                      marginTop: phU(4, sx),
                    }}
                  >
                    Download purchase as PDF
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Export PDF for selected range"
                  style={{
                    width: phU(35, sx),
                    height: phU(35, sx),
                    borderRadius: phU(8, sx),
                    borderWidth: 1,
                    borderColor: 'rgba(4,193,41,0.08)',
                    backgroundColor: 'rgba(4,193,41,0.06)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: purchasesByRange.length === 0 ? 0.45 : 1,
                  }}
                  onPress={handleDownloadRangePdf}
                  disabled={purchasesByRange.length === 0}
                >
                  <Ionicons name="download-outline" size={Math.round(phU(18, sx))} color={PH.inStock} />
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', marginTop: phU(14, sx), gap: phU(10, sx), alignSelf: 'stretch' }}>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: phU(55, sx),
                    borderRadius: phU(10, sx),
                    borderWidth: 1,
                    borderColor: PH.inputBorder,
                    backgroundColor: '#ffffff',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    justifyContent: 'center',
                  }}
                  onPress={() => openExportDatePicker('start')}
                >
                  <Text
                    style={{
                      fontFamily: 'Parkinsans_400Regular',
                      color: PH.muted2,
                      textTransform: 'uppercase',
                      fontSize: phU(12, sx),
                    }}
                  >
                    FROM
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                    <Text
                      style={{
                        fontFamily: 'Parkinsans_500Medium',
                        color: PH.primaryText,
                        textTransform: 'capitalize',
                        flex: 1,
                        fontSize: phU(12, sx),
                      }}
                    >
                      {formatPickerDate(exportStartDate)}
                    </Text>
                    <Ionicons name="calendar-outline" size={Math.round(phU(16, sx))} color={PH.bodyText} />
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: phU(55, sx),
                    borderRadius: phU(10, sx),
                    borderWidth: 1,
                    borderColor: PH.inputBorder,
                    backgroundColor: '#ffffff',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    justifyContent: 'center',
                  }}
                  onPress={() => openExportDatePicker('end')}
                >
                  <Text
                    style={{
                      fontFamily: 'Parkinsans_400Regular',
                      color: PH.muted2,
                      textTransform: 'uppercase',
                      fontSize: phU(12, sx),
                    }}
                  >
                    TO
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                    <Text
                      style={{
                        fontFamily: 'Parkinsans_500Medium',
                        color: PH.primaryText,
                        textTransform: 'capitalize',
                        flex: 1,
                        fontSize: phU(12, sx),
                      }}
                    >
                      {formatPickerDate(exportEndDate)}
                    </Text>
                    <Ionicons name="calendar-outline" size={Math.round(phU(16, sx))} color={PH.bodyText} />
                  </View>
                </TouchableOpacity>
              </View>
              {/* {purchasesByRange.length === 0 ? (
                <Text style={{ fontFamily: 'Parkinsans_400Regular', color: PH.muted2, fontSize: phU(11, sx), marginTop: phU(10, sx) }}>
                  No records in selected range
                </Text>
              ) : (
                <Text style={{ fontFamily: 'Parkinsans_500Medium', color: PH.headerGreen, fontSize: phU(11, sx), marginTop: phU(10, sx) }}>
                  {purchasesByRange.length} record{purchasesByRange.length === 1 ? '' : 's'} in range
                </Text>
              )} */}
            </View>
          </View>
        )}

        {filteredPurchases.length > 0 && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: insetX,
              marginTop: phU(22, sx),
            }}
          >
            <Text
              style={{
                fontFamily: 'Parkinsans_600SemiBold',
                color: PH.primaryText,
                textTransform: 'capitalize',
                fontSize: phU(20, sx),
                lineHeight: phU(33, sx),
              }}
            >
              Recent Transaction
            </Text>
            <Text
              style={{
                fontFamily: 'Parkinsans_500Medium',
                color: PH.headerGreen,
                textTransform: 'capitalize',
                fontSize: phU(14, sx),
                lineHeight: phU(33, sx),
              }}
            >
              {filteredPurchases.length} purchase{filteredPurchases.length === 1 ? '' : 's'}
            </Text>
          </View>
        )}

        {isLoading && purchases.length === 0 ? (
          <View style={{ paddingHorizontal: insetX, paddingBottom: phU(24, sx) }}>
            {[1, 2, 3, 4].map((i) => (
              <View
                key={i}
                style={[
                  {
                    marginBottom: phU(16, sx),
                    width: contentW,
                    alignSelf: 'center',
                    backgroundColor: '#ffffff',
                    borderRadius: phU(10, sx),
                    borderWidth: 1,
                    borderColor: PH.cardBorder,
                    padding: phU(12, sx),
                  },
                  phCardShadow(),
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <Skeleton width={phU(45, sx)} height={phU(45, sx)} borderRadius={phU(10, sx)} />
                  <View style={{ flex: 1, marginLeft: phU(10, sx) }}>
                    <Skeleton width={100} height={16} borderRadius={4} />
                    <View style={{ flexDirection: 'row', marginTop: 8, gap: 8 }}>
                      <Skeleton width={72} height={12} borderRadius={4} />
                      <Skeleton width={48} height={12} borderRadius={4} />
                    </View>
                  </View>
                  <Skeleton width={phU(35, sx)} height={phU(35, sx)} borderRadius={phU(8, sx)} />
                </View>
              </View>
            ))}
          </View>
        ) : filteredPurchases.length === 0 ? (
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: phU(60, sx), paddingHorizontal: insetX }}>
            <View
              style={{
                width: phU(100, sx),
                height: phU(100, sx),
                borderRadius: phU(50, sx),
                backgroundColor: '#f3f4f6',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: phU(16, sx),
              }}
            >
              <Ionicons name="receipt-outline" size={Math.round(phU(48, sx))} color={PH.muted2} />
            </View>
            <Text style={{ fontFamily: 'Parkinsans_600SemiBold', color: PH.primaryText, fontSize: phU(18, sx) }}>
              No Purchases Found
            </Text>
            <Text
              style={{
                fontFamily: 'Parkinsans_400Regular',
                color: PH.muted,
                fontSize: phU(14, sx),
                textAlign: 'center',
                marginTop: phU(8, sx),
              }}
            >
              Start adding purchases to see them here
            </Text>
          </View>
        ) : (
          filteredPurchases.map((item, index) => {
            const supplierLabel = getPurchaseSupplierLabel(item);
            const itemCount = item.items?.length || 0;
            const lineSum = (item.items || []).reduce((s, it: any) => s + (Number(it.totalPrice) || 0), 0);
            const totalAmount =
              item.totals?.grandTotal ?? item.totals?.subTotal ?? lineSum;

            return (
              <TouchableOpacity
                key={item._id || `purchase-${index}`}
                activeOpacity={0.75}
                onPress={() => handlePurchaseClick(item)}
                style={[
                  {
                    width: contentW,
                    alignSelf: 'center',
                    marginTop: index === 0 ? phU(12, sx) : phU(10, sx),
                    backgroundColor: '#ffffff',
                    borderRadius: phU(10, sx),
                    borderWidth: 1,
                    borderColor: PH.cardBorder,
                    paddingHorizontal: phU(12, sx),
                    paddingTop: phU(12, sx),
                    paddingBottom: phU(10, sx),
                  },
                  phCardShadow(),
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View
                    style={{
                      width: phU(45, sx),
                      height: phU(45, sx),
                      borderRadius: phU(10, sx),
                      borderWidth: 1,
                      borderColor: 'rgba(4,193,41,0.08)',
                      backgroundColor: '#f8f8f8',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="clipboard-outline" size={Math.round(phU(22, sx))} color={PH.inStock} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, marginLeft: phU(10, sx) }}>
                    <Text
                      style={{
                        fontFamily: 'Parkinsans_500Medium',
                        color: PH.primaryText,
                        textTransform: 'capitalize',
                        fontSize: phU(14, sx),
                        lineHeight: phU(18, sx),
                      }}
                      numberOfLines={2}
                    >
                      {supplierLabel}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: phU(6, sx) }}>
                      <Ionicons name="calendar-outline" size={Math.round(phU(12, sx))} color={PH.muted2} />
                      <Text
                        style={{
                          fontFamily: 'Parkinsans_400Regular',
                          color: PH.muted2,
                          textTransform: 'capitalize',
                          fontSize: phU(12, sx),
                          marginLeft: phU(4, sx),
                        }}
                      >
                        {formatPurchaseCardDate(item.createdAt)}
                      </Text>
                      <Image
                        source={PH_ASSETS.dotSep}
                        style={{ width: phU(5, sx), height: phU(5, sx), marginHorizontal: phU(6, sx) }}
                        resizeMode="contain"
                      />
                      <Ionicons name="time-outline" size={Math.round(phU(12, sx))} color={PH.muted2} />
                      <Text
                        style={{
                          fontFamily: 'Parkinsans_400Regular',
                          color: PH.muted2,
                          textTransform: 'capitalize',
                          fontSize: phU(12, sx),
                          marginLeft: phU(4, sx),
                        }}
                      >
                        {formatTime(item.createdAt)}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TouchableOpacity
                      style={{
                        width: phU(35, sx),
                        height: phU(35, sx),
                        borderRadius: phU(8, sx),
                        borderWidth: 1,
                        borderColor: 'rgba(4,193,41,0.08)',
                        backgroundColor: 'rgba(4,193,41,0.06)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        handleDownloadPurchasePdf(item);
                      }}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name="download-outline" size={Math.round(phU(18, sx))} color={PH.inStock} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{
                        width: phU(35, sx),
                        height: phU(35, sx),
                        borderRadius: phU(8, sx),
                        marginLeft: phU(8, sx),
                        borderWidth: 1,
                        borderColor: PH.redWellBorder,
                        backgroundColor: PH.redWell,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onPress={() => handleDeletePurchase(item)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name="trash-outline" size={Math.round(phU(18, sx))} color="#ff6c6c" />
                    </TouchableOpacity>
                  </View>
                </View>
                <View
                  style={{
                    height: StyleSheet.hairlineWidth,
                    backgroundColor: PH.cardBorder,
                    marginTop: phU(10, sx),
                    width: contentW - phU(24, sx),
                    alignSelf: 'center',
                  }}
                />
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    rowGap: 8,
                    columnGap: 8,
                    marginTop: phU(10, sx),
                  }}
                >
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0 }}>
                    <Text style={{ fontFamily: 'Parkinsans_400Regular', color: PH.muted2, fontSize: phU(12, sx), textTransform: 'capitalize' }}>
                      Products:{' '}
                    </Text>
                    <Text style={{ fontFamily: 'Parkinsans_600SemiBold', color: PH.primaryText, fontSize: phU(12, sx), textTransform: 'capitalize' }}>
                      {itemCount} Items
                    </Text>
                    <View style={{ width: 1, height: 28, backgroundColor: PH.cardBorder, marginHorizontal: phU(8, sx) }} />
                    <Text style={{ fontFamily: 'Parkinsans_400Regular', color: PH.muted2, fontSize: phU(12, sx), textTransform: 'capitalize' }}>
                      Total:{' '}
                    </Text>
                    <Text style={{ fontFamily: 'Parkinsans_600SemiBold', color: PH.primaryText, fontSize: phU(12, sx), textTransform: 'capitalize' }}>
                      {formatCurrency(totalAmount)}
                    </Text>
                  </View>
                  <View style={{ width: 1, height: 28, backgroundColor: PH.cardBorder }} />
                  <Text style={{ fontFamily: 'Parkinsans_500Medium', color: PH.inStock, fontSize: phU(12, sx), textTransform: 'capitalize' }}>
                    View Details &gt;&gt;
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      <ReceiptScanModal
        visible={receiptScanVisible}
        storeId={store?._id}
        onClose={() => setReceiptScanVisible(false)}
        onCompleted={() => {
          void fetchPurchases(true);
        }}
      />

      <PurchaseHistoryActivityModal
        visible={graphModalVisible}
        onRequestClose={() => setGraphModalVisible(false)}
        purchases={purchases}
        totalOrders={purchases.length}
        thisMonthSpendLabel={formatCurrency(thisMonthSpend)}
        thisYearSpendLabel={formatCurrency(thisYearSpend)}
      />

      {/* Date Picker — Android shows natively, iOS shows in a modal */}
      {exportDatePickerVisible && Platform.OS === 'android' && (
        <DateTimePicker
          value={exportPickingFor === 'start' ? exportStartDate : exportEndDate}
          mode="date"
          display="default"
          onChange={onDatePickerChange}
        />
      )}
      {exportDatePickerVisible && Platform.OS === 'ios' && (
        <Modal visible transparent animationType="fade">
          <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setExportDatePickerVisible(false)}>
            <TouchableOpacity style={styles.pickerContent} activeOpacity={1} onPress={() => { }}>
              <Text style={styles.pickerTitle}>
                {exportPickingFor === 'start' ? 'Select Start Date' : 'Select End Date'}
              </Text>
              <DateTimePicker
                value={iosPickerTempDate}
                mode="date"
                display="spinner"
                themeVariant="light"
                textColor="#111827"
                onChange={onDatePickerChange}
                style={{ width: '100%', height: 216, backgroundColor: '#FFFFFF' }}
              />
              <TouchableOpacity
                style={{ backgroundColor: PH.headerGreen, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 }}
                onPress={confirmIosPicker}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>Confirm</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      )}

      <PurchaseHistoryDetailModal
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
        purchase={selectedPurchase}
        supplierLabel={selectedPurchase ? getPurchaseSupplierLabel(selectedPurchase) : store?.name || 'Store'}
        onDownloadPdf={handleDownloadPurchasePdf}
      />
    </View>
  );
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;
const isShortScreen = SCREEN_HEIGHT < 700;

// Responsive font scale aligned with Inventory/Dashboard
const f = {
  headerTitle: isSmallScreen ? 22 : 26,
  headerSubtitle: isSmallScreen ? 12 : 13,
  statValue: isSmallScreen ? 20 : 22,
  statLabel: isSmallScreen ? 10 : 11,
  searchInput: isSmallScreen ? 14 : 15,
  listTitle: isSmallScreen ? 16 : 18,
  listCount: isSmallScreen ? 12 : 13,
  emptyTitle: isSmallScreen ? 20 : 22,
  emptySubtitle: isSmallScreen ? 14 : 15,
  emptySubtitleLine: isSmallScreen ? 20 : 22,
  button: isSmallScreen ? 14 : 15,
  cardTitle: isSmallScreen ? 15 : 16,
  secondary: isSmallScreen ? 11 : 12,
  body: isSmallScreen ? 13 : 14,
  caption: isSmallScreen ? 10 : 11,
  modalTitle: isSmallScreen ? 18 : 20,
  modalSubtitle: isSmallScreen ? 12 : 13,
  modalLabel: isSmallScreen ? 10 : 11,
  modalValue: isSmallScreen ? 12 : 13,
  sectionTitle: isSmallScreen ? 15 : 16,
  productName: isSmallScreen ? 13 : 14,
  productMeta: isSmallScreen ? 11 : 12,
  emptyBigTitle: isSmallScreen || isShortScreen ? 24 : 28,
  emptyBigSubtitle: isSmallScreen || isShortScreen ? 14 : 15,
  emptyBigSubtitleLine: isSmallScreen || isShortScreen ? 20 : 22,
} as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingBottom: 80,
  },
  header: {
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: isSmallScreen ? 16 : 20,
    backgroundColor: '#166534',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 10,
    position: 'relative',
    overflow: 'hidden',
    zIndex: 100,
  },
  headerCircle1: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: -80,
    right: -60,
  },
  headerCircle2: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.04)',
    bottom: -30,
    left: 80,
  },
  headerPattern: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
  },
  headerCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    position: 'relative',
    zIndex: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  graphButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  headerBadge: {
    width: 44,
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  headerBadgeText: {
    fontSize: isSmallScreen ? 14 : 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: isSmallScreen ? 22 : 25,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 3,
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: isSmallScreen ? 13 : 14,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  quickActionButton: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  statsWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 18,
    gap: 10,
  },
  statCard: {
    flex: 1,
    padding: isSmallScreen ? 12 : 14,
    borderRadius: 20,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
  },
  statIconWrapper: {
    width: isSmallScreen ? 44 : 48,
    height: isSmallScreen ? 44 : 48,
    borderRadius: isSmallScreen ? 14 : 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: f.statValue,
    fontWeight: '800',
    marginBottom: 3,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: f.statLabel,
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  searchSection: {
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: f.searchInput,
    color: '#1F2937',
    fontWeight: '400',
  },
  downloadSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  downloadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  downloadHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  downloadSectionTitle: {
    fontSize: f.body,
    fontWeight: '700',
    color: '#1F2937',
  },
  downloadSectionSubtitle: {
    fontSize: f.caption,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 1,
  },
  downloadRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  downloadDropdown: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  downloadDropdownContent: {
    flex: 1,
  },
  downloadDropdownLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  downloadDropdownValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  downloadDropdownText: {
    fontSize: f.body,
    fontWeight: '600',
    color: '#1F2937',
  },
  downloadCountBadge: {
    backgroundColor: '#D1FAE5',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  downloadCountBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#166534',
  },
  downloadButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  downloadPeriodButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  downloadPeriodButtonDisabled: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  downloadPeriodButtonTextWrap: {
    alignItems: 'flex-start',
  },
  downloadPeriodButtonText: {
    fontSize: f.body,
    fontWeight: '700',
    color: '#166534',
  },
  downloadPeriodButtonSub: {
    fontSize: f.caption,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 1,
  },
  downloadPeriodButtonTextDisabled: {
    color: '#D1D5DB',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  pickerContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    maxHeight: '70%',
  },
  pickerTitle: {
    fontSize: f.modalTitle,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: f.listTitle,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  listCount: {
    fontSize: f.listCount,
    color: '#166534',
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyIconWrapper: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: f.emptyTitle,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: f.emptySubtitle,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: f.emptySubtitleLine,
    marginBottom: 32,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#166534',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyButtonText: {
    fontSize: f.button,
    fontWeight: '700',
    color: '#fff',
  },
  purchaseCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    borderLeftWidth: 3,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  warehouseIconContainer: {
    marginRight: 10,
  },
  warehouseIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  purchaseInfo: {
    flex: 1,
  },
  warehouseName: {
    fontSize: f.cardTitle,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateTimeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateTimeDivider: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 8,
  },
  dateTimeText: {
    fontSize: f.secondary,
    color: '#6B7280',
    fontWeight: '500',
  },
  statusBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cardHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  downloadButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#dcfce7',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  deleteButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 6,
  },
  statusDotSmall: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: isSmallScreen ? 10 : 11,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  cardBody: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: f.caption,
    color: '#6B7280',
    marginBottom: 5,
    fontWeight: '500',
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  infoValue: {
    fontSize: f.modalValue,
    fontWeight: '700',
    color: '#1F2937',
  },
  infoDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 16,
  },
  amountText: {
    fontSize: f.statValue,
    fontWeight: 'bold',
    color: '#10B981',
    letterSpacing: -0.5,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 4,
  },
  viewDetailsText: {
    fontSize: f.body,
    color: '#166534',
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: f.body,
    color: '#6B7280',
  },
});