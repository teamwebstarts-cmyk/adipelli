import React, { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';

import {
  RATINGS_REVIEWS_LAYOUT,
  RATINGS_REVIEWS_MOCK,
} from '../ratingsReviewsScreenAssets';
import {
  RatingsHeroCardsStack,
  RatingsReviewCard,
  RatingsWriteReviewButton,
} from '../ratingsReviewsFigmaUi';
import { WriteReviewModal } from '../writeReviewModalFigmaUi';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'RatingsReviews'>;

export default function RatingsReviewsScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = RATINGS_REVIEWS_LAYOUT;
  const [writeReviewVisible, setWriteReviewVisible] = useState(false);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleWriteReview = useCallback(() => {
    setWriteReviewVisible(true);
  }, []);

  const handleCloseWriteReview = useCallback(() => {
    setWriteReviewVisible(false);
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        content: {
          flex: 1,
        },
        headerBlock: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 10,
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: insets.top + u(16),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(layout.subtitleMarginTop),
        },
        scrollContent: {
          paddingBottom: insets.bottom + u(32),
        },
        heroSpacer: {
          marginTop: u(layout.summaryCardTop) + insets.top,
        },
        writeReviewWrap: {
          paddingHorizontal: u(layout.contentPadX),
          zIndex: 5,
        },
        reviewsBlock: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: u(8),
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.content}>
        <View style={styles.headerBlock}>
          <View style={{ marginBottom: u(20) }}>
            <SettingsBackButton u={u} onPress={handleBack} />
          </View>
          <Text style={styles.title}>Ratings & Reviews</Text>
          <Text style={styles.subtitle}>Handpicked Exclusive Deals</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces
        >
          <View style={styles.heroSpacer}>
            <RatingsHeroCardsStack u={u} />
          </View>

          <View style={styles.writeReviewWrap}>
            <RatingsWriteReviewButton u={u} onPress={handleWriteReview} />
          </View>

          <View style={styles.reviewsBlock}>
            {RATINGS_REVIEWS_MOCK.map((item) => (
              <RatingsReviewCard key={item.id} u={u} item={item} />
            ))}
          </View>
        </ScrollView>
      </View>

      <WriteReviewModal
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={writeReviewVisible}
        onClose={handleCloseWriteReview}
      />
    </View>
  );
}
