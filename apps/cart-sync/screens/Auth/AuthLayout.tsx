import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HEADER_BACK_MARGIN_LEFT_PT } from '../constants/screenHeader';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import { AUTH_ASSETS } from './authAssets';
import { AUTH_HEADER_DECO } from './authFigmaUi';

const FIGMA_W = 428;

const SHARED_ASSETS = {
  headerBg: require('../../assets/images/dashboard/header-bg.png'),
  bodyGradientBg: require('../../assets/images/dashboard/body-gradient-bg.png'),
  backChevronFigma: require('../../assets/images/dashboard/back-chevron-figma.png'),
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
  headerBandPt?: number;
  titleFontSizePt: number;
  subtitleLineHeightPt: number;
  children: React.ReactNode;
  scrollBottomPad?: number;
};

export default function AuthLayout({
  title,
  subtitle,
  onBack,
  headerBandPt = 224,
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
  /** Space between title and subtitle only (back → title uses larger marginBottom on back row). */
  const titleToSubtitleGap = u(14, sx);
  const backToTitleGap = u(32, sx);
  const bodyContentTopPad = u(30, sx);
  /** Parkinsans bold needs lineHeight > fontSize or glyphs clip inside Text (esp. S, i dot). */
  const titleFontPx = u(titleFontSizePt, sx);
  const titleLineHeightPx = Math.max(u(36, sx), Math.ceil(titleFontPx * 1.28));
  const headerPadLeft = u(22, sx) + Math.max(insets.left, 0);
  const headerPadRight = u(22, sx) + Math.max(insets.right, 0);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent={true}
      />
      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingTop: headerBottom + accentStripH + bodyContentTopPad,
          paddingHorizontal: padX,
          paddingBottom: scrollBottomPad + insets.bottom,
          minHeight: screenH + u(80, sx),
        }}
        enableOnAndroid
        enableAutomaticScroll
        extraHeight={120}
        extraScrollHeight={Platform.OS === 'android' ? 64 : 32}
        keyboardOpeningTime={Platform.OS === 'ios' ? 250 : 0}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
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
      </KeyboardAwareScrollView>

      <View
        style={[styles.headerStack, { width: screenW }]}
        pointerEvents="box-none"
      >
        <View style={[styles.headerBlock, { height: headerBottom, overflow: 'hidden' }]}>
          <Image
            source={SHARED_ASSETS.headerBg}
            style={{ position: 'absolute', top: 0, left: 0, width: screenW, height: headerBottom }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <AUTH_ASSETS.headerDecoEllipseGlow
            width={u(AUTH_HEADER_DECO.glow.width, sx)}
            height={u(AUTH_HEADER_DECO.glow.height, sx)}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: u(AUTH_HEADER_DECO.glow.left, sx),
              top: u(AUTH_HEADER_DECO.glow.top, sx),
              zIndex: 1,
            }}
          />
          <AUTH_ASSETS.headerDecoMaskGroup
            width={u(
              AUTH_HEADER_DECO.maskGroup.width + AUTH_HEADER_DECO.maskGroup.widthExtra,
              sx,
            )}
            height={u(
              AUTH_HEADER_DECO.maskGroup.height + AUTH_HEADER_DECO.maskGroup.heightExtra,
              sx,
            )}
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: u(AUTH_HEADER_DECO.maskGroup.top, sx),
              left: u(AUTH_HEADER_DECO.maskGroup.left, sx),
              zIndex: 2,
            }}
          />
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: u(38, sx),
              },
            ]}
            pointerEvents="box-none"
          >
            <View
              style={[
                styles.headerInner,
                {
                  paddingLeft: headerPadLeft,
                  paddingRight: headerPadRight,
                },
              ]}
            >
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={onBack}
                style={[
                  styles.backHit,
                  {
                    marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx),
                    marginBottom: backToTitleGap,
                  },
                ]}
              >
                <AUTH_ASSETS.backChevron
                  width={u(18, sx)}
                  height={backIconH}
                />
              </Pressable>
              <Text
                style={[
                  styles.title,
                  {
                    fontSize: titleFontPx,
                    lineHeight: titleLineHeightPx,
                    maxWidth: '100%',
                    paddingTop: Platform.OS === 'ios' ? 1 : 0,
                    marginBottom: titleToSubtitleGap,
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
                    fontSize: u(20, sx),
                    lineHeight: Math.max(
                      u(subtitleLineHeightPt, sx),
                      Math.ceil(u(20, sx) * 1.25),
                    ),
                    maxWidth: '100%',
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
  scroll: {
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
    flexDirection: 'column',
    alignItems: 'stretch',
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
