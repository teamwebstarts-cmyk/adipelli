import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ScanBarcode } from 'lucide-react-native';

import HeaderBottomAccentStrip from '../../screens/Inventory/HeaderBottomAccentStrip';
import {
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
} from '../../screens/constants/screenHeader';

/** Figma 101:12716 — live barcode scanner */
const FIGMA_W = 428;
const SCANNER_SHUTTER_OUTER_PT = 95;
const SCANNER_SHUTTER_INNER_PT = 80.43896484375;
const SCANNER_CANCEL_LEFT_PT = 28.89453125;

const C = {
  headerGreen: '#083b30',
  accentYellow: '#ffc508',
  primaryText: '#070606',
  muted: '#515151',
  border: '#f4f4f4',
  iconWellBg: 'rgba(4, 193, 41, 0.15)',
  iconWellBorder: 'rgba(4, 193, 41, 0.15)',
};

const ASSETS = {
  bodyGradientBg: require('../../assets/images/dashboard/body-gradient-bg.png'),
  headerBgShared: require('../../assets/images/dashboard/header-bg.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 6,
  };
}

type Props = {
  visible: boolean;
  onClose: () => void;
  onScanned: (upc: string) => void;
  /** Parent-driven processing (e.g. async catalog lookup) */
  processing?: boolean;
  title?: string;
  subtitle?: string;
  processingTitle?: string;
  processingHint?: string;
  /** Keep processing visible at least this long before auto-close (default 600ms) */
  processingDisplayMs?: number;
  /** When true, calls onClose after processing display (default true) */
  autoCloseAfterScan?: boolean;
};

function ScannerShutterButton({ sx, onPress }: { sx: number; onPress?: () => void }) {
  const outer = u(SCANNER_SHUTTER_OUTER_PT, sx);
  const inner = u(SCANNER_SHUTTER_INNER_PT, sx);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Scan barcode"
      style={({ pressed }) => [
        {
          width: outer,
          height: outer,
          borderRadius: outer / 2,
          borderWidth: u(4, sx),
          borderColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          borderWidth: u(3, sx),
          borderColor: C.accentYellow,
          backgroundColor: 'transparent',
        }}
      />
    </Pressable>
  );
}

function HomeIndicator({ sx }: { sx: number }) {
  return (
    <View style={styles.homeIndicatorWrap}>
      <View
        style={{
          width: u(148.373, sx),
          height: u(5.707, sx),
          borderRadius: u(100, sx),
          backgroundColor: 'rgba(143, 143, 143, 0.15)',
        }}
      />
    </View>
  );
}

export function UPCScannerModal({
  visible,
  onClose,
  onScanned,
  processing = false,
  title = 'Scan Barcode',
  subtitle = 'Scan UPC to search inventory',
  processingTitle = 'Processing scan',
  processingHint = 'Looking up product in your inventory…',
  processingDisplayMs = 600,
  autoCloseAfterScan = true,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;

  const [permission, requestPermission] = useCameraPermissions();
  const [showManual, setShowManual] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [internalProcessing, setInternalProcessing] = useState(false);
  const scanLockRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isProcessing = processing || internalProcessing;

  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const insetX = u(22.03, sx);
  const contentW = u(385, sx);
  const bodyGradH = screenW * (960 / 428);
  const backIconH = u(15, sx);

  const resetSession = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    scanLockRef.current = false;
    setInternalProcessing(false);
    setShowManual(false);
    setManualCode('');
  }, []);

  useEffect(() => {
    if (!visible) {
      resetSession();
    }
  }, [visible, resetSession]);

  useEffect(() => {
    if (!visible || !autoCloseAfterScan || processing || !internalProcessing) return;
    if (closeTimerRef.current) return;
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, processingDisplayMs);
  }, [visible, autoCloseAfterScan, processing, internalProcessing, processingDisplayMs, onClose]);

  const finishWithCode = useCallback(
    (code: string) => {
      const trimmed = code.trim();
      if (!trimmed || scanLockRef.current) return;
      scanLockRef.current = true;
      setInternalProcessing(true);
      onScanned(trimmed);
      if (autoCloseAfterScan && !processing) {
        closeTimerRef.current = setTimeout(() => {
          closeTimerRef.current = null;
          onClose();
        }, processingDisplayMs);
      }
    },
    [onScanned, onClose, autoCloseAfterScan, processing, processingDisplayMs],
  );

  const handleBarcodeScanned = useCallback(
    ({ data }: { type: string; data: string }) => {
      if (!visible || isProcessing) return;
      finishWithCode(data || '');
    },
    [visible, isProcessing, finishWithCode],
  );

  const handleManualSubmit = () => {
    const code = manualCode.trim();
    if (!code) return;
    setShowManual(false);
    setManualCode('');
    finishWithCode(code);
  };

  const renderScanner = () => (
    <View style={styles.scannerRoot}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <CameraView
        style={StyleSheet.absoluteFill}
        onBarcodeScanned={isProcessing ? undefined : handleBarcodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['upc_a', 'upc_e', 'ean13', 'ean8', 'codabar', 'code128', 'code39', 'code93', 'itf14'],
        }}
      />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.55)']}
        locations={[0, 0.55, 1]}
        style={styles.scannerBottomGradient}
        pointerEvents="box-none"
      >
        <View
          style={[
            styles.scannerControls,
            {
              paddingBottom: Math.max(insets.bottom, u(20, sx)),
              paddingHorizontal: u(SCANNER_CANCEL_LEFT_PT, sx),
            },
          ]}
        >
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={styles.cancelHit}
          >
            <Text style={[styles.cancelLabel, { fontSize: u(16, sx), lineHeight: u(16, sx) }]}>Cancel</Text>
          </Pressable>

          <View style={styles.shutterCenter}>
            <ScannerShutterButton sx={sx} onPress={() => setShowManual(true)} />
          </View>

          <View style={styles.cancelSpacer} />
        </View>
        <HomeIndicator sx={sx} />
      </LinearGradient>
    </View>
  );

  const renderPermission = () => (
    <View style={[styles.permissionRoot, { paddingTop: insets.top + u(24, sx) }]}>
      <StatusBar barStyle="light-content" />
      <Pressable onPress={onClose} style={[styles.permissionBack, { marginLeft: insetX }]} hitSlop={12}>
        <Ionicons name="chevron-back" size={u(22, sx)} color="#ffffff" />
      </Pressable>
      <View style={styles.permissionBody}>
        <View style={[styles.permissionIconWrap, { width: u(72, sx), height: u(72, sx), borderRadius: u(16, sx) }]}>
          <ScanBarcode size={u(36, sx)} color={C.headerGreen} strokeWidth={1.5} />
        </View>
        <Text style={[styles.permissionTitle, { fontSize: u(18, sx), marginTop: u(20, sx) }]}>Camera access needed</Text>
        <Text style={[styles.permissionSub, { fontSize: u(14, sx), marginTop: u(8, sx), lineHeight: u(20, sx) }]}>
          Allow camera access to scan product barcodes
        </Text>
        <Pressable
          style={[styles.permissionBtn, { marginTop: u(24, sx), borderRadius: u(10, sx), paddingVertical: u(14, sx) }]}
          onPress={() => requestPermission()}
        >
          <Text style={[styles.permissionBtnText, { fontSize: u(16, sx) }]}>Grant Permission</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderProcessing = () => (
    <View style={styles.processingRoot}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.processingHeaderWrap, { width: screenW, height: headerBlockH }]}>
        <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
        <View style={{ width: screenW, height: headerImgH }}>
          <Image
            source={ASSETS.headerBgShared}
            style={{ width: screenW, height: headerImgH }}
            resizeMode="stretch"
          />
        </View>
        <View
          style={[
            styles.headerOverlay,
            { paddingTop: insets.top, paddingBottom: headerOverlayBottomPad, paddingHorizontal: insetX },
          ]}
          pointerEvents="box-none"
        >
          <Pressable
            onPress={onClose}
            hitSlop={14}
            style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons name="chevron-back" size={Math.round(backIconH * 1.35)} color="#ffffff" />
          </Pressable>
          <Text style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx), marginTop: u(6, sx) }]}>{title}</Text>
          <Text
            style={[
              styles.heroSubtitle,
              { fontSize: u(16, sx), lineHeight: u(25, sx), marginTop: u(4, sx), letterSpacing: 0.32 },
            ]}
          >
            {subtitle}
          </Text>
        </View>
      </View>
      <HeaderBottomAccentStrip width={screenW} sx={sx} />

      <View style={styles.processingBody}>
        <Image
          source={ASSETS.bodyGradientBg}
          style={[StyleSheet.absoluteFillObject, { width: screenW, height: bodyGradH }]}
          resizeMode="cover"
        />

        <View style={[styles.processingIntroRow, { paddingHorizontal: insetX, marginTop: u(22, sx), width: screenW }]}>
          <View
            style={[
              styles.processingIconWell,
              {
                width: u(55, sx),
                height: u(55, sx),
                borderRadius: u(13, sx),
              },
            ]}
          >
            <ScanBarcode size={u(26, sx)} color={C.headerGreen} strokeWidth={2} />
          </View>
          <View style={{ flex: 1, marginLeft: u(12, sx) }}>
            <Text style={[styles.processingSectionTitle, { fontSize: u(18, sx), lineHeight: u(33, sx) }]}>
              {processingTitle}
            </Text>
            <Text style={[styles.processingSectionHint, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(4, sx) }]}>
              {processingHint}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.processingCard,
            {
              width: contentW,
              height: u(250.857, sx),
              marginTop: u(24, sx),
              borderRadius: u(13, sx),
              borderWidth: 1,
              borderColor: C.border,
            },
            cardShadow(),
          ]}
        >
          <ActivityIndicator size="large" color={C.headerGreen} />
        </View>
      </View>

      <HomeIndicator sx={sx} />
    </View>
  );

  if (!visible) return null;

  let body: React.ReactNode;
  if (isProcessing) {
    body = renderProcessing();
  } else if (permission === null) {
    body = (
      <View style={styles.loadingRoot}>
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  } else if (!permission.granted) {
    body = renderPermission();
  } else {
    body = renderScanner();
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose} statusBarTranslucent>
      {body}

      <Modal visible={showManual} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setShowManual(false)}>
        <View style={styles.manualOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.manualKeyboard}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
          >
            <Pressable style={styles.manualKeyboard} onPress={() => setShowManual(false)}>
              <Pressable
                style={[styles.manualCard, { borderRadius: u(13, sx), padding: u(24, sx), maxWidth: u(340, sx) }]}
                onPress={(e) => e.stopPropagation()}
              >
                <Text style={[styles.manualTitle, { fontSize: u(18, sx) }]}>Enter UPC / Barcode</Text>
                <Text style={[styles.manualSub, { fontSize: u(14, sx), marginTop: u(8, sx) }]}>Type the number to search</Text>
                <TextInput
                  style={[
                    styles.manualInput,
                    {
                      marginTop: u(20, sx),
                      borderRadius: u(10, sx),
                      paddingVertical: u(14, sx),
                      fontSize: u(16, sx),
                    },
                  ]}
                  value={manualCode}
                  onChangeText={setManualCode}
                  placeholder="e.g. 036000291452"
                  placeholderTextColor="#9ca3af"
                  keyboardType="number-pad"
                  autoFocus
                />
                <View style={[styles.manualActions, { marginTop: u(20, sx), gap: u(12, sx) }]}>
                  <Pressable
                    style={[styles.manualGhostBtn, { borderRadius: u(10, sx), paddingVertical: u(14, sx) }]}
                    onPress={() => setShowManual(false)}
                  >
                    <Text style={[styles.manualGhostLabel, { fontSize: u(16, sx) }]}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.manualPrimaryBtn, { borderRadius: u(10, sx), paddingVertical: u(14, sx) }]}
                    onPress={handleManualSubmit}
                  >
                    <Text style={[styles.manualPrimaryLabel, { fontSize: u(16, sx) }]}>Search</Text>
                  </Pressable>
                </View>
              </Pressable>
            </Pressable>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scannerRoot: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scannerBottomGradient: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  scannerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: SCANNER_SHUTTER_OUTER_PT + 24,
  },
  cancelHit: {
    minWidth: 72,
    justifyContent: 'center',
  },
  cancelLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#ffffff',
  },
  shutterCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  cancelSpacer: {
    minWidth: 72,
  },
  homeIndicatorWrap: {
    alignItems: 'center',
    paddingBottom: 8,
    paddingTop: 4,
  },
  permissionRoot: {
    flex: 1,
    backgroundColor: C.headerGreen,
  },
  permissionBack: {
    alignSelf: 'flex-start',
    padding: 8,
  },
  permissionBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  permissionIconWrap: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#ffffff',
    textAlign: 'center',
  },
  permissionSub: {
    fontFamily: 'Parkinsans_400Regular',
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
  },
  permissionBtn: {
    backgroundColor: C.accentYellow,
    paddingHorizontal: 28,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  permissionBtnText: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.headerGreen,
  },
  loadingRoot: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  processingRoot: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  processingHeaderWrap: {
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: C.headerGreen,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  backHit: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  heroSubtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#ffffff',
  },
  processingBody: {
    flex: 1,
    overflow: 'hidden',
  },
  processingIntroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
  },
  processingIconWell: {
    backgroundColor: C.iconWellBg,
    borderWidth: 1,
    borderColor: C.iconWellBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  processingSectionTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textTransform: 'capitalize',
  },
  processingSectionHint: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.muted,
    textTransform: 'capitalize',
  },
  processingCard: {
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  manualKeyboard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  manualCard: {
    width: '90%',
    backgroundColor: '#ffffff',
  },
  manualTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    textAlign: 'center',
  },
  manualSub: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.muted,
    textAlign: 'center',
  },
  manualInput: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 16,
    color: C.primaryText,
    textAlign: 'center',
    fontFamily: 'Parkinsans_400Regular',
  },
  manualActions: {
    flexDirection: 'row',
  },
  manualGhostBtn: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  manualGhostLabel: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#374151',
  },
  manualPrimaryBtn: {
    flex: 1,
    backgroundColor: C.headerGreen,
    alignItems: 'center',
  },
  manualPrimaryLabel: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#ffffff',
  },
});
