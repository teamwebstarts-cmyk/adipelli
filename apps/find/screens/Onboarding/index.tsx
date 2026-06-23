import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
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

const SLIDE_IMAGES = [
  require('../../assets/images/flash and onbording images/onboarding 01 .png'),
  require('../../assets/images/flash and onbording images/onboarding 02 .png'),
  require('../../assets/images/flash and onbording images/onboarding 03.png'),
  require('../../assets/images/flash and onbording images/onboarding 04 .png'),
];

type Slide = {
  badge: string;
  titleLead: string;
  titleAccent: string;
  description: string;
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
    description: 'Earn points on every purchase and redeem exciting rewards.',
    isLast: false,
  },
  {
    badge: '03',
    titleLead: 'Unlock Exclusive',
    titleAccent: 'Offers.',
    description: 'Get cashback and personalized deals from your favorite stores.',
    isLast: false,
  },
  {
    badge: '04',
    titleLead: 'Play & Win',
    titleAccent: 'More Rewards',
    description: 'Complete challenges, spin the wheel and win amazing rewards.',
    isLast: true,
  },
];

const ONBOARDING_LAYOUT = {
  badgeSize: 50,
  badgeRadius: 14,
  badgeFontSize: 18,
  badgeTopGap: 16,
  skipFontSize: 16,
  contentHorizontalPadding: 24,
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
  ctaBottomGap: 24,
  paginationGap: 8,
  paginationDotSize: 8,
  paginationActiveWidth: 32,
  topScrimHeight: 180,
  topScrimOpacity: 0.55,
} as const;

export default function OnboardingScreen() {
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialSlide = route.params?.initialSlide ?? 0;
  const [activeIndex, setActiveIndex] = useState(initialSlide);
  const [headerHeight, setHeaderHeight] = useState(0);

  const goTo = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(nextIndex, SLIDES.length - 1));
      scrollRef.current?.scrollTo({ x: clamped * screenWidth, animated: true });
    },
    [screenWidth],
  );

  const syncActiveIndex = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
      setActiveIndex((prev) => (prev === idx ? prev : idx));
    },
    [screenWidth],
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

  const onHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    setHeaderHeight((prev) => (prev === next ? prev : next));
  }, []);

  const L = ONBOARDING_LAYOUT;
  const slide = SLIDES[activeIndex];
  const isFinalSlide = slide.isLast;
  const showSkip = activeIndex < SLIDES.length - 1;
  const topPad = insets.top + u(L.badgeTopGap);
  const bottomPad = insets.bottom + u(L.ctaBottomGap);
  const textBlockTop = headerHeight + u(L.contentTopGap);
  const hPad = u(L.contentHorizontalPadding);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={syncActiveIndex}
        onScrollEndDrag={syncActiveIndex}
        scrollEventThrottle={16}
        contentOffset={{ x: initialSlide * screenWidth, y: 0 }}
        decelerationRate="fast"
        bounces={false}
        style={styles.contentScroll}
        contentContainerStyle={styles.scrollContent}
      >
        {SLIDE_IMAGES.map((image, i) => (
          <View key={i} style={{ width: screenWidth, height: '100%' }}>
            <Image source={image} style={styles.backdropImage} resizeMode="cover" />
          </View>
        ))}
      </ScrollView>

      <LinearGradient
        pointerEvents="none"
        colors={[`rgba(255, 220, 195, ${L.topScrimOpacity})`, 'rgba(255, 220, 195, 0)']}
        locations={[0, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.topScrim, styles.overlay, { height: u(L.topScrimHeight) }]}
      />

      <View
        onLayout={onHeaderLayout}
        style={[
          styles.topRow,
          styles.overlay,
          {
            paddingTop: topPad,
            paddingHorizontal: hPad,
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
          <Text style={[styles.badgeText, { fontSize: u(L.badgeFontSize) }]}>
            {slide.badge}
          </Text>
        </View>

        {showSkip ? (
          <TouchableOpacity
            onPress={() => goTo(SLIDES.length - 1)}
            hitSlop={{ top: 12, bottom: 12, left: 16, right: 16 }}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
          >
            <Text style={[styles.skipText, { fontSize: u(L.skipFontSize) }]}>Skip</Text>
          </TouchableOpacity>
        ) : (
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

      <View
        pointerEvents="none"
        style={[
          styles.textBlock,
          styles.overlay,
          {
            top: textBlockTop,
            paddingHorizontal: hPad,
          },
        ]}
      >
        <Text
          style={[
            styles.title,
            { fontSize: u(L.titleFontSize), lineHeight: u(L.titleLineHeight) },
          ]}
        >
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

      <View
        style={[
          styles.bottomRow,
          styles.overlay,
          {
            bottom: bottomPad,
            paddingHorizontal: hPad,
          },
        ]}
      >
        <Pagination activeIndex={activeIndex} total={SLIDES.length} u={u} L={L} />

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

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFE9D9',
  },
  contentScroll: {
    ...StyleSheet.absoluteFillObject,
  },
  scrollContent: {
    flexGrow: 1,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  backdropImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  topScrim: {
    top: 0,
  },
  topRow: {
    top: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badge: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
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
  textBlock: {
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
  bottomRow: {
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
