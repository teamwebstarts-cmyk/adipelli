import React from 'react';
import {
  ActivityIndicator,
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

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';

/** Figma: Inventory "Pending Review" sheet — frame 101:7509 (node 101-7509). */

const FIGMA_W = 428;

const P = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  subtitle: '#515151',
  body: '#2a2929',
  pendingText: '#f2bc0c',
  infoBorder: 'rgba(255,197,8,0.48)',
  infoBg: 'rgba(255,197,8,0.04)',
  badgeFill: 'rgba(255,197,8,0.13)',
  badgeBorder: '#ffc508',
  handle: '#d9d9d9',
  cardBorder: '#f3f3f3',
  thumbBorder: '#f8f8f8',
};

const ASSETS = {
  ctaBg: require('../../assets/images/cta-bg.png'),
  productThumb: require('../../assets/images/inventory/product-thumb.png'),
  /** Same clock/history affordance as Inventory toolbar. */
  iconHistory: require('../../assets/images/inventory/icon-history.png'),
};

const INFO_COPY =
  'Once approved, these products appear in your catalog with the stock you entered.';

export type PendingReviewRow = {
  id: string;
  title: string;
  category?: string;
  sku?: string;
  imageUri?: string | null;
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function rowShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  items: PendingReviewRow[];
  loading?: boolean;
};

export default function PendingReviewModal({
  visible,
  onRequestClose,
  items,
  loading = false,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const sheetH = Math.min(screenH * 0.78, Math.max(u(520, sx), screenH * 0.55));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onRequestClose}
          accessibilityLabel="Dismiss pending review"
        />
        <View style={styles.sheetOuter}>
          <LinearGradient
            colors={[P.sheetBgBottom, P.sheetBgTop]}
            locations={[0, 0.87]}
            style={[
              styles.sheet,
              {
                width: sheetW,
                height: sheetH,
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingBottom: insets.bottom,
              },
            ]}
          >
            <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
              <View
                style={[
                  styles.handleBar,
                  {
                    width: u(60, sx),
                    height: u(5, sx),
                    borderRadius: u(100, sx),
                  },
                ]}
              />
            </View>

            <View
              style={[
                styles.headerIconBadge,
                {
                  marginTop: u(14, sx),
                  width: u(55, sx),
                  height: u(55, sx),
                  borderRadius: u(13, sx),
                  borderWidth: 1,
                },
              ]}
            >
              <Image
                source={ASSETS.iconHistory}
                style={{ width: u(28, sx), height: u(28, sx) }}
                resizeMode="contain"
              />
            </View>

            <Text
              style={[
                styles.title,
                {
                  marginTop: u(12, sx),
                  fontSize: u(18, sx),
                  lineHeight: u(33, sx),
                  paddingHorizontal: insetX,
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              Pending Review
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  marginTop: u(4, sx),
                  fontSize: u(14, sx),
                  lineHeight: u(22, sx),
                  paddingHorizontal: insetX,
                },
              ]}
            >
              Waiting for admin approval
            </Text>

            <View style={{ paddingHorizontal: insetX, marginTop: u(16, sx), width: '100%' }}>
              <View
                style={[
                  styles.infoBanner,
                  {
                    borderRadius: u(13, sx),
                    paddingVertical: u(12, sx),
                    paddingLeft: u(12, sx),
                    paddingRight: u(14, sx),
                  },
                ]}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={Math.round(u(22, sx))}
                  color="#ffc508"
                  style={{ marginRight: u(10, sx), marginTop: u(2, sx) }}
                />
              <Text style={[styles.infoText, { fontSize: u(12, sx), lineHeight: u(18, sx), flex: 1 }]}>
                {INFO_COPY}
              </Text>
              </View>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{
                paddingHorizontal: insetX,
                paddingTop: u(14, sx),
                paddingBottom: u(14, sx),
                flexGrow: 1,
              }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {loading ? (
                <View style={{ paddingVertical: u(40, sx), alignItems: 'center' }}>
                  <ActivityIndicator size="large" color="#ffc508" />
                  <Text style={{ marginTop: u(12, sx), fontFamily: 'Parkinsans_400Regular', fontSize: u(14, sx), color: P.subtitle }}>
                    Loading pending items…
                  </Text>
                </View>
              ) : items.length === 0 ? (
                <View style={{ paddingVertical: u(32, sx), alignItems: 'center', paddingHorizontal: u(12, sx) }}>
                  <Text style={{ fontFamily: 'Parkinsans_600SemiBold', fontSize: u(16, sx), color: P.title, textAlign: 'center' }}>
                    All clear
                  </Text>
                  <Text style={{ marginTop: u(8, sx), fontFamily: 'Parkinsans_400Regular', fontSize: u(13, sx), color: P.subtitle, textAlign: 'center' }}>
                    No products are pending approval right now.
                  </Text>
                </View>
              ) : (
                items.map((row, idx) => (
                  <View
                    key={row.id}
                    style={[
                      styles.productCard,
                      {
                        width: contentW,
                        minHeight: u(81, sx),
                        borderRadius: u(10, sx),
                        paddingVertical: u(10, sx),
                        paddingHorizontal: u(12, sx),
                        marginBottom: idx < items.length - 1 ? u(10, sx) : 0,
                      },
                      rowShadow(),
                    ]}
                  >
                    <View
                      style={[
                        styles.thumbWrap,
                        {
                          width: u(60, sx),
                          height: u(60, sx),
                          borderRadius: u(10, sx),
                        },
                      ]}
                    >
                      {row.imageUri ? (
                        <Image
                          source={{ uri: row.imageUri }}
                          style={{
                            width: u(46.685, sx),
                            height: u(46.685, sx),
                            borderRadius: u(6, sx),
                          }}
                          resizeMode="cover"
                        />
                      ) : (
                        <Image
                          source={ASSETS.productThumb}
                          style={{
                            width: u(46.685, sx),
                            height: u(46.685, sx),
                            borderRadius: u(6, sx),
                          }}
                          resizeMode="cover"
                        />
                      )}
                    </View>
                    <View style={{ flex: 1, marginLeft: u(10, sx), justifyContent: 'center', minWidth: 0 }}>
                      <Text
                        style={[styles.productTitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}
                        numberOfLines={2}
                      >
                        {row.title}
                      </Text>
                      {(row.category || row.sku) ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: u(4, sx) }}>
                          {row.category ? (
                            <Text style={[styles.meta, { fontSize: u(12, sx), lineHeight: u(20, sx) }]}>
                              {row.category}
                            </Text>
                          ) : null}
                          {row.sku ? (
                            <Text
                              style={[
                                styles.meta,
                                {
                                  fontSize: u(12, sx),
                                  lineHeight: u(20, sx),
                                  marginLeft: row.category ? u(8, sx) : 0,
                                },
                              ]}
                            >
                              {row.sku}
                            </Text>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                    <View
                      style={{
                        justifyContent: 'center',
                        alignItems: 'flex-end',
                        marginLeft: u(8, sx),
                        flexShrink: 0,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View
                          style={{
                            width: u(7, sx),
                            height: u(7, sx),
                            borderRadius: u(4, sx),
                            backgroundColor: P.pendingText,
                            marginRight: u(6, sx),
                          }}
                        />
                        <Text style={[styles.pendingLabel, { fontSize: u(12, sx), lineHeight: u(20, sx) }]}>
                          Pending Approval
                        </Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Done"
              onPress={onRequestClose}
              style={[
                styles.doneBtn,
                {
                  width: contentW,
                  height: u(55, sx),
                  borderRadius: u(10, sx),
                  marginTop: u(8, sx),
                  alignSelf: 'center',
                  overflow: 'hidden',
                },
              ]}
            >
              <Image
                source={ASSETS.ctaBg}
                style={StyleSheet.absoluteFillObject}
                resizeMode="stretch"
                accessibilityIgnoresInvertColors
              />
              <Text
                style={[
                  styles.doneLabel,
                  { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) },
                ]}
              >
                DONE
              </Text>
            </Pressable>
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
    backgroundColor: P.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
    alignItems: 'center',
  },
  handleWrap: {
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  handleBar: {
    backgroundColor: P.handle,
    alignSelf: 'center',
  },
  headerIconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    backgroundColor: P.badgeFill,
    borderColor: P.badgeBorder,
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
    textAlign: 'center',
    textTransform: 'capitalize',
    alignSelf: 'stretch',
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
    textAlign: 'center',
    textTransform: 'capitalize',
    alignSelf: 'stretch',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: P.infoBg,
    borderWidth: 1,
    borderColor: P.infoBorder,
  },
  infoText: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#000000',
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
  },
  thumbWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: P.thumbBorder,
    backgroundColor: '#ffffff',
  },
  productTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.title,
    textTransform: 'capitalize',
  },
  meta: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.body,
    textTransform: 'capitalize',
  },
  pendingLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.pendingText,
    textTransform: 'capitalize',
  },
  doneBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
});

