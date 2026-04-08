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
  ActivityIndicator,
  RefreshControl,
  Alert,
  Dimensions,
  Image,
  Platform,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import * as Print from 'expo-print';
import { purchaseService } from '../../services';
import { IPurchase, PurchaseStatus } from '@adipeli/shared-types/src/purchase';
import { useAuth } from '../../hooks/useAuth';
import { Package, AlertCircle, Store, ArrowRight, Info, Clock, BarChart3, FileDown, ScanLine } from 'lucide-react-native';
import { useFeedback } from '../../components/FeedbackSystem';
import { Skeleton, SkeletonCard } from '../../components/SkeletonLoader';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { PurchaseHistoryChart } from './PurchaseHistoryChart';
import { ReceiptScanModal } from './ReceiptScanModal';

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

export default function PurchaseHistory() {
  const navigation = useNavigation();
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

  // Calculate stats from real data
  const stats = [
    {
      label: 'Total Purchases',
      value: purchases.length.toString(),
      icon: 'cart' as keyof typeof Ionicons.glyphMap,
      color: '#166534',
      bgColor: '#dcfce7',
      gradient: ['#f0fdf4', '#dcfce7'] as [string, string],
      shadowColor: '#166534',
    },
    {
      label: 'This Month',
      value: purchases.filter(p => {
        const purchaseDate = new Date(p.createdAt || '');
        const now = new Date();
        return purchaseDate.getMonth() === now.getMonth() && purchaseDate.getFullYear() === now.getFullYear();
      }).length.toString(),
      icon: 'trending-up' as keyof typeof Ionicons.glyphMap,
      color: '#059669',
      bgColor: '#D1FAE5',
      gradient: ['#ecfdf5', '#d1fae5'] as [string, string],
      shadowColor: '#059669',
    },
    {
      label: 'Pending',
      value: purchases.filter(p => p.status === PurchaseStatus.CREATED || p.status === PurchaseStatus.PARTIAL).length.toString(),
      icon: 'time' as keyof typeof Ionicons.glyphMap,
      color: '#D97706',
      bgColor: '#FEF3C7',
      gradient: ['#fffbeb', '#fef3c7'] as [string, string],
      shadowColor: '#D97706',
    },
  ];

  // Helper functions to format purchase data for display
  const formatDate = (dateString: Date | undefined) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { year: 'numeric', month: '2-digit', day: '2-digit' });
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
    const payment = purchase.payment ? String(purchase.payment).toUpperCase() : 'N/A';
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

  const getStatusForDisplay = (status: PurchaseStatus): 'completed' | 'pending' => {
    return status === PurchaseStatus.FULFILLED ? 'completed' : 'pending';
  };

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
          <Text style={[styles.emptyTitle, {
            marginTop: 0,
            fontSize: f.emptyBigTitle,
            fontWeight: '800',
            color: '#1F2937',
            marginBottom: 8,
          }]}>
            Store Not Found
          </Text>

          {/* Subtitle */}
          <Text style={[styles.emptySubtitle, {
            fontSize: f.emptyBigSubtitle,
            color: '#6B7280',
            lineHeight: f.emptyBigSubtitleLine,
            maxWidth: 300,
            marginBottom: isShortScreen ? 20 : 28,
            textAlign: 'center',
          }]}>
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
              <Text style={{
                fontSize: f.cardTitle,
                fontWeight: '700',
                color: '#FFFFFF',
                letterSpacing: 0.3,
              }}>
                Set Up Store
              </Text>
              <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
            </LinearGradient>
          </TouchableOpacity>

          {/* Additional Info Card */}
          <View style={{
            marginTop: isShortScreen ? 16 : 24,
            width: '100%',
            maxWidth: 300,
            backgroundColor: '#FFFFFF',
            borderRadius: 14,
            padding: isShortScreen ? 14 : 16,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.05,
            shadowRadius: 8,
            elevation: 2,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
              <View style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#dcfce7',
                justifyContent: 'center',
                alignItems: 'center',
              }}>
                <Info color="#15803d" size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: f.body,
                  fontWeight: '600',
                  color: '#1F2937',
                  marginBottom: 4,
                }}>
                  Quick Setup
                </Text>
                <Text style={{
                  fontSize: f.modalValue,
                  color: '#6B7280',
                  lineHeight: f.emptySubtitleLine,
                }}>
                  Setting up your store takes just a few minutes. You'll be able to view purchase history and track orders right away.
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Store pending approval
  if (user && store && !store.verified) {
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
              <Text style={styles.headerSubtitle}>Pending approval</Text>
            </View>
          </View>
        </View>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, paddingVertical: isShortScreen ? 16 : 24 }}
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

          <Text style={[styles.emptyTitle, { marginTop: 0, fontSize: f.emptyBigTitle, fontWeight: '800', color: '#1F2937', marginBottom: 8 }]}>
            Pending Approval
          </Text>

          <Text style={[styles.emptySubtitle, { fontSize: f.emptyBigSubtitle, color: '#6B7280', lineHeight: f.emptyBigSubtitleLine, maxWidth: 300, marginBottom: isShortScreen ? 20 : 28, textAlign: 'center' }]}>
            Your store is pending admin approval. Once verified, you'll have full access to purchase history.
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
              <Text style={{ fontSize: f.cardTitle, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.3 }}>
                View Store Status
              </Text>
              <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
            </LinearGradient>
          </TouchableOpacity>

          <View style={{ marginTop: isShortScreen ? 16 : 24, width: '100%', maxWidth: 300, backgroundColor: '#FFFFFF', borderRadius: 14, padding: isShortScreen ? 14 : 16, borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#dcfce7', justifyContent: 'center', alignItems: 'center' }}>
                <Info color="#15803d" size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: f.body, fontWeight: '600', color: '#1F2937', marginBottom: 4 }}>What happens next?</Text>
                <Text style={{ fontSize: f.modalValue, color: '#6B7280', lineHeight: f.emptySubtitleLine }}>
                  Our admin team reviews your store details. You'll be notified once your store is approved and ready to use.
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }


  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      
      {/* Header */}
      <View style={styles.header}>
        {/* Subtle decorative circles */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }} pointerEvents="none">
          <View style={styles.headerCircle1} />
          <View style={styles.headerCircle2} />
        </View>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Purchase History</Text>
            <Text style={styles.headerSubtitle}>Track all your orders</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.graphButton}
              onPress={() => setReceiptScanVisible(true)}
              accessibilityLabel="Scan receipt with OCR"
            >
              <ScanLine color="#FFFFFF" size={22} strokeWidth={2} />
            </TouchableOpacity>
            {purchases.length > 0 && (
              <>
                <TouchableOpacity
                  style={styles.graphButton}
                  onPress={() => setGraphModalVisible(true)}
                  accessibilityLabel="View purchase history graph"
                >
                  <BarChart3 color="#FFFFFF" size={22} strokeWidth={2} />
                </TouchableOpacity>
                <View style={styles.headerBadge}>
                  <Text style={styles.headerBadgeText}>{purchases.length}</Text>
                </View>
              </>
            )}
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl 
            refreshing={isRefreshing} 
            onRefresh={onRefresh} 
            colors={['#166534']}
            tintColor="#166534"
          />
        }
      >
        {/* Stats Section */}
        <View style={styles.statsWrapper}>
          {stats.map((stat, index) => (
            <LinearGradient
              key={index}
              colors={stat.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.statCard, {
                shadowColor: stat.shadowColor,
                borderColor: stat.color + '22',
              }]}
            >
              <View style={[styles.statIconWrapper, { backgroundColor: stat.color + '18' }]}>
                <Ionicons name={stat.icon} size={22} color={stat.color} />
              </View>
              <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: stat.color, opacity: 0.8 }]}>{stat.label}</Text>
            </LinearGradient>
          ))}
        </View>

        {/* Search - commented out for now */}
        {/*
        <View style={styles.searchSection}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color="#9CA3AF" />
            <SearchInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search warehouse..."
            />
          </View>
        </View>
        */}

        {/* Download by period */}
        {purchases.length > 0 && (
          <View style={styles.downloadSection}>
            {/* Header */}
            <View style={styles.downloadHeader}>
              <View style={styles.downloadHeaderIcon}>
                <FileDown size={16} color="#166534" />
              </View>
              <View>
                <Text style={styles.downloadSectionTitle}>Export Reports</Text>
                <Text style={styles.downloadSectionSubtitle}>Download purchases as PDF</Text>
              </View>
            </View>

            {/* Date range selectors */}
            <View style={styles.downloadRow}>
              <TouchableOpacity style={styles.downloadDropdown} onPress={() => openExportDatePicker('start')}>
                <View style={styles.downloadDropdownContent}>
                  <Text style={styles.downloadDropdownLabel}>FROM</Text>
                  <Text style={styles.downloadDropdownText}>{formatPickerDate(exportStartDate)}</Text>
                </View>
                <Ionicons name="calendar-outline" size={15} color="#9CA3AF" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.downloadDropdown} onPress={() => openExportDatePicker('end')}>
                <View style={styles.downloadDropdownContent}>
                  <Text style={styles.downloadDropdownLabel}>TO</Text>
                  <View style={styles.downloadDropdownValueRow}>
                    <Text style={styles.downloadDropdownText}>{formatPickerDate(exportEndDate)}</Text>
                    {purchasesByRange.length > 0 && (
                      <View style={styles.downloadCountBadge}>
                        <Text style={styles.downloadCountBadgeText}>{purchasesByRange.length}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <Ionicons name="calendar-outline" size={15} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* Download button */}
            <TouchableOpacity
              style={[styles.downloadPeriodButton, purchasesByRange.length === 0 && styles.downloadPeriodButtonDisabled]}
              onPress={handleDownloadRangePdf}
              disabled={purchasesByRange.length === 0}
            >
              <Ionicons
                name="download-outline"
                size={17}
                color={purchasesByRange.length === 0 ? '#D1D5DB' : '#166534'}
              />
              <View style={styles.downloadPeriodButtonTextWrap}>
                <Text style={[styles.downloadPeriodButtonText, purchasesByRange.length === 0 && styles.downloadPeriodButtonTextDisabled]}>
                  Export PDF
                </Text>
                <Text style={[styles.downloadPeriodButtonSub, purchasesByRange.length === 0 && styles.downloadPeriodButtonTextDisabled]}>
                  {purchasesByRange.length === 0 ? 'No records in range' : `${purchasesByRange.length} records`}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Purchase List */}
        {filteredPurchases.length > 0 && (
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>Recent Transactions</Text>
            <Text style={styles.listCount}>{filteredPurchases.length} purchases</Text>
          </View>
        )}

        {isLoading && purchases.length === 0 ? (
          <View style={{ paddingHorizontal: 16, paddingBottom: 24 }}>
            {[1, 2, 3, 4].map((i) => (
              <View key={i} style={StyleSheet.flatten([styles.purchaseCard, { marginBottom: 16, borderColor: '#dcfce7' }])}>
                <View style={styles.cardHeader}>
                  <View style={[styles.warehouseIconContainer, { backgroundColor: '#f0fdf4', borderRadius: 12, padding: 2, alignSelf: 'flex-start' }]}>
                    <Skeleton width={40} height={40} borderRadius={12} />
                  </View>
                  <View style={[styles.purchaseInfo, { flex: 1 }]}>
                    <Skeleton width={100} height={16} borderRadius={4} />
                    <View style={styles.dateTimeRow}>
                      <Skeleton width={72} height={12} borderRadius={4} />
                      <Skeleton width={48} height={12} borderRadius={4} style={{ marginLeft: 8 }} />
                    </View>
                  </View>
                  <View style={{ backgroundColor: '#f0fdf4', borderRadius: 8, padding: 2 }}>
                    <Skeleton width={36} height={36} borderRadius={8} />
                  </View>
                </View>
                <View style={[styles.cardBody, { borderColor: '#dcfce7' }]}>
                  <View style={{ borderTopWidth: 1, borderTopColor: '#dcfce7', paddingTop: 12 }}>
                    {[1, 2].map((j) => (
                      <View key={j} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                        <View style={{ backgroundColor: '#f0fdf4', borderRadius: 10, padding: 1 }}>
                          <Skeleton width={44} height={44} borderRadius={10} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Skeleton width="70%" height={14} borderRadius={4} />
                          <Skeleton width="40%" height={10} borderRadius={4} style={{ marginTop: 4 }} />
                        </View>
                        <Skeleton width={50} height={14} borderRadius={4} />
                      </View>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#dcfce7' }}>
                    <Skeleton width={80} height={14} borderRadius={4} />
                    <Skeleton width={100} height={18} borderRadius={4} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : filteredPurchases.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconWrapper}>
              <Ionicons name="receipt-outline" size={80} color="#D1D5DB" />
            </View>
            <Text style={styles.emptyTitle}>No Purchases Found</Text>
            <Text style={styles.emptySubtitle}>
              Start adding purchases to see them here
            </Text>
          </View>
            ) : (
              filteredPurchases.map((item, index) => {
                const displayStatus = getStatusForDisplay(item.status);
                const supplierLabel = getPurchaseSupplierLabel(item);
                const itemCount = item.items?.length || 0;
                const lineSum = (item.items || []).reduce((s, it: any) => s + (Number(it.totalPrice) || 0), 0);
                const totalAmount =
                  item.totals?.grandTotal ?? item.totals?.subTotal ?? lineSum;

                const accentColor = displayStatus === 'completed' ? '#16a34a' : '#F59E0B';
                const iconBg = displayStatus === 'completed' ? ['#f0fdf4', '#dcfce7'] as const : ['#fffbeb', '#fef3c7'] as const;

                return (
                  <TouchableOpacity
                    key={item._id || `purchase-${index}`}
                    style={[styles.purchaseCard, { borderLeftColor: accentColor }]}
                    onPress={() => handlePurchaseClick(item)}
                    activeOpacity={0.75}
                  >
                    {/* Card Header */}
                    <View style={styles.cardHeader}>
                      <View style={styles.warehouseIconContainer}>
                        <LinearGradient
                          colors={iconBg}
                          style={styles.warehouseIcon}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                        >
                          <Ionicons name="business" size={20} color={accentColor} />
                        </LinearGradient>
                      </View>
                      <View style={styles.purchaseInfo}>
                        <Text style={styles.warehouseName}>{supplierLabel}</Text>
                        <View style={styles.dateTimeRow}>
                          <View style={styles.dateTimeItem}>
                            <Ionicons name="calendar-outline" size={11} color="#9CA3AF" />
                            <Text style={styles.dateTimeText}>{formatDate(item.createdAt)}</Text>
                          </View>
                          <View style={styles.dateTimeDivider} />
                          <View style={styles.dateTimeItem}>
                            <Ionicons name="time-outline" size={11} color="#9CA3AF" />
                            <Text style={styles.dateTimeText}>{formatTime(item.createdAt)}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={styles.cardHeaderRight}>
                        <TouchableOpacity
                          style={styles.downloadButton}
                          onPress={(e) => {
                            e?.stopPropagation?.();
                            handleDownloadPurchasePdf(item);
                          }}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons name="download-outline" size={18} color="#166534" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.deleteButton}
                          onPress={() => handleDeletePurchase(item)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons name="trash-outline" size={15} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Card Body */}
                    <View style={styles.cardBody}>
                      <View style={styles.infoRow}>
                        <View style={styles.infoItem}>
                          <Text style={styles.infoLabel}>Products</Text>
                          <View style={styles.infoBadge}>
                            <Ionicons name="cube" size={13} color="#166534" />
                            <Text style={styles.infoValue}>{itemCount} Items</Text>
                          </View>
                        </View>
                        <View style={styles.infoItem}>
                          <Text style={styles.infoLabel}>Total</Text>
                          <View style={styles.infoBadge}>
                            <Ionicons name="cash-outline" size={13} color="#166534" />
                            <Text style={styles.infoValue}>{formatCurrency(totalAmount)}</Text>
                          </View>
                        </View>
                      </View>
                    </View>

                    {/* Card Footer */}
                    <View style={styles.cardFooter}>
                      <Text style={styles.viewDetailsText}>View details</Text>
                      <Ionicons name="chevron-forward" size={14} color="#166534" />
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

      {/* Purchase History Graph Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={graphModalVisible}
        onRequestClose={() => setGraphModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.graphModalContent}>
            {/* Drag handle */}
            <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 2 }}>
              <View style={styles.modalHandle} />
            </View>

            {/* Header */}
            <View style={styles.graphModalHeader}>
              <View style={styles.graphModalHeaderTop}>
                <View style={styles.graphModalHeaderLeft}>
                  <View style={styles.graphModalIconWrap}>
                    <BarChart3 color="#166534" size={20} strokeWidth={2} />
                  </View>
                  <View>
                    <Text style={styles.graphModalTitle}>Purchase History</Text>
                    <Text style={styles.graphModalSubtitle}>Activity over time</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setGraphModalVisible(false)}
                  style={styles.graphModalCloseBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={18} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {/* Stats row */}
              <View style={styles.graphModalStatsRow}>
                <View style={styles.graphModalStatItem}>
                  <Text style={styles.graphModalStatValue}>{purchases.length}</Text>
                  <Text style={styles.graphModalStatLabel}>Total Orders</Text>
                </View>
                <View style={styles.graphModalStatDivider} />
                <View style={styles.graphModalStatItem}>
                  <Text style={[styles.graphModalStatValue, styles.graphModalSpendValue]}>
                    {formatCurrency(thisMonthSpend)}
                  </Text>
                  <Text style={styles.graphModalStatLabel}>This Month Spend</Text>
                </View>
                <View style={styles.graphModalStatDivider} />
                <View style={styles.graphModalStatItem}>
                  <Text style={[styles.graphModalStatValue, styles.graphModalSpendValue]}>
                    {formatCurrency(thisYearSpend)}
                  </Text>
                  <Text style={styles.graphModalStatLabel}>This Year Spend</Text>
                </View>
              </View>
            </View>

            {/* Chart area */}
            <ScrollView
              style={styles.graphModalScroll}
              contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
              showsVerticalScrollIndicator={false}
            >
              <PurchaseHistoryChart purchases={purchases} />
            </ScrollView>
          </View>
        </View>
      </Modal>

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
            <TouchableOpacity style={styles.pickerContent} activeOpacity={1} onPress={() => {}}>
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
                style={{ backgroundColor: '#166534', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 }}
                onPress={confirmIosPicker}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>Confirm</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      )}

      {/* Product Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Drag handle */}
            <View style={styles.modalHandle} />
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Purchase Details</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedPurchase ? getPurchaseSupplierLabel(selectedPurchase) : store?.name || 'Store'}
                </Text>
              </View>
              <View style={styles.modalHeaderActions}>
                {selectedPurchase && (
                  <TouchableOpacity
                    style={styles.modalDownloadButton}
                    onPress={() => handleDownloadPurchasePdf(selectedPurchase)}
                  >
                    <Ionicons name="download-outline" size={20} color="#166534" />
                    <Text style={styles.modalDownloadButtonText}>PDF</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  style={styles.closeButton}
                >
                  <Ionicons name="close-circle" size={28} color="#D1D5DB" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Purchase Info */}
            {selectedPurchase && (
              <>
                <View style={styles.modalInfoSection}>
                  <View style={styles.modalInfoCard}>
                    <Ionicons name="calendar" size={18} color="#166534" />
                    <View>
                      <Text style={styles.modalInfoLabel}>Date</Text>
                      <Text style={styles.modalInfoValue}>{formatDate(selectedPurchase.createdAt)}</Text>
                    </View>
                  </View>
                  <View style={styles.modalInfoCard}>
                    <Ionicons name="time" size={18} color="#166534" />
                    <View>
                      <Text style={styles.modalInfoLabel}>Time</Text>
                      <Text style={styles.modalInfoValue}>{formatTime(selectedPurchase.createdAt)}</Text>
                    </View>
                  </View>
                  <View style={styles.modalInfoCard}>
                    <Ionicons name="cash" size={20} color="#10B981" />
                    <View>
                      <Text style={styles.modalInfoLabel}>Grand total</Text>
                      <Text style={[styles.modalInfoValue, { color: '#10B981', fontWeight: 'bold' }]}>
                        {formatCurrency(getPurchaseTotalAmount(selectedPurchase))}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Status and Payment Info */}
                <View style={styles.modalInfoSection}>
                  <View style={styles.modalInfoCard}>
                    <Ionicons name="information-circle" size={18} color="#166534" />
                    <View>
                      <Text style={styles.modalInfoLabel}>Status</Text>
                      <Text style={styles.modalInfoValue}>
                        {selectedPurchase.status 
                          ? selectedPurchase.status.charAt(0).toUpperCase() + selectedPurchase.status.slice(1)
                          : 'N/A'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.modalInfoCard}>
                    <Ionicons name="card" size={18} color="#10B981" />
                    <View>
                      <Text style={styles.modalInfoLabel}>Payment</Text>
                      <Text style={styles.modalInfoValue}>
                        {selectedPurchase.payment 
                          ? selectedPurchase.payment.toUpperCase() 
                          : 'N/A'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Notes if available */}
                {/* {selectedPurchase.notes && (
                  <View style={styles.notesSection}>
                    <Text style={styles.notesLabel}>Notes:</Text>
                    <Text style={styles.notesText}>{selectedPurchase.notes}</Text>
                  </View>
                )} */}

                {/* Products List */}
                <Text style={styles.productsHeader}>
                  Products ({selectedPurchase.items?.length || 0})
                </Text>
                <ScrollView style={styles.productsList} showsVerticalScrollIndicator={false}>
                  {selectedPurchase.items?.map((item: any, index: number) => {
                    const imageUrl = item.snapshot?.images && Array.isArray(item.snapshot.images) && item.snapshot.images.length > 0 ? item.snapshot.images[0] : null;
                    const upcValue = item.snapshot?.upc || item.productId?.upc || '';
                    return (
                    <View key={index} style={styles.productItem}>
                      <View style={styles.productIconContainer}>
                        {imageUrl ? (
                          <Image
                            source={{ uri: imageUrl }}
                            style={styles.productImage}
                            resizeMode="contain"
                          />
                        ) : (
                          <Ionicons name="cube-outline" size={20} color="#166534" />
                        )}
                      </View>
                      <View style={styles.productDetails}>
                        <Text style={styles.productName}>
                          {item.snapshot?.name || 'Product'}
                        </Text>
                        <Text style={styles.productQty}>Quantity: {item.qty || 0}</Text>
                        {item.snapshot?.sku && (
                          <Text style={styles.productSku}>SKU: {item.snapshot.sku}</Text>
                        )}
                      {upcValue && (
                        <Text style={styles.productSku}>UPC: {upcValue}</Text>
                      )}
                      </View>
                      <View style={styles.productPriceContainer}>
                        <Text style={styles.productPrice}>{formatCurrency(item.totalPrice)}</Text>
                        <Text style={styles.productUnitPrice}>
                          {formatCurrency(item.unitPrice)} each
                        </Text>
                      </View>
                    </View>
                  );})}
                </ScrollView>

                {/* Totals Summary */}
                {selectedPurchase.totals && (
                  <View style={styles.totalsSection}>
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>Subtotal</Text>
                      <Text style={styles.totalValue}>
                        {formatCurrency(selectedPurchase.totals.subTotal)}
                      </Text>
                    </View>
                    {selectedPurchase.totals.tax != null && selectedPurchase.totals.tax > 0 && (
                      <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Tax</Text>
                        <Text style={styles.totalValue}>
                          {formatCurrency(selectedPurchase.totals.tax)}
                        </Text>
                      </View>
                    )}
                    <View style={[styles.totalRow, styles.grandTotalRow]}>
                      <Text style={styles.grandTotalLabel}>Grand total</Text>
                      <Text style={styles.grandTotalValue}>
                        {formatCurrency(selectedPurchase.totals.grandTotal)}
                      </Text>
                    </View>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    maxHeight: '85%',
  },
  graphModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 0,
    paddingHorizontal: 0,
    paddingBottom: 0,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  graphModalScroll: {
    flexGrow: 0,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    alignSelf: 'center',
    marginBottom: 6,
  },
  graphModalHeader: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  graphModalHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  graphModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  graphModalIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  graphModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
  },
  graphModalSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
    fontWeight: '500',
  },
  graphModalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  graphModalStatsRow: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 12,
  },
  graphModalStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  graphModalStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.5,
  },
  graphModalSpendValue: {
    fontSize: 14,
    letterSpacing: -0.2,
  },
  graphModalStatLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.2,
  },
  graphModalStatDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E5E7EB',
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalDownloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#dcfce7',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  modalDownloadButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#166534',
  },
  modalTitle: {
    fontSize: f.modalTitle,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalSubtitle: {
    fontSize: f.modalSubtitle,
    color: '#6B7280',
    marginTop: 3,
  },
  closeButton: {
    padding: 4,
  },
  modalInfoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 8,
  },
  modalInfoCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalInfoLabel: {
    fontSize: f.modalLabel,
    color: '#6B7280',
    marginBottom: 2,
  },
  modalInfoValue: {
    fontSize: f.modalValue,
    fontWeight: '600',
    color: '#1F2937',
  },
  productsHeader: {
    fontSize: f.sectionTitle,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  productsList: {
    maxHeight: 400,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  productIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: f.productName,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
    letterSpacing: 0.1,
  },
  productQty: {
    fontSize: f.productMeta,
    color: '#6B7280',
    fontWeight: '500',
  },
  productSku: {
    fontSize: f.caption,
    color: '#9CA3AF',
    marginTop: 2,
  },
  productPriceContainer: {
    alignItems: 'flex-end',
  },
  productPrice: {
    fontSize: f.listTitle,
    fontWeight: 'bold',
    color: '#166534',
    letterSpacing: -0.3,
  },
  productUnitPrice: {
    fontSize: f.secondary,
    color: '#6B7280',
    marginTop: 2,
  },
  notesSection: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  notesLabel: {
    fontSize: f.body,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 6,
  },
  notesText: {
    fontSize: f.body,
    color: '#374151',
    lineHeight: f.emptySubtitleLine,
  },
  totalsSection: {
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 20,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: {
    fontSize: f.body,
    color: '#6B7280',
    fontWeight: '500',
  },
  totalValue: {
    fontSize: f.body,
    color: '#374151',
    fontWeight: '600',
  },
  grandTotalRow: {
    borderTopWidth: 2,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    marginTop: 4,
    marginBottom: 0,
  },
  grandTotalLabel: {
    fontSize: f.sectionTitle,
    color: '#1F2937',
    fontWeight: '700',
  },
  grandTotalValue: {
    fontSize: f.listTitle,
    color: '#10B981',
    fontWeight: 'bold',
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