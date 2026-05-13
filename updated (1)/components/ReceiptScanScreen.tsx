import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';

/** Figma 101:12668 — Receipt Scan */
const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  muted: '#696969',
  inStock: '#04c129',
  screenBg: '#ffffff',
};

const ASSETS = {
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  headerBgShared: require('../assets/images/header-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  iconLibrary: require('../assets/images/purchase-history/receipt-scan-icon-library.png'),
  iconCamera: require('../assets/images/purchase-history/receipt-scan-icon-camera.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

type Props = {
  onBack: () => void;
};

export default function ReceiptScanScreen({ onBack }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (960 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const cardH = u(145.028, sx);
  const iconWell = u(40.708, sx);
  const iconGlyph = Math.round(u(22, sx));

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <View style={styles.root}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: headerImgH }]}>
            <Image
              source={ASSETS.headerBgShared}
              style={{ width: screenW, height: headerImgH }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
              <View style={[styles.headerTopRow, { marginTop: u(8, sx), marginBottom: u(6, sx) }]}>
                <Pressable
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  onPress={onBack}
                  style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
                >
                  <Image
                    source={ASSETS.backChevron}
                    style={{ height: backIconH, aspectRatio: 23 / 18 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>
              <Text
                style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx), marginTop: u(6, sx) }]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Receipt Scan
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  {
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    marginTop: u(4, sx),
                    letterSpacing: 0.32,
                  },
                ]}
              >
                Align receipt inside the frame
              </Text>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: navInset + u(24, sx) }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ paddingHorizontal: insetX, marginTop: u(20, sx), width: screenW }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose from library"
            style={[
              styles.optionCard,
              {
                width: contentW,
                minHeight: cardH,
                borderRadius: u(10, sx),
                paddingVertical: u(18, sx),
                paddingHorizontal: u(16, sx),
              },
              cardShadow(),
            ]}
          >
            <View style={[styles.iconWell, { width: iconWell, height: iconWell, borderRadius: u(8, sx) }]}>
              <Image
                source={ASSETS.iconLibrary}
                style={{ width: iconGlyph, height: iconGlyph }}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.cardTitle, { fontSize: u(18, sx), lineHeight: u(20, sx), marginTop: u(14, sx) }]}>
              Choose from Library
            </Text>
            <Text style={[styles.cardSub, { fontSize: u(14, sx), lineHeight: u(16, sx), marginTop: u(8, sx) }]}>
              Pick an existing photo of your receipt
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Take a photo"
            style={[
              styles.optionCard,
              {
                width: contentW,
                minHeight: cardH,
                borderRadius: u(10, sx),
                marginTop: u(18, sx),
                paddingVertical: u(18, sx),
                paddingHorizontal: u(16, sx),
              },
              cardShadow(),
            ]}
          >
            <View style={[styles.iconWell, { width: iconWell, height: iconWell, borderRadius: u(8, sx) }]}>
              <Image
                source={ASSETS.iconCamera}
                style={{ width: iconGlyph, height: iconGlyph }}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.cardTitle, { fontSize: u(18, sx), lineHeight: u(20, sx), marginTop: u(14, sx) }]}>
              Take a Photo
            </Text>
            <Text style={[styles.cardSub, { fontSize: u(14, sx), lineHeight: u(16, sx), marginTop: u(8, sx) }]}>
              Use the camera for a new receipt
            </Text>
          </Pressable>

          <View style={[styles.howBlock, { marginTop: u(32, sx), width: contentW }]}>
            <Text style={[styles.howKicker, { fontSize: u(14, sx), lineHeight: u(18, sx) }]}>HOW IT WORKS</Text>
            <Text style={[styles.howTitle, { fontSize: u(18, sx), lineHeight: u(20, sx), marginTop: u(10, sx) }]}>
              Clear photo, best results
            </Text>
            <Text style={[styles.howBody, { fontSize: u(12, sx), lineHeight: u(16, sx), marginTop: u(12, sx) }]}>
              We read your receipt, match products to your catalog when possible, and record the purchase. Blurry or
              dark photos may fail.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screenBg },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: C.screenBg },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: -1 },
  headerBlock: { width: '100%', zIndex: 1, overflow: 'hidden', backgroundColor: C.headerGreen },
  headerImageWell: { overflow: 'hidden', backgroundColor: C.headerGreen },
  headerStatusFill: { backgroundColor: '#083b30' },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  backHit: { paddingVertical: 4, paddingRight: 8 },
  heroTitle: { fontFamily: 'Parkinsans_700Bold', color: '#ffffff', textTransform: 'capitalize' },
  subtitle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
  optionCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.inStock,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  iconWell: {
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.08)',
    backgroundColor: 'rgba(4,193,41,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontFamily: 'Parkinsans_600SemiBold', color: C.primaryText, textAlign: 'center', textTransform: 'capitalize' },
  cardSub: { fontFamily: 'Parkinsans_400Regular', color: C.muted, textAlign: 'center', maxWidth: 280 },
  howBlock: { alignSelf: 'center' },
  howKicker: { fontFamily: 'Parkinsans_500Medium', color: C.headerGreen },
  howTitle: { fontFamily: 'Parkinsans_600SemiBold', color: C.primaryText, textTransform: 'capitalize' },
  howBody: { fontFamily: 'Parkinsans_400Regular', color: C.muted },
});
