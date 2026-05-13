import React from 'react';
import {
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

import { HEADER_BACK_MARGIN_LEFT_PT } from '../../constants/screenHeader';
import HeaderBottomAccentStrip from '../HeaderBottomAccentStrip';

const FIGMA_W = 428;

/** Same header / body rasters as Notification, Profile, Store Setup, etc. */
const SHARED_ASSETS = {
  headerBg: require('../../assets/images/header-bg.png'),
  bodyGradientBg: require('../../assets/images/body-gradient-bg.png'),
  backChevronFigma: require('../../assets/images/back-chevron-figma.png'),
};

const C = {
  headerGreen: '#083b30',
  screenBg: '#ffffff',
};

export function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

type Props = {
  title: string;
  subtitle: string;
  onBack: () => void;
  /** Green band height at 428pt frame width (scaled with screen). */
  headerBandPt: number;
  /** Hero title: Sign up 32pt, other auth 30pt (Figma 101:709 / 101:633). */
  titleFontSizePt: number;
  /** Figma subtitle `leading-*` — 25 most auth, 27 Verify OTP / Create password (101:862, 101:911). */
  subtitleLineHeightPt: number;
  children: React.ReactNode;
  scrollBottomPad?: number;
};

export default function AuthLayout({
  title,
  subtitle,
  onBack,
  headerBandPt,
  titleFontSizePt,
  subtitleLineHeightPt,
  children,
  scrollBottomPad = 48,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const padX = (screenW - contentW) / 2;
  const headerImgH = u(headerBandPt, sx);
  const headerBottom = insets.top + headerImgH;
  const accentStripH = u(3, sx);
  const bodyGradH = Math.max(screenH, screenW * (1040 / FIGMA_W));
  const backIconH = u(15, sx);
  /** Consistent vertical rhythm between back, title, subtitle. */
  const headerRowGap = u(12, sx);

  /** Extra space below accent strip before first form row (light top “margin”). */
  const bodyContentTopPad = u(30, sx);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: headerBottom + accentStripH + bodyContentTopPad,
          paddingHorizontal: padX,
          paddingBottom: scrollBottomPad + insets.bottom,
          minHeight: screenH + u(80, sx),
        }}
      >
        <Image
          source={SHARED_ASSETS.bodyGradientBg}
          style={{
            position: 'absolute',
            left: 0,
            top: headerBottom + accentStripH,
            width: screenW,
            height: bodyGradH,
          }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        {children}
      </ScrollView>

      <View
        style={[styles.headerStack, { width: screenW }]}
        pointerEvents="box-none"
      >
        <View style={[styles.headerBlock, { height: headerBottom }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: headerImgH }]}>
            <Image
              source={SHARED_ASSETS.headerBg}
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
                /** Space between subtitle and accent strip (below header raster). */
                paddingBottom: u(30, sx),
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: u(21.25, sx) }]}>
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={onBack}
                style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={SHARED_ASSETS.backChevronFigma}
                  style={{
                    height: backIconH,
                    aspectRatio: 23 / 18,
                  }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>
              <Text
                style={[
                  styles.title,
                  {
                    marginTop: headerRowGap,
                    fontSize: u(titleFontSizePt, sx),
                    /** Figma: title always `leading-[33px]` (30px & 32px hero — 101:633, 101:709). */
                    lineHeight: u(33, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {title}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  {
                    marginTop: headerRowGap,
                    /** Figma: `text-[20px]` + `leading-[25px]` or `leading-[27px]`. */
                    fontSize: u(20, sx),
                    lineHeight: u(subtitleLineHeightPt, sx),
                    maxWidth: u(319, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {subtitle}
              </Text>
            </View>
          </View>
        </View>

        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerStack: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 4,
  },
  headerBlock: {
    width: '100%',
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerImageWell: {
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: '#083b30',
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    justifyContent: 'flex-end',
  },
  headerInner: {
    width: '100%',
  },
  backHit: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingRight: 12,
  },
  title: {
    color: '#ffffff',
    fontFamily: 'Parkinsans_700Bold',
    textTransform: 'capitalize',
  },
  subtitle: {
    color: '#ffffff',
    fontFamily: 'Parkinsans_400Regular',
    letterSpacing: 0.4,
  },
});
