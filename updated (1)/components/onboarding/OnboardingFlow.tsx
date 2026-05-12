import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

const FIGMA_W = 428;
const FIGMA_H = 926;
const HERO_BOTTOM_Y = 619;
const PANEL_H = 307;

export const ONBOARDING_STORAGE_KEY = 'webstart_onboarding_complete';

const C = {
  panel: '#083b30',
  accent: '#ffc508',
  white: '#ffffff',
  skip: 'rgba(255,255,255,0.5)',
};

/** Hero PNGs are Figma-aligned **428 × 619** slices (exported from onboarding frames). */
const HERO_PLACEHOLDER_BG = '#ffffff';

type PaginationSpec = {
  topInFramePx: number;
  items: { kind: 'pill' | 'dot'; centerXInFramePx: number }[];
};

export type OnboardingSlide = {
  hero: ImageSourcePropType;
  stepLabelSemibold: string;
  scriptTitle: string;
  headline: string;
  body: string;
  bodyMaxFigmaW: number;
  /** Figma Y (full 428×926 frame) of body midpoint where `-translateY/2` is applied (Neue Montreal block). */
  bodyCenterGlobalYPx: number;
  pagination: PaginationSpec;
};

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    hero: require('../../assets/images/onboarding/hero-screen-01.png'),
    stepLabelSemibold: '01',
    scriptTitle: 'Smart Stock Control',
    headline: 'Manage Store Inventory',
    body: 'Track all your products in real-time with smart stock management built for modern stores.',
    bodyMaxFigmaW: 288,
    /** 101:338 — slightly higher anchor than slides 02/03. */
    bodyCenterGlobalYPx: 768.53,
    pagination: {
      topInFramePx: 838,
      items: [
        { kind: 'pill', centerXInFramePx: 185.5 + 33 / 2 },
        { kind: 'dot', centerXInFramePx: 224.5 },
        { kind: 'dot', centerXInFramePx: 236.5 },
      ],
    },
  },
  {
    hero: require('../../assets/images/onboarding/hero-screen-02.png'),
    stepLabelSemibold: '02',
    scriptTitle: 'Fast Refill Access',
    headline: 'Restock With One Tap',
    body: 'Quick recorders, automated alerts, and bulk updates so you never miss a sale.',
    bodyMaxFigmaW: 251.5,
    bodyCenterGlobalYPx: 770.53,
    pagination: {
      topInFramePx: 839,
      items: [
        { kind: 'dot', centerXInFramePx: 186 },
        { kind: 'pill', centerXInFramePx: 198 + 33 / 2 },
        { kind: 'dot', centerXInFramePx: 237 },
      ],
    },
  },
  {
    hero: require('../../assets/images/onboarding/hero-screen-03.png'),
    stepLabelSemibold: '03',
    scriptTitle: 'Smart Sales Insights',
    /** U+2011 keeps “Data‑Driven” on one line like Figma without awkward wraps. */
    headline: 'Data\u2011Driven Decisions',
    body: 'Intelligent recorder suggestions based on your sales trends and inventory patterns.',
    bodyMaxFigmaW: 251.5,
    bodyCenterGlobalYPx: 770.53,
    pagination: {
      topInFramePx: 838,
      items: [
        { kind: 'dot', centerXInFramePx: 185.5 },
        { kind: 'dot', centerXInFramePx: 197.5 },
        { kind: 'pill', centerXInFramePx: 209.5 + 33 / 2 },
      ],
    },
  },
];

function Px(figmaPx: number, scale: number) {
  return figmaPx * scale;
}

const textPadAndroid = Platform.select({ android: { includeFontPadding: false }, default: {} });

function StepRow({
  sx,
  currentLabel,
}: {
  sx: number;
  currentLabel: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text allowFontScaling={false} style={[stepStyles.bold, { fontSize: Px(15, sx), letterSpacing: Px(2, sx), lineHeight: Px(14, sx) }, textPadAndroid]}>
        {currentLabel}
      </Text>
      <View style={{ transform: [{ rotate: '103.95deg' }], marginHorizontal: Px(10, sx), width: Px(3.303, sx), alignItems: 'center' }}>
        <View style={{ width: Px(13.702, sx), height: StyleSheet.hairlineWidth || 1, opacity: 0.31, backgroundColor: '#ffffff', borderRadius: 1 }} />
      </View>
      <Text allowFontScaling={false} style={[stepStyles.light, { fontSize: Px(15, sx), letterSpacing: Px(2, sx), lineHeight: Px(14, sx) }, textPadAndroid]}>
        03
      </Text>
    </View>
  );
}

function PaginationFigma({
  scale,
  topInFramePx,
  spec,
}: {
  scale: number;
  topInFramePx: number;
  spec: PaginationSpec;
}) {
  const pillW = Px(33, scale);
  const pillH = Px(6, scale);
  const dot = Px(6, scale);
  const rowTopFromFrameTop = Px(topInFramePx, scale);
  const rowH = Math.max(dot, pillH);

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        width: Px(428, scale),
        top: rowTopFromFrameTop,
        height: rowH,
      }}>
      {spec.items.map((item, i) => {
        const cx = Px(item.centerXInFramePx, scale);
        const isPill = item.kind === 'pill';
        const w = isPill ? pillW : dot;
        const h = isPill ? pillH : dot;
        const left = cx - w / 2;
        const top = (rowH - h) / 2;
        return (
          <View
            key={`${item.kind}-${i}`}
            style={{
              position: 'absolute',
              left,
              top,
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

export async function persistOnboardingComplete() {
  await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
}

export default function OnboardingFlow({ onComplete }: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const scale = Math.min(screenW / FIGMA_W, screenH / FIGMA_H);
  const canvasW = FIGMA_W * scale;
  const canvasH = FIGMA_H * scale;
  const originX = (screenW - canvasW) / 2;
  /** Bottom-align Figma canvas (letterboxing stays top), removes white stripe under panel. */
  const originY = Math.max(0, screenH - canvasH);

  const [index, setIndex] = React.useState(0);
  const [bodyH, setBodyH] = React.useState(0);
  const slide = ONBOARDING_SLIDES[index];
  const last = index === ONBOARDING_SLIDES.length - 1;

  React.useEffect(() => {
    setBodyH(0);
  }, [index]);

  const goNext = () => {
    if (last) {
      void Promise.resolve(onComplete()).catch(() => {});
      return;
    }
    setIndex((i) => Math.min(i + 1, ONBOARDING_SLIDES.length - 1));
  };

  const goBack = () => setIndex((i) => Math.max(0, i - 1));

  const btn = Px(45, scale);
  const stripeH = Math.max(1 * scale, 1);

  const bodyYOffset = -(bodyH > 0 ? bodyH / 2 : Px(42, scale));

  return (
    <View style={styles.root}>
      <View style={[styles.canvasWrap, { left: originX, top: originY, width: canvasW, height: canvasH }]}>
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
            backgroundColor: HERO_PLACEHOLDER_BG,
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

        <View style={{ position: 'absolute', left: 0, top: Px(HERO_BOTTOM_Y, scale), width: canvasW, height: Px(PANEL_H, scale), backgroundColor: C.panel }} />

        <View style={{ position: 'absolute', left: Px(18.9, scale), top: Px(643.86, scale), transform: [{ translateY: -Px(8.5, scale) }] }}>
          <StepRow sx={scale} currentLabel={slide.stepLabelSemibold} />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => void onComplete()}
          hitSlop={12}
          style={{
            position: 'absolute',
            right: Px(428 - 390.78, scale),
            top: Px(644.86, scale),
            transform: [{ translateY: -Px(10, scale) }],
          }}>
          <Text allowFontScaling={false} style={[styles.skip, { fontSize: Px(16, scale), letterSpacing: Px(0.5, scale) }, textPadAndroid]}>
            Skip
          </Text>
        </Pressable>

        <Text
          allowFontScaling={false}
          style={[
            styles.script,
            {
              position: 'absolute',
              left: Px(428 / 2, scale),
              top: Px(655.05, scale),
              width: Px(428, scale),
              marginLeft: -Px(428 / 2, scale),
              textAlign: 'center',
              fontSize: Px(40, scale),
              lineHeight: Px(36, scale),
              fontFamily: 'Waterfall_400Regular',
            },
            textPadAndroid,
          ]}>
          {slide.scriptTitle}
        </Text>

        <Text
          allowFontScaling={false}
          style={[
            styles.headline,
            {
              position: 'absolute',
              left: Px(428 / 2, scale),
              top: Px(698.53, scale),
              width: Px(366.548, scale),
              marginLeft: -Px(366.548 / 2, scale),
              textAlign: 'center',
              fontSize: Px(24, scale),
              lineHeight: Px(36, scale),
              paddingHorizontal: Px(6, scale),
            },
            textPadAndroid,
          ]}>
          {slide.headline}
        </Text>

        <Text
          allowFontScaling={false}
          onLayout={(ev) => {
            const next = Math.round(ev.nativeEvent.layout.height);
            if (next !== bodyH) setBodyH(next);
          }}
          style={[
            styles.body,
            {
              position: 'absolute',
              left: Px(428 / 2, scale),
              top: Px(slide.bodyCenterGlobalYPx, scale),
              width: Px(slide.bodyMaxFigmaW, scale),
              marginLeft: -Px(slide.bodyMaxFigmaW / 2, scale),
              transform: [{ translateY: bodyYOffset }],
              textAlign: 'center',
              fontSize: Px(16, scale),
              lineHeight: Px(20, scale),
              letterSpacing: Px(0.5, scale),
              marginTop: 0,
              marginBottom: 0,
              ...(Platform.OS === 'android'
                ? { includeFontPadding: false, textBreakStrategy: 'simple' as const }
                : {}),
            },
          ]}>
          {slide.body}
        </Text>

        <PaginationFigma scale={scale} topInFramePx={slide.pagination.topInFramePx} spec={slide.pagination} />

        {index > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous"
            onPress={goBack}
            style={{
              position: 'absolute',
              left: Px(25, scale),
              top: Px(819, scale),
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
          <View style={{ position: 'absolute', left: Px(25, scale), top: Px(819, scale), width: btn, height: btn }} />
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={last ? 'Get started' : 'Next'}
          onPress={goNext}
          style={{
            position: 'absolute',
            left: Px(358, scale),
            top: Px(819, scale),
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
    backgroundColor: '#ffffff',
  },
  canvasWrap: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: '#ffffff',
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
