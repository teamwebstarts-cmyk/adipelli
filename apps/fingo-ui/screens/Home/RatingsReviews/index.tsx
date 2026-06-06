import React, { useCallback, useMemo } from 'react';
import {
  Image,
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
  RATINGS_DISTRIBUTION,
  RATINGS_REVIEWS_IMAGES,
  RATINGS_REVIEWS_LAYOUT,
  RATINGS_REVIEWS_MOCK,
} from '../ratingsReviewsScreenAssets';
import {
  RatingsDistributionRowView,
  RatingsReviewRow,
  RatingsSummaryCard,
  RatingsWriteReviewButton,
} from '../ratingsReviewsFigmaUi';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'RatingsReviews'>;

export default function RatingsReviewsScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = RATINGS_REVIEWS_LAYOUT;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleWriteReview = useCallback(() => {
    // Rating form screen — placeholder until Figma write-review form ships.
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
        mascot: {
          position: 'absolute',
          right: u(layout.mascotRight),
          top: u(layout.mascotTop) + insets.top,
          width: u(layout.mascotSize),
          height: u(layout.mascotSize),
        },
        scrollContent: {
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(32),
        },
        summaryWrap: {
          alignItems: 'center',
          marginTop: u(20),
          marginBottom: u(-24),
          zIndex: 2,
        },
        distributionCard: {
          width: u(layout.distributionCardWidth),
          alignSelf: 'center',
          backgroundColor: layout.distributionCardBg,
          borderWidth: 1,
          borderColor: layout.distributionCardBorderColor,
          borderRadius: u(layout.distributionCardRadius),
          paddingHorizontal: u(20),
          paddingTop: u(48),
          paddingBottom: u(20),
          marginTop: u(8),
        },
        reviewsBlock: {
          marginTop: u(8),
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

      <Image
        source={RATINGS_REVIEWS_IMAGES.mascot}
        style={styles.mascot}
        resizeMode="contain"
        pointerEvents="none"
        accessibilityLabel="Fyngo fox mascot"
      />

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
          <View style={styles.summaryWrap}>
            <RatingsSummaryCard u={u} />
          </View>

          <View style={styles.distributionCard}>
            {RATINGS_DISTRIBUTION.map((row, index) => (
              <RatingsDistributionRowView
                key={row.id}
                u={u}
                row={row}
                isLast={index === RATINGS_DISTRIBUTION.length - 1}
              />
            ))}
          </View>

          <RatingsWriteReviewButton u={u} onPress={handleWriteReview} />

          <View style={styles.reviewsBlock}>
            {RATINGS_REVIEWS_MOCK.map((item) => (
              <RatingsReviewRow key={item.id} u={u} item={item} />
            ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
