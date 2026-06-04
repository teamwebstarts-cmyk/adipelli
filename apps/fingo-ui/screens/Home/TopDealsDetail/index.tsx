import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import {
  getTopDealDetail,
  TOP_DEALS_DETAIL_ICONS,
  TOP_DEALS_DETAIL_LAYOUT,
} from '../topDealsDetailAssets';
import {
  TopDealDetailBadges,
  TopDealDetailChallengeCard,
  TopDealDetailHeroHeader,
  TopDealDetailPointsProgress,
  TopDealDetailRedemptionInfo,
  TopDealDetailSection,
} from '../topDealsDetailFigmaUi';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'TopDealsDetail'>;
type DetailRoute = RouteProp<HomeStackParamList, 'TopDealsDetail'>;

export default function TopDealsDetailScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<DetailRoute>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const deal = useMemo(
    () => getTopDealDetail(route.params?.dealId),
    [route.params?.dealId],
  );
  const [favorited, setFavorited] = useState(deal.favorited);

  const layout = TOP_DEALS_DETAIL_LAYOUT;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        hero: {
          width: screenWidth,
          height: u(layout.heroHeight),
        },
        heroOverlay: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: u(layout.heroOverlayHeight),
        },
        body: {
          paddingHorizontal: u(layout.contentPadX),
          paddingTop: u(layout.bodyTopPad),
          paddingBottom: insets.bottom + u(40),
          backgroundColor: '#ffffff',
        },
        category: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.categorySize),
          lineHeight: u(33),
          color: layout.categoryColor,
          textTransform: 'uppercase',
          marginBottom: u(6),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(33),
          color: layout.titleColor,
          marginBottom: u(12),
        },
        homeIndicator: {
          position: 'absolute',
          bottom: insets.bottom > 0 ? insets.bottom : u(8),
          left: (screenWidth - u(148.373)) / 2,
          width: u(148.373),
          height: u(5.707),
          borderRadius: u(100),
          backgroundColor: 'rgba(143,143,143,0.15)',
          zIndex: 2,
        },
        scrollContent: {
          backgroundColor: '#ffffff',
        },
      }),
    [insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={{ zIndex: 1, flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View>
          <Image
            source={deal.heroImage}
            style={styles.hero}
            resizeMode="cover"
            accessibilityLabel={deal.shortTitle}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.71)', 'rgba(0,0,0,0)']}
            style={styles.heroOverlay}
          />
          <TopDealDetailHeroHeader
            u={u}
            topInset={insets.top}
            onBack={handleBack}
          />
        </View>

        <View style={styles.body}>
          <TopDealDetailBadges
            u={u}
            deal={deal}
            favorited={favorited}
            onToggleFavorite={() => setFavorited((v) => !v)}
          />

          <Text style={styles.category}>{deal.category}</Text>
          <Text style={styles.title}>{deal.shortTitle}</Text>

          <TopDealDetailPointsProgress u={u} deal={deal} />
          <TopDealDetailRedemptionInfo u={u} deal={deal} />
          <TopDealDetailChallengeCard u={u} deal={deal} />

          <TopDealDetailSection
            u={u}
            title="Includes"
            items={deal.includes}
            Icon={TOP_DEALS_DETAIL_ICONS.includes}
            showLineChecks
          />
          <TopDealDetailSection
            u={u}
            title="Excludes"
            items={deal.excludes}
            Icon={TOP_DEALS_DETAIL_ICONS.excludes}
            showLineChecks={false}
          />
          <TopDealDetailSection
            u={u}
            title="conditions"
            items={deal.conditions}
            Icon={TOP_DEALS_DETAIL_ICONS.conditions}
            showLineChecks
          />
        </View>
      </ScrollView>

      <View style={styles.homeIndicator} pointerEvents="none" />
    </View>
  );
}
