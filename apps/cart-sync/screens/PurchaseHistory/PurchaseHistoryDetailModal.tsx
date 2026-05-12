import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IPurchase, PaymentType } from '@adipeli/shared-types/src/purchase';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';

/** Same Figma width token as PurchaseHistoryActivityModal */
const FIGMA_W = 428;

const M = {
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  stats: '#515151',
  body: '#2a2929',
  muted: '#9f9e9e',
  headerGreen: '#083b30',
  cardBorder: '#efefef',
  handle: '#d9d9d9',
  graphWell: 'rgba(4,193,41,0.11)',
};

const ASSETS = {
  headerIcon: require('../../assets/images/quick-add/quick-add-header-icon.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 4,
  };
}

function formatPaymentLabel(payment: string | undefined): string {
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

function formatDate(dateString: Date | undefined) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function formatTime(dateString: Date | undefined) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function formatCurrency(amount: number | undefined) {
  if (amount === undefined || amount === null) return '$0';
  return `$${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getPurchaseTotalAmount(purchase: IPurchase | null | undefined): number {
  if (!purchase) return 0;
  const lineSum = (purchase.items || []).reduce((sum, item: any) => sum + (Number(item?.totalPrice) || 0), 0);
  const raw = purchase.totals?.grandTotal ?? purchase.totals?.subTotal ?? lineSum;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export type PurchaseHistoryDetailModalProps = {
  visible: boolean;
  onRequestClose: () => void;
  purchase: IPurchase | null;
  supplierLabel: string;
  onDownloadPdf: (purchase: IPurchase) => void;
};

export function PurchaseHistoryDetailModal({
  visible,
  onRequestClose,
  purchase,
  supplierLabel,
  onDownloadPdf,
}: PurchaseHistoryDetailModalProps) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;
  const sheetH = Math.min(screenH * 0.92, Math.max(screenH * 0.68, u(680, sx)));

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onRequestClose]);

  if (!purchase) {
    return (
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onRequestClose} statusBarTranslucent>
        <View style={styles.modalRoot}>
          <Pressable style={styles.backdrop} onPress={onRequestClose} accessibilityLabel="Dismiss" />
        </View>
      </Modal>
    );
  }

  const grandTotal = getPurchaseTotalAmount(purchase);
  const statusLabel = purchase.status
    ? purchase.status.charAt(0).toUpperCase() + purchase.status.slice(1)
    : 'N/A';
  const items = purchase.items || [];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onRequestClose} statusBarTranslucent>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onRequestClose} accessibilityLabel="Dismiss" />
        <View style={styles.sheetOuter} pointerEvents="box-none">
          <LinearGradient
            colors={['#ffffff', '#f3fff5']}
            locations={[0, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[
              styles.sheet,
              {
                width: sheetW,
                height: sheetH,
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingBottom: insets.bottom,
                flexDirection: 'column',
              },
            ]}
          >
            <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
              <View style={[styles.handleBar, { width: u(60, sx), height: u(5, sx), borderRadius: 100 }]} />
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={{
                paddingHorizontal: insetX,
                paddingBottom: u(20, sx),
                alignItems: 'stretch',
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={[styles.headerRow, { marginTop: u(12, sx) }]}>
                <View
                  style={[
                    styles.iconBadge,
                    {
                      width: u(55, sx),
                      height: u(55, sx),
                      borderRadius: u(13, sx),
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.headerIcon}
                    style={{ width: u(32, sx), height: u(30, sx) }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </View>
                <View style={{ flex: 1, marginLeft: u(12, sx), minWidth: 0, flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[styles.title, { fontSize: u(18, sx), lineHeight: u(22, sx) }]}
                      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                    >
                      Purchase Details
                    </Text>
                    <Text style={[styles.subtitle, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(2, sx) }]} numberOfLines={2}>
                      {supplierLabel}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Download purchase PDF"
                    onPress={() => onDownloadPdf(purchase)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginLeft: u(8, sx),
                      paddingVertical: u(8, sx),
                      paddingHorizontal: u(10, sx),
                      borderRadius: u(8, sx),
                      borderWidth: 1,
                      borderColor: M.cardBorder,
                      backgroundColor: '#ffffff',
                      opacity: pressed ? 0.88 : 1,
                      ...cardShadow(),
                    })}
                  >
                    <Ionicons name="download-outline" size={Math.round(u(18, sx))} color={M.headerGreen} />
                    <Text
                      style={{
                        marginLeft: u(4, sx),
                        fontFamily: 'Parkinsans_600SemiBold',
                        fontSize: u(12, sx),
                        color: M.headerGreen,
                        textTransform: 'uppercase',
                      }}
                    >
                      PDF
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    hitSlop={10}
                    onPress={onRequestClose}
                    style={{ marginLeft: u(6, sx), padding: u(4, sx) }}
                  >
                    <Ionicons name="close" size={Math.round(u(22, sx))} color={M.muted} />
                  </Pressable>
                </View>
              </View>

              <View
                style={[
                  styles.statsCard,
                  {
                    width: contentW,
                    minHeight: u(81.238, sx),
                    borderRadius: u(10, sx),
                    marginTop: u(18, sx),
                    paddingVertical: u(14, sx),
                    paddingHorizontal: u(4, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View style={styles.statsThreeRow}>
                  <View style={[styles.statCol, { paddingHorizontal: u(4, sx) }]}>
                    <Text style={[styles.statValue, { fontSize: u(16, sx) }]} numberOfLines={2}>
                      {formatDate(purchase.createdAt)}
                    </Text>
                    <Text style={[styles.statLabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]} numberOfLines={2}>
                      Purchase Date
                    </Text>
                  </View>
                  <View style={styles.statRule} />
                  <View style={[styles.statCol, { paddingHorizontal: u(4, sx) }]}>
                    <Text style={[styles.statValue, { fontSize: u(16, sx) }]}>{formatTime(purchase.createdAt)}</Text>
                    <Text style={[styles.statLabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]} numberOfLines={2}>
                      Time
                    </Text>
                  </View>
                  <View style={styles.statRule} />
                  <View style={[styles.statCol, { paddingHorizontal: u(4, sx) }]}>
                    <Text style={[styles.statValue, { fontSize: u(16, sx), color: M.headerGreen }]}>{formatCurrency(grandTotal)}</Text>
                    <Text style={[styles.statLabel, { fontSize: u(12, sx), marginTop: u(6, sx) }]} numberOfLines={2}>
                      Grand Total
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.statsCard,
                  {
                    width: contentW,
                    minHeight: u(72, sx),
                    borderRadius: u(10, sx),
                    marginTop: u(14, sx),
                    paddingVertical: u(14, sx),
                    paddingHorizontal: u(4, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View style={styles.statsTwoRow}>
                  <View style={[styles.statCol, { paddingHorizontal: u(8, sx) }]}>
                    <Text style={[styles.metaLabel, { fontSize: u(11, sx), marginBottom: u(4, sx) }]}>Status</Text>
                    <Text style={[styles.statValue, { fontSize: u(15, sx) }]} numberOfLines={2}>
                      {statusLabel}
                    </Text>
                  </View>
                  <View style={styles.statRule} />
                  <View style={[styles.statCol, { paddingHorizontal: u(8, sx) }]}>
                    <Text style={[styles.metaLabel, { fontSize: u(11, sx), marginBottom: u(4, sx) }]}>Payment</Text>
                    <Text style={[styles.statValue, { fontSize: u(15, sx) }]} numberOfLines={2}>
                      {formatPaymentLabel(purchase.payment)}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={[styles.sectionTitle, { fontSize: u(14, sx), marginTop: u(18, sx), marginBottom: u(10, sx) }]}>
                Products ({items.length})
              </Text>

              <View
                style={[
                  styles.graphWell,
                  {
                    width: contentW,
                    borderRadius: u(10, sx),
                    marginTop: 0,
                    borderColor: M.cardBorder,
                    paddingHorizontal: u(10, sx),
                    paddingTop: u(10, sx),
                    paddingBottom: u(12, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View>
                  {items.map((line: any, index: number) => {
                    const imageUrl =
                      line.snapshot?.images && Array.isArray(line.snapshot.images) && line.snapshot.images.length > 0
                        ? line.snapshot.images[0]
                        : null;
                    const upcValue = line.snapshot?.upc || line.productId?.upc || '';
                    return (
                      <View
                        key={index}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          backgroundColor: '#ffffff',
                          borderRadius: u(10, sx),
                          borderWidth: 1,
                          borderColor: M.cardBorder,
                          padding: u(12, sx),
                          marginBottom: index < items.length - 1 ? u(8, sx) : 0,
                        }}
                      >
                        <View
                          style={{
                            width: u(44, sx),
                            height: u(44, sx),
                            borderRadius: u(10, sx),
                            backgroundColor: '#f8f8f8',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: u(12, sx),
                            overflow: 'hidden',
                            borderWidth: 1,
                            borderColor: 'rgba(4,193,41,0.08)',
                          }}
                        >
                          {imageUrl ? (
                            <Image source={{ uri: imageUrl }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
                          ) : (
                            <Ionicons name="cube-outline" size={Math.round(u(20, sx))} color={M.headerGreen} />
                          )}
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={{ fontFamily: 'Parkinsans_600SemiBold', fontSize: u(14, sx), color: M.title }} numberOfLines={2}>
                            {line.snapshot?.name || 'Product'}
                          </Text>
                          <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(12, sx), color: M.stats, marginTop: u(4, sx) }}>
                            Quantity: {line.qty || 0}
                          </Text>
                          {line.snapshot?.sku ? (
                            <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(11, sx), color: M.muted, marginTop: u(2, sx) }}>
                              SKU: {line.snapshot.sku}
                            </Text>
                          ) : null}
                          {upcValue ? (
                            <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(11, sx), color: M.muted, marginTop: u(2, sx) }}>
                              UPC: {upcValue}
                            </Text>
                          ) : null}
                        </View>
                        <View style={{ alignItems: 'flex-end', marginLeft: u(8, sx) }}>
                          <Text style={{ fontFamily: 'Parkinsans_700Bold', fontSize: u(14, sx), color: M.headerGreen }}>
                            {formatCurrency(line.totalPrice)}
                          </Text>
                          <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(11, sx), color: M.stats, marginTop: u(4, sx) }}>
                            {formatCurrency(line.unitPrice)} each
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>

              {purchase.totals ? (
                <View
                  style={[
                    styles.statsCard,
                    {
                      width: contentW,
                      borderRadius: u(10, sx),
                      marginTop: u(16, sx),
                      paddingVertical: u(14, sx),
                      paddingHorizontal: u(14, sx),
                    },
                    cardShadow(),
                  ]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(10, sx) }}>
                    <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(13, sx), color: M.stats }}>Subtotal</Text>
                    <Text style={{ fontFamily: 'Parkinsans_600SemiBold', fontSize: u(13, sx), color: M.title }}>
                      {formatCurrency(purchase.totals.subTotal)}
                    </Text>
                  </View>
                  {purchase.totals.tax != null && purchase.totals.tax > 0 ? (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(10, sx) }}>
                      <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(13, sx), color: M.stats }}>Tax</Text>
                      <Text style={{ fontFamily: 'Parkinsans_600SemiBold', fontSize: u(13, sx), color: M.title }}>
                        {formatCurrency(purchase.totals.tax)}
                      </Text>
                    </View>
                  ) : null}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      paddingTop: u(12, sx),
                      marginTop: u(4, sx),
                      borderTopWidth: 2,
                      borderTopColor: M.cardBorder,
                    }}
                  >
                    <Text style={{ fontFamily: 'Parkinsans_700Bold', fontSize: u(15, sx), color: M.title }}>Grand total</Text>
                    <Text style={{ fontFamily: 'Parkinsans_700Bold', fontSize: u(15, sx), color: M.headerGreen }}>
                      {formatCurrency(purchase.totals.grandTotal)}
                    </Text>
                  </View>
                </View>
              ) : null}
            </ScrollView>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: M.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
  },
  handleBar: {
    backgroundColor: M.handle,
  },
  scroll: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconBadge: {
    backgroundColor: 'rgba(4,193,41,0.15)',
    borderColor: 'rgba(4,193,41,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: M.title,
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: M.stats,
    textTransform: 'capitalize',
  },
  statsCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: M.cardBorder,
  },
  statsThreeRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  statsTwoRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  metaLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: M.muted,
    textTransform: 'capitalize',
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  statRule: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: M.cardBorder,
    alignSelf: 'stretch',
  },
  statValue: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: M.title,
    textAlign: 'center',
  },
  statLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: M.body,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  graphWell: {
    backgroundColor: M.graphWell,
    borderWidth: 1,
    alignItems: 'stretch',
    justifyContent: 'flex-start',
  },
  sectionTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: M.title,
    textTransform: 'capitalize',
  },
});
