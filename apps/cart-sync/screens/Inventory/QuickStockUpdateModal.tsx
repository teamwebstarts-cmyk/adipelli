import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';
import ProductFallbackIcon from '../../assets/images/inventory/product-fallback.svg';

/** Figma: Quick Stock Update sheet — frame 101:8528 (node 101-8528). */

const FIGMA_W = 428;

const Q = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  body: '#2a2929',
  currentHighlight: '#083b30',
  newStockGreen: '#017d19',
  handle: '#d9d9d9',
  redBorder: 'rgba(245,20,20,0.35)',
  greenBorder: 'rgba(4,193,41,0.35)',
  inputBorder: 'rgba(8,59,48,0.42)',
  cancelBorder: 'rgba(8,59,48,0.17)',
  cancelLabel: '#083b30',
  cardBorder: '#efefef',
  thumbBorder: '#f8f8f8',
};

const ASSETS = {
  productThumb: require('../../assets/images/inventory/product-thumb.png'),
  iconMinus: require('../../assets/images/inventory/icon-minus-red.png'),
  iconPlus: require('../../assets/images/inventory/icon-plus-green.png'),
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
    elevation: 5,
  };
}

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  productTitle: string;
  /** Shown as "Current: N units" */
  currentStock: number;
  /** Optional product image (inventory list / detail). */
  productImageUri?: string | null;
  /** Called when user confirms; parent runs API and closes modal on success. */
  onConfirm: (adjustment: number) => void | Promise<void>;
  isSubmitting?: boolean;
};

export default function QuickStockUpdateModal({
  visible,
  onRequestClose,
  productTitle,
  currentStock,
  productImageUri,
  onConfirm,
  isSubmitting = false,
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

  const [adjustment, setAdjustment] = useState(0);

  useEffect(() => {
    if (visible) setAdjustment(0);
  }, [visible]);

  const presetBtnW = (contentW - u(36, sx)) / 4;
  const presetRowH = u(50, sx);

  const newStock = useMemo(
    () => Math.max(0, currentStock + adjustment),
    [currentStock, adjustment],
  );

  const formatAdjInput = () => String(adjustment);

  const onAdjText = (text: string) => {
    if (text === '' || text === '-') {
      setAdjustment(0);
      return;
    }
    const clean = text.replace(/[^\d-]/g, '');
    const n = Number.parseInt(clean, 10);
    if (!Number.isNaN(n)) {
      const targetStock = currentStock + n;
      if (targetStock > 999999) {
        setAdjustment(999999 - currentStock);
      } else if (targetStock < 0) {
        setAdjustment(-currentStock);
      } else {
        setAdjustment(n);
      }
    }
  };

  const sheetH = Math.min(screenH * 0.75, Math.max(u(540, sx), screenH * 0.52));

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
          accessibilityLabel="Dismiss quick stock update"
        />
        <View style={styles.sheetOuter}>
          <LinearGradient
            colors={[Q.sheetBgBottom, Q.sheetBgTop]}
            locations={[0, 0.87]}
            style={[
              styles.sheet,
              {
                width: sheetW,
                height: sheetH,
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingBottom: insets.bottom + u(14, sx),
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

            <Text
              style={[
                styles.heroTitle,
                {
                  marginTop: u(16, sx),
                  fontSize: u(22, sx),
                  lineHeight: u(33, sx),
                  paddingHorizontal: insetX,
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              Quick Stock Update
            </Text>

            <ScrollView
              style={{ alignSelf: 'stretch', flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{
                paddingHorizontal: insetX,
                paddingTop: u(14, sx),
                paddingBottom: 0,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View
                style={[
                  styles.productStrip,
                  {
                    width: contentW,
                    minHeight: u(81, sx),
                    borderRadius: u(10, sx),
                    paddingVertical: u(10, sx),
                    paddingHorizontal: u(12, sx),
                  },
                  cardShadow(),
                ]}
              >
                <View
                  style={[
                    styles.thumbWrap,
                    {
                      width: u(60, sx),
                      height: u(61, sx),
                      borderRadius: u(10, sx),
                    },
                  ]}
                >
                  {productImageUri ? (
                    <Image
                      source={{ uri: productImageUri }}
                      style={{
                        width: u(47, sx),
                        height: u(47, sx),
                        borderRadius: u(7, sx),
                      }}
                      resizeMode="cover"
                    />
                  ) : (
                    <ProductFallbackIcon width={u(47, sx)} height={u(47, sx)} />
                  )}
                </View>
                <View
                  style={{
                    flex: 1,
                    marginLeft: u(10, sx),
                    justifyContent: 'center',
                    minWidth: 0,
                  }}
                >
                  <Text
                    style={[styles.productTitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}
                    numberOfLines={2}
                  >
                    {productTitle}
                  </Text>
                  <Text
                    style={{
                      marginTop: u(6, sx),
                      fontSize: u(12, sx),
                      lineHeight: u(20, sx),
                      color: Q.body,
                    }}
                  >
                    <Text style={styles.capRegular}>Current: </Text>
                    <Text style={[styles.currentBold, { color: Q.currentHighlight }]}>
                      {currentStock} units
                    </Text>
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.sectionLabel,
                  { fontSize: u(18, sx), marginTop: u(20, sx), lineHeight: u(33, sx) },
                ]}
              >
                Adjust Stock Quantity
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  width: contentW,
                  justifyContent: 'space-between',
                  marginTop: u(12, sx),
                }}
              >
                <PresetBtn
                  label="-10"
                  variant="minus"
                  width={presetBtnW}
                  height={presetRowH}
                  sx={sx}
                  onPress={() => setAdjustment((a) => a - 10)}
                />
                <PresetBtn
                  label="-5"
                  variant="minus"
                  width={presetBtnW}
                  height={presetRowH}
                  sx={sx}
                  onPress={() => setAdjustment((a) => a - 5)}
                />
                <PresetBtn
                  label="+10"
                  variant="plus"
                  width={presetBtnW}
                  height={presetRowH}
                  sx={sx}
                  onPress={() => setAdjustment((a) => a + 10)}
                />
                <PresetBtn
                  label="+5"
                  variant="plus"
                  width={presetBtnW}
                  height={presetRowH}
                  sx={sx}
                  onPress={() => setAdjustment((a) => a + 5)}
                />
              </View>

              <TextInput
                value={formatAdjInput()}
                onChangeText={onAdjText}
                maxLength={7}
                keyboardType="numbers-and-punctuation"
                placeholder="0"
                placeholderTextColor={Q.body}
                style={[
                  styles.inputShell,
                  {
                    width: contentW,
                    height: presetRowH,
                    marginTop: u(14, sx),
                    borderRadius: u(9, sx),
                    borderColor: Q.inputBorder,
                    fontSize: u(18, sx),
                    color: Q.title,
                  },
                ]}
              />

              <Text
                style={[
                  styles.newStockLine,
                  {
                    marginTop: u(18, sx),
                    fontSize: u(15, sx),
                    lineHeight: u(22, sx),
                    color: Q.newStockGreen,
                  },
                ]}
              >
                <Text style={styles.newStockRegular}>New Stock: </Text>
                <Text style={styles.newStockBold}>{newStock} units</Text>
              </Text>
            </ScrollView>

            <View
              style={{
                flexDirection: 'row',
                width: contentW,
                alignSelf: 'center',
                justifyContent: 'space-between',
                marginTop: u(12, sx),
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                onPress={onRequestClose}
                style={[
                  styles.cancelBtn,
                  {
                    width: u(180, sx),
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    borderColor: Q.cancelBorder,
                  },
                ]}
              >
                <Text
                  style={[styles.cancelLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}
                >
                  CANCEL
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Update stock"
                disabled={isSubmitting || adjustment === 0 || Number.isNaN(adjustment)}
                onPress={async () => {
                  if (adjustment === 0 || Number.isNaN(adjustment)) return;
                  await onConfirm(adjustment);
                }}
                style={[
                  styles.updateShell,
                  {
                    width: u(180, sx),
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    overflow: 'hidden',
                    opacity: isSubmitting || adjustment === 0 || Number.isNaN(adjustment) ? 0.55 : 1,
                  },
                ]}
              >
                <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                {isSubmitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text
                    style={[
                      styles.updateLabel,
                      { fontSize: u(13, sx), letterSpacing: u(0.6, sx) },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    UPDATE STOCK
                  </Text>
                )}
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

function PresetBtn({
  label,
  variant,
  width,
  height,
  sx,
  onPress,
}: {
  label: string;
  variant: 'minus' | 'plus';
  width: number;
  height: number;
  sx: number;
  onPress: () => void;
}) {
  const borderColor = variant === 'minus' ? Q.redBorder : Q.greenBorder;
  const Icon = variant === 'minus' ? ASSETS.iconMinus : ASSETS.iconPlus;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Adjust stock by ${label}`}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width,
          height,
          borderRadius: u(10, sx),
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          opacity: pressed ? 0.9 : 1,
        },
        cardShadow(),
      ]}
    >
      <Image
        source={Icon}
        style={{ width: u(14, sx), height: u(14, sx), marginRight: u(4, sx) }}
      />
      <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: u(14, sx), color: Q.body }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Q.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
    alignItems: 'center',
    flexDirection: 'column',
    justifyContent: 'flex-start',
  },
  handleWrap: {
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  handleBar: {
    backgroundColor: Q.handle,
    alignSelf: 'center',
  },
  heroTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: Q.title,
    textAlign: 'center',
    alignSelf: 'stretch',
    textTransform: 'capitalize',
  },
  productStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: Q.cardBorder,
  },
  thumbWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Q.thumbBorder,
    backgroundColor: '#ffffff',
  },
  productTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: Q.title,
    textTransform: 'capitalize',
  },
  capRegular: {
    fontFamily: 'Parkinsans_400Regular',
    textTransform: 'capitalize',
  },
  currentBold: {
    fontFamily: 'Parkinsans_600SemiBold',
    textTransform: 'lowercase',
  },
  sectionLabel: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: Q.title,
    textTransform: 'capitalize',
  },
  inputShell: {
    fontFamily: 'Parkinsans_500Medium',
    textAlign: 'center',
    borderWidth: 1,
    backgroundColor: '#ffffff',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  newStockLine: {
    textAlign: 'center',
    alignSelf: 'center',
    textTransform: 'capitalize',
  },
  newStockRegular: {
    fontFamily: 'Parkinsans_400Regular',
  },
  newStockBold: {
    fontFamily: 'Parkinsans_700Bold',
  },
  cancelBtn: {
    borderWidth: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: Q.cancelLabel,
    lineHeight: 23,
    textTransform: 'uppercase',
  },
  updateShell: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  updateLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    lineHeight: 23,
    textTransform: 'uppercase',
  },
});

