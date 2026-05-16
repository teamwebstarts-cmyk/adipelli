import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as NavigationBar from 'expo-navigation-bar';
import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

const FIGMA_W = 428;
const FIGMA_H = 926;
const HERO_BOTTOM_Y = 619;
const PANEL_H = 307;

const C = {
  panel: '#083b30',
  accent: '#ffc508',
  white: '#ffffff',
  skip: 'rgba(255,255,255,0.5)',
};

/** Matches hero placeholder — status bar and side letterboxing use this, not a separate strip. */
const SCREEN_BG = '#ffffff';

/** Fixed Figma Y positions — shared across all slides so copy does not jump on swipe. */
const LAYOUT = {
  stepTop: 643.86,
  skipTop: 644.86,
  scriptTop: 655.05,
  /** Room for Waterfall ascenders (F) and descenders (g) — Figma gap was too tight at 43px. */
  headlineTop: 706,
  scriptLineHeight: 52,
  scriptSlotGap: 1,
  bodyTop: 750,
  bodyWidth: 288,
  bodyMinHeight: 52,
  paginationTop: 838,
  navTop: 819,
  headlineWidth: 366.548,
} as const;

const PAGINATION_BY_INDEX: { kind: 'pill' | 'dot'; centerXInFramePx: number }[][] = [
  [
    { kind: 'pill', centerXInFramePx: 185.5 + 33 / 2 },
    { kind: 'dot', centerXInFramePx: 224.5 },
    { kind: 'dot', centerXInFramePx: 236.5 },
  ],
  [
    { kind: 'dot', centerXInFramePx: 186 },
    { kind: 'pill', centerXInFramePx: 198 + 33 / 2 },
    { kind: 'dot', centerXInFramePx: 237 },
  ],
  [
    { kind: 'dot', centerXInFramePx: 185.5 },
    { kind: 'dot', centerXInFramePx: 197.5 },
    { kind: 'pill', centerXInFramePx: 209.5 + 33 / 2 },
  ],
];

export type OnboardingSlide = {
  hero: ImageSourcePropType;
  stepLabelSemibold: string;
  scriptTitle: string;
  headline: string;
  body: string;
};

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    hero: require('../../assets/images/onboarding/hero-screen-01.png'),
    stepLabelSemibold: '01',
    scriptTitle: 'Smart Stock Control',
    headline: 'Manage Store Inventory',
    body: 'Track all your products in real-time with smart stock management built for modern stores.',
  },
  {
    hero: require('../../assets/images/onboarding/hero-screen-02.png'),
    stepLabelSemibold: '02',
    scriptTitle: 'Fast Refill Access',
    headline: 'Restock With One Tap',
    body: 'Quick reorders, automated alerts, and bulk updates so you never miss a sale.',
  },
  {
    hero: require('../../assets/images/onboarding/hero-screen-03.png'),
    stepLabelSemibold: '03',
    scriptTitle: 'Smart Sales Insights',
    headline: 'Data\u2011Driven Decisions',
    body: 'Intelligent reorder suggestions based on your sales trends and inventory patterns.',
  },
];

function Px(figmaPx: number, scale: number) {
  return figmaPx * scale;
}

const textPadAndroid = Platform.select({ android: { includeFontPadding: false }, default: {} });

function StepRow({ sx, currentLabel }: { sx: number; currentLabel: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text
        allowFontScaling={false}
        style={[stepStyles.bold, { fontSize: Px(15, sx), letterSpacing: Px(2, sx), lineHeight: Px(14, sx) }, textPadAndroid]}>
        {currentLabel}
      </Text>
      <View
        style={{
          transform: [{ rotate: '103.95deg' }],
          marginHorizontal: Px(10, sx),
          width: Px(3.303, sx),
          alignItems: 'center',
        }}>
        <View
          style={{
            width: Px(13.702, sx),
            height: StyleSheet.hairlineWidth || 1,
            opacity: 0.31,
            backgroundColor: C.white,
            borderRadius: 1,
          }}
        />
      </View>
      <Text
        allowFontScaling={false}
        style={[stepStyles.light, { fontSize: Px(15, sx), letterSpacing: Px(2, sx), lineHeight: Px(14, sx) }, textPadAndroid]}>
        03
      </Text>
    </View>
  );
}

function PaginationFigma({ scale, activeIndex }: { scale: number; activeIndex: number }) {
  const pillW = Px(33, scale);
  const pillH = Px(6, scale);
  const dot = Px(6, scale);
  const rowTopFromFrameTop = Px(LAYOUT.paginationTop, scale);
  const rowH = Math.max(dot, pillH);
  const items = PAGINATION_BY_INDEX[activeIndex] ?? PAGINATION_BY_INDEX[0];

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        width: Px(FIGMA_W, scale),
        top: rowTopFromFrameTop,
        height: rowH,
      }}>
      {items.map((item, i) => {
        const cx = Px(item.centerXInFramePx, scale);
        const isPill = item.kind === 'pill';
        const w = isPill ? pillW : dot;
        const h = isPill ? pillH : dot;
        return (
          <View
            key={`${item.kind}-${i}`}
            style={{
              position: 'absolute',
              left: cx - w / 2,
              top: (rowH - h) / 2,
              width: w,
              height: h,
              borderRadius: h / 2,
              backgroundColor: isPill ? C.accent : C.white,
            }}
          />
        );
      })}
    </View>
  );
}

type Props = {
  onComplete: () => void | Promise<void>;
};

export default function OnboardingFlow({ onComplete }: Props) {
  const { width: windowW, height: windowH } = useWindowDimensions();
  const scale = Math.min(windowW / FIGMA_W, windowH / FIGMA_H);
  const canvasW = FIGMA_W * scale;
  const canvasH = FIGMA_H * scale;
  const originX = (windowW - canvasW) / 2;
  const panelTopY = Px(HERO_BOTTOM_Y, scale);

  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    if (Platform.OS !== 'android') return;
    void NavigationBar.setBackgroundColorAsync(C.panel);
    void NavigationBar.setButtonStyleAsync('light');
    return () => {
      void NavigationBar.setBackgroundColorAsync(SCREEN_BG);
      void NavigationBar.setButtonStyleAsync('dark');
    };
  }, []);
  const slide = ONBOARDING_SLIDES[index];
  const last = index === ONBOARDING_SLIDES.length - 1;

  const goNext = () => {
    if (last) {
      void Promise.resolve(onComplete()).catch(() => { });
      return;
    }
    setIndex((i) => Math.min(i + 1, ONBOARDING_SLIDES.length - 1));
  };

  const goBack = () => setIndex((i) => Math.max(0, i - 1));

  const btn = Px(45, scale);
  const stripeH = Math.max(1 * scale, 1);
  const bodyWidth = Px(LAYOUT.bodyWidth, scale);
  const bodyMinHeight = Px(LAYOUT.bodyMinHeight, scale);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Full-width green under panel — edge to edge, no white side/bottom gaps. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: panelTopY,
          bottom: 0,
          backgroundColor: C.panel,
        }}
      />

      <View style={[styles.canvasWrap, { left: originX, top: 0, width: canvasW, height: canvasH }]}>
        <Image
          accessibilityIgnoresInvertColors
          accessibilityRole="image"
          source={slide.hero}
          resizeMode="cover"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: canvasW,
            height: Px(HERO_BOTTOM_Y, scale),
            backgroundColor: SCREEN_BG,
          }}
        />

        <LinearGradient
          colors={[C.panel, C.accent, C.panel]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{
            position: 'absolute',
            left: 0,
            width: canvasW,
            height: stripeH,
            top: Px(HERO_BOTTOM_Y, scale) - stripeH / 2,
          }}
        />

        <View
          style={{
            position: 'absolute',
            left: 0,
            top: Px(HERO_BOTTOM_Y, scale),
            width: canvasW,
            height: Px(PANEL_H, scale),
            backgroundColor: C.panel,
          }}
        />

        <View style={{ position: 'absolute', left: Px(18.9, scale), top: Px(LAYOUT.stepTop, scale), transform: [{ translateY: -Px(8.5, scale) }] }}>
          <StepRow sx={scale} currentLabel={slide.stepLabelSemibold} />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => void onComplete()}
          hitSlop={12}
          style={{
            position: 'absolute',
            right: Px(FIGMA_W - 390.78, scale),
            top: Px(LAYOUT.skipTop, scale),
            transform: [{ translateY: -Px(10, scale) }],
          }}>
          <Text allowFontScaling={false} style={[styles.skip, { fontSize: Px(16, scale), letterSpacing: Px(0.5, scale) }, textPadAndroid]}>
            Skip
          </Text>
        </Pressable>

        <View
          style={{
            position: 'absolute',
            left: 0,
            top: Px(LAYOUT.scriptTop, scale),
            width: canvasW,
            height: Px(LAYOUT.headlineTop - LAYOUT.scriptTop - LAYOUT.scriptSlotGap, scale),
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: Px(12, scale),
          }}>
          <Text
            allowFontScaling={false}
            style={[
              styles.script,
              {
                textAlign: 'center',
                fontSize: Px(40, scale),
                lineHeight: Px(LAYOUT.scriptLineHeight, scale),
                fontFamily: 'Waterfall_400Regular',
                ...(Platform.OS === 'android' ? { includeFontPadding: true } : {}),
              },
            ]}>
            {slide.scriptTitle}
          </Text>
        </View>

        <Text
          allowFontScaling={false}
          numberOfLines={2}
          style={[
            styles.headline,
            {
              position: 'absolute',
              left: canvasW / 2,
              top: Px(LAYOUT.headlineTop, scale),
              width: Px(LAYOUT.headlineWidth, scale),
              marginLeft: -Px(LAYOUT.headlineWidth / 2, scale),
              textAlign: 'center',
              fontSize: Px(24, scale),
              lineHeight: Px(36, scale),
              paddingHorizontal: Px(6, scale),
            },
            textPadAndroid,
          ]}>
          {slide.headline}
        </Text>

        <View
          style={{
            position: 'absolute',
            left: canvasW / 2 - bodyWidth / 2,
            top: Px(LAYOUT.bodyTop, scale),
            width: bodyWidth,
            minHeight: bodyMinHeight,
            justifyContent: 'center',
          }}>
          <Text
            allowFontScaling={false}
            style={[
              styles.body,
              {
                textAlign: 'center',
                fontSize: Px(16, scale),
                lineHeight: Px(20, scale),
                letterSpacing: Px(0.5, scale),
                ...(Platform.OS === 'android'
                  ? { includeFontPadding: false, textBreakStrategy: 'simple' as const }
                  : {}),
              },
            ]}>
            {slide.body}
          </Text>
        </View>

        <PaginationFigma scale={scale} activeIndex={index} />

        {index > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous"
            onPress={goBack}
            style={{
              position: 'absolute',
              left: Px(25, scale),
              top: Px(LAYOUT.navTop, scale),
              width: btn,
              height: btn,
              borderRadius: Px(10, scale),
              borderWidth: 1,
              borderColor: C.white,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            <Ionicons name="chevron-back" size={Math.round(Px(22, scale))} color={C.white} />
          </Pressable>
        ) : (
          <View style={{ position: 'absolute', left: Px(25, scale), top: Px(LAYOUT.navTop, scale), width: btn, height: btn }} />
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={last ? 'Get started' : 'Next'}
          onPress={goNext}
          style={{
            position: 'absolute',
            left: Px(358, scale),
            top: Px(LAYOUT.navTop, scale),
            width: btn,
            height: btn,
            borderRadius: Px(10, scale),
            backgroundColor: C.white,
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <Ionicons name="chevron-forward" size={Math.round(Px(22, scale))} color="#000000" />
        </Pressable>
      </View>
    </View>
  );
}

const stepStyles = StyleSheet.create({
  bold: {
    color: C.white,
    opacity: 0.31,
    fontFamily: 'Parkinsans_600SemiBold',
    textTransform: 'uppercase',
  },
  light: {
    color: C.white,
    opacity: 0.31,
    fontFamily: 'Parkinsans_400Regular',
    textTransform: 'uppercase',
  },
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SCREEN_BG,
  },
  canvasWrap: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: SCREEN_BG,
  },
  skip: {
    color: C.skip,
    fontFamily: 'Parkinsans_400Regular',
  },
  script: {
    color: C.accent,
  },
  headline: {
    color: C.white,
    fontFamily: 'Parkinsans_700Bold',
  },
  body: {
    color: C.white,
    fontFamily: 'Inter_400Regular',
  },
});
