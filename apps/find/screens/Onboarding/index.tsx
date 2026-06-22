import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { useFigmaScale } from '../../hooks/useFigmaScale';
import { FIGMA_FONT } from '../../theme/fonts';

// ─── Assets ───────────────────────────────────────────────────────────────
// Common artwork (the phone mockup + surrounding products). Used as a
// full-bleed image filling the slide so it looks identical to the
// reference designs.
const SLIDE_IMAGES = [
  require('../../assets/images/flash and onbording images/onboarding 01 .png'),
  require('../../assets/images/flash and onbording images/onboarding 02 .png'),
  require('../../assets/images/flash and onbording images/onboarding 03.png'),
  require('../../assets/images/flash and onbording images/onboarding 04 .png'),
];

// ─── Slide copy ──────────────────────────────────────────────────────────
type Slide = {
  /** 1-based index used for the "01" / "02" / "03" / "04" badge. */
  badge: string;
  /** Lead phrase rendered in dark. */
  titleLead: string;
  /** Second phrase rendered in brand orange. */
  titleAccent: string;
  /** Body description. */
  description: string;
  /** True on the final slide to switch CTA copy. */
  isLast: boolean;
};

const SLIDES: Slide[] = [
  {
    badge: '01',
    titleLead: 'Discover Stores',
    titleAccent: 'Around You',
    description: 'Find nearby stores and exclusive local offers in seconds.',
    isLast: false,
  },
  {
    badge: '02',
    titleLead: 'Scan. Collect.',
    titleAccent: 'Redeem.',
    description:
      'Earn points on every purchase and redeem exciting rewards.',
    isLast: false,
  },
  {
    badge: '03',
    titleLead: 'Unlock Exclusive',
    titleAccent: 'Offers.',
    description:
      'Get cashback and personalized deals from your favorite stores.',
    isLast: false,
  },
  {
    badge: '04',
    titleLead: 'Play & Win',
    titleAccent: 'More Rewards',
    description:
      'Complete challenges, spin the wheel and win amazing rewards.',
    isLast: true,
  },
];

// Figma layout numbers — relative to FIGMA_FRAME_WIDTH (428).
const ONBOARDING_LAYOUT = {
  badgeSize: 50,
  badgeRadius: 14,
  badgeFontSize: 18,
  badgeTopGap: 16,

  skipFontSize: 16,
  skipTopGap: 16,

  contentHorizontalPadding: 24,
  // Visual gap between the bottom edge of the header (the badge) and
  // the top of the title block. Kept tight so the title reads as a
  // continuation of the badge unit rather than floating on its own
  // row below it.
  contentTopGap: 12,
  titleFontSize: 28,
  titleLineHeight: 31,
  descriptionFontSize: 16,
  descriptionLineHeight: 23,
  descriptionMaxWidth: 280,
  descriptionGapBelowTitle: 8,

  ctaWidth: 125,
  ctaHeight: 50,
  ctaFontSize: 16,
  ctaRadius: 12,
  ctaSideGap: 24,
  ctaBottomGap: 24,

  paginationGap: 8,
  paginationDotSize: 8,
  paginationActiveWidth: 32,
  paginationLeftGap: 24,

  artworkTopGap: 24,
  artworkBottomGap: 24,

  /**
   * Height of the top fade gradient overlay (in figma px). The
   * gradient sits above the top header only — the rest of the
   * artwork is left untouched so the image renders at full quality.
   */
  topScrimHeight: 180,
  /** Strength of the top fade gradient. */
  topScrimOpacity: 0.55,
} as const;

export default function OnboardingScreen() {
  const { u, screenWidth, screenHeight } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialSlide = route.params?.initialSlide;
  const [activeIndex, setActiveIndex] = useState(initialSlide ?? 0);

  useEffect(() => {
    if (Platform.OS === 'android') {
      if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
      }
    }
  }, []);

  const goTo = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(nextIndex, SLIDES.length - 1));
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setActiveIndex(clamped);
      scrollRef.current?.scrollTo({ x: clamped * screenWidth, animated: true });
    },
    [screenWidth],
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
      if (idx !== activeIndex) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setActiveIndex(idx);
      }
    },
    [activeIndex, screenWidth],
  );

  const finish = useCallback(async () => {
    try {
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    } catch (e) {
      console.warn('Failed to save onboarding status', e);
    }
    navigation.navigate('sign-in');
  }, [navigation]);

  const onCtaPress = () => {
    if (activeIndex === SLIDES.length - 1) {
      finish();
    } else {
      goTo(activeIndex + 1);
    }
  };

  const L = ONBOARDING_LAYOUT;

  // Vertical paddings (responsive to safe area + figma scale)
  const topPad = insets.top + u(L.badgeTopGap);
  const bottomPad = insets.bottom + u(L.ctaBottomGap);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentOffset={{ x: activeIndex * screenWidth, y: 0 }}
        // `Decelerate` gives the snap a more natural feel than `default`.
        decelerationRate="fast"
        bounces={false}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {SLIDES.map((slide, i) => (
          <SlideView
            key={i}
            slide={slide}
            image={SLIDE_IMAGES[i]}
            screenWidth={screenWidth}
            screenHeight={screenHeight}
            u={u}
            L={L}
            topPad={topPad}
            bottomPad={bottomPad}
            activeIndex={activeIndex}
            slideIndex={i}
            onCtaPress={onCtaPress}
            onSkipPress={() => goTo(SLIDES.length - 1)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Slide view — one full-screen page
// ─────────────────────────────────────────────────────────────────────────
function SlideView(props: {
  slide: Slide;
  image: any;
  screenWidth: number;
  screenHeight: number;
  u: (n: number) => number;
  L: typeof ONBOARDING_LAYOUT;
  topPad: number;
  bottomPad: number;
  activeIndex: number;
  slideIndex: number;
  onCtaPress: () => void;
  onSkipPress: () => void;
}) {
  const {
    slide,
    image,
    screenWidth,
    screenHeight,
    u,
    L,
    topPad,
    bottomPad,
    activeIndex,
    slideIndex,
    onCtaPress,
    onSkipPress,
  } = props;

  const isFinalSlide = slide.isLast;
  const showSkip = slideIndex < SLIDES.length - 1;

  // Measure the height of the top header (badge + skip row) so the text
  // block can sit directly below it. The badge is the primary anchor —
  // it lives in the top-left and the title/description should read as a
  // continuation of that visual unit, not float halfway down the screen.
  const [headerHeight, setHeaderHeight] = useState(0);
  const onHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    setHeaderHeight((prev) => (prev === next ? prev : next));
  }, []);
  // Small visual gap between the bottom edge of the header (the badge)
  // and the top of the title block, scaled to the figma frame.
  const textBlockTop = headerHeight + u(L.contentTopGap);

  return (
    <View style={{ width: screenWidth, height: '100%' }}>
      {/*
        Full-bleed background artwork. Using `contain` so the image
        preserves its aspect ratio on every device — no height-axis
        squash on tall phones or tablets. The slide's brand background
        (`#FFE9D9` on `root`) is visible behind any letterbox bar, so
        the screen is still full-bleed brand colour even when the image
        does not cover the whole viewport.
      */}
      <Image
        source={image}
        style={styles.backdropImage}
        resizeMode="contain"
      />

      {/* Top-only fade gradient that softens the artwork behind the
          header (badge + skip) so the white badge stays legible. The
          gradient fades from a warm peach at the very top down to
          fully transparent, so the rest of the image renders at full
          quality — the gradient is *not* a full-screen tint. */}
      <LinearGradient
        pointerEvents="none"
        colors={[`rgba(255, 220, 195, ${L.topScrimOpacity})`, 'rgba(255, 220, 195, 0)']}
        locations={[0, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          styles.topScrim,
          { height: u(L.topScrimHeight) },
        ]}
      />

      {/* ── Top header: badge + skip ── */}
      <View
        onLayout={onHeaderLayout}
        style={[
          styles.topRow,
          {
            paddingTop: topPad,
            paddingHorizontal: u(L.contentHorizontalPadding),
          },
        ]}
      >
        <View
          style={[
            styles.badge,
            {
              width: u(L.badgeSize),
              height: u(L.badgeSize),
              borderRadius: u(L.badgeRadius),
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { fontSize: u(L.badgeFontSize) },
            ]}
          >
            {slide.badge}
          </Text>
        </View>

        {showSkip ? (
          <TouchableOpacity
            onPress={onSkipPress}
            hitSlop={{ top: 12, bottom: 12, left: 16, right: 16 }}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
          >
            <Text
              style={[
                styles.skipText,
                { fontSize: u(L.skipFontSize) },
              ]}
            >
              Skip
            </Text>
          </TouchableOpacity>
        ) : (
          // Reserve the same vertical space as the skip Text so the header
          // row's height (and therefore the title block's `top`) does not
          // shift on the final slide. We render a transparent Text with
          // identical font metrics rather than an empty View, because a
          // View has zero intrinsic line-height and would change the row's
          // measured height between slide 1–3 and slide 4.
          <Text
            style={[
              styles.skipText,
              {
                fontSize: u(L.skipFontSize),
                lineHeight: u(L.skipFontSize) * 1.4,
                opacity: 0,
              },
            ]}
            numberOfLines={1}
          >
            Skip
          </Text>
        )}
      </View>

      {/* ── Text block — sits directly below the header (the badge "01"/"02"/
          "03"/"04"), so the title reads as a continuation of the badge
          unit instead of floating halfway down the screen. ── */}
      <View
        style={[
          styles.textBlock,
          {
            paddingHorizontal: u(L.contentHorizontalPadding),
            top: textBlockTop,
          },
        ]}
      >
        <Text style={[styles.title, { fontSize: u(L.titleFontSize), lineHeight: u(L.titleLineHeight) }]}>
          <Text style={styles.titleLead}>{slide.titleLead}{'\n'}</Text>
          <Text style={styles.titleAccent}>{slide.titleAccent}</Text>
        </Text>

        <Text
          style={[
            styles.description,
            {
              fontSize: u(L.descriptionFontSize),
              lineHeight: u(L.descriptionLineHeight),
              maxWidth: u(L.descriptionMaxWidth),
              marginTop: u(L.descriptionGapBelowTitle),
            },
          ]}
        >
          {slide.description}
        </Text>
      </View>

      {/* ── Bottom row: pagination dots + CTA ── */}
      <View
        style={[
          styles.bottomRow,
          {
            bottom: bottomPad,
            paddingHorizontal: u(L.contentHorizontalPadding),
          },
        ]}
      >
        <Pagination
          activeIndex={activeIndex}
          total={SLIDES.length}
          u={u}
          L={L}
        />

        <TouchableOpacity
          onPress={onCtaPress}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={isFinalSlide ? 'Get started' : 'Next'}
        >
          {isFinalSlide ? (
            <LinearGradient
              colors={['#FF7E40', '#FE5200']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.cta,
                {
                  width: u(180),
                  height: u(L.ctaHeight),
                  borderRadius: u(10),
                },
              ]}
            >
              <Text style={[styles.ctaText, { fontSize: u(L.ctaFontSize), color: '#FFFFFF' }]}>
                Get Started
              </Text>
            </LinearGradient>
          ) : (
            <View
              style={[
                styles.cta,
                {
                  width: u(L.ctaWidth),
                  height: u(L.ctaHeight),
                  borderRadius: u(L.ctaRadius),
                  backgroundColor: '#FFFFFF',
                },
              ]}
            >
              <Text style={[styles.ctaText, { fontSize: u(L.ctaFontSize), color: '#FE5200' }]}>
                Next
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Pagination dots
// ─────────────────────────────────────────────────────────────────────────
function Pagination(props: {
  activeIndex: number;
  total: number;
  u: (n: number) => number;
  L: typeof ONBOARDING_LAYOUT;
}) {
  const { activeIndex, total, u, L } = props;
  return (
    <View style={[styles.pagination, { gap: u(L.paginationGap) }]}>
      {Array.from({ length: total }).map((_, i) => {
        const isActive = i === activeIndex;
        return (
          <View
            key={i}
            style={{
              width: isActive ? u(L.paginationActiveWidth) : u(L.paginationDotSize),
              height: u(L.paginationDotSize),
              borderRadius: u(L.paginationDotSize / 2),
              backgroundColor: isActive ? '#FE5200' : '#F1C8AE',
            }}
          />
        );
      })}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFE9D9',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },

  // Full-bleed background artwork — fills the entire slide. Using
  // explicit absoluteFill positioning so `stretch` resize mode has the
  // exact dimensions of the screen to stretch into.
  backdropImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },

  // Top-only fade gradient. Softens the artwork behind the header
  // (badge + skip) and fades to transparent — only the top of the
  // screen is tinted, the rest of the image stays at full quality.
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },

  // ── header
  topRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badge: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    // Subtle lift so the badge pops on the peach backdrop.
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  badgeText: {
    color: '#FE5200',
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: '600',
  },
  skipText: {
    color: '#0D0E12',
    fontFamily: FIGMA_FONT.medium,
    fontWeight: '500',
  },

  // ── text
  textBlock: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: '600',
    color: '#0D0E12',
  },
  titleLead: {
    color: '#0D0E12',
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: '600',
  },
  titleAccent: {
    color: '#FE5200',
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: '600',
  },
  description: {
    color: '#0D0E12',
    fontFamily: FIGMA_FONT.regular,
    fontWeight: '400',
    opacity: 0.78,
  },

  // ── bottom row
  bottomRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cta: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  ctaText: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: '600',
  },
});