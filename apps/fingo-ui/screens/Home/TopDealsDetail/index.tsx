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

import {
  getProductDetail,
  PRODUCT_DETAIL_ICONS,
  PRODUCT_DETAIL_LAYOUT,
  ProductDetailBadges,
  ProductDetailChallengeCard,
  ProductDetailFullWidthDivider,
  ProductDetailHeroHeader,
  ProductDetailPointsProgress,
  ProductDetailRedemptionInfo,
  ProductDetailSection,
} from '@/components/product-detail';
import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'TopDealsDetail'>;
type DetailRoute = RouteProp<HomeStackParamList, 'TopDealsDetail'>;

export default function TopDealsDetailScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<DetailRoute>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const deal = useMemo(
    () => getProductDetail(route.params?.dealId),
    [route.params?.dealId],
  );
  const [favorited, setFavorited] = useState(deal.favorited);

  const layout = PRODUCT_DETAIL_LAYOUT;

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
          <ProductDetailHeroHeader
            u={u}
            topInset={insets.top}
            onBack={handleBack}
          />
        </View>

        <View style={styles.body}>
          <ProductDetailBadges
            u={u}
            deal={deal}
            favorited={favorited}
            onToggleFavorite={() => setFavorited((v) => !v)}
          />

          <Text style={styles.category}>{deal.category}</Text>
          <Text style={styles.title}>{deal.shortTitle}</Text>

          <ProductDetailPointsProgress u={u} deal={deal} />
          <ProductDetailFullWidthDivider u={u} screenWidth={screenWidth} />
          <ProductDetailRedemptionInfo u={u} deal={deal} />
          <ProductDetailChallengeCard u={u} deal={deal} />

          <ProductDetailSection
            u={u}
            title="Includes"
            items={deal.includes}
            Icon={PRODUCT_DETAIL_ICONS.includes}
            showLineChecks
          />
          <ProductDetailSection
            u={u}
            title="Excludes"
            items={deal.excludes}
            Icon={PRODUCT_DETAIL_ICONS.excludes}
            showLineChecks
          />
          <ProductDetailSection
            u={u}
            title="conditions"
            items={deal.conditions}
            Icon={PRODUCT_DETAIL_ICONS.conditions}
            showLineChecks
          />
        </View>
      </ScrollView>
    </View>
  );
}
