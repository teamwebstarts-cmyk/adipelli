import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BackArrowIcon from '@/assets/icons/auth/sign_in/icon_back_arrow.svg';
import { ProductCardCarousel } from '@/components/product';
import type { ProductCardData } from '@/components/product';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { DealsStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { HomeSectionHeader } from '@/screens/Home/homeFigmaUi';
import { DEALS_ALL, DEALS_MAIN_LAYOUT } from '@/screens/Deals/dealsScreenAssets';

type NavProp = NativeStackNavigationProp<DealsStackParamList, 'DealsPopulated'>;

/**
 * Deals screen with real content.
 *
 * `DealsMain` is the interactive tab; this screen is the Figma "populated"
 * state (screen [18]) and is reachable directly, so it renders the same rich
 * mock catalog without requiring a tab switch.
 */
export default function DealsPopulatedScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const padX = u(DEALS_MAIN_LAYOUT.contentPadX);

  const [deals, setDeals] = useState<ProductCardData[]>(() => [...DEALS_ALL]);

  const topDeals = useMemo(() => deals.slice(0, 8), [deals]);
  const moreDeals = useMemo(() => deals.slice(8), [deals]);

  const toggleFavorite = useCallback((id: string) => {
    setDeals((previous) =>
      previous.map((deal) => (deal.id === id ? { ...deal, favorited: !deal.favorited } : deal)),
    );
  }, []);

  const openDeal = useCallback(
    (deal: ProductCardData) => {
      navigation.navigate('SmartDeals', { dealId: deal.id } as never);
    },
    [navigation],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        header: { paddingTop: insets.top + u(16), paddingHorizontal: padX },
        backButton: {
          width: u(35),
          height: u(35),
          borderRadius: u(10),
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#ffe6d5',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: u(20),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          lineHeight: u(30),
          color: '#101010',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: '#888888',
          marginTop: u(4),
          marginBottom: u(16),
        },
        sectionBlock: { paddingHorizontal: padX, marginBottom: u(6) },
        content: { paddingBottom: insets.bottom + u(32) },
      }),
    [insets.bottom, insets.top, padX, u],
  );

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <BackArrowIcon width={u(8)} height={u(13)} />
        </Pressable>
        <Text style={styles.title}>Deals</Text>
        <Text style={styles.subtitle}>{deals.length} live offers</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.sectionBlock}>
          <HomeSectionHeader sx={sx} title="Top " titleBold="Deals" actionLabel="View All" />
        </View>
        <ProductCardCarousel
          sx={sx}
          u={u}
          items={topDeals}
          paddingLeft={DEALS_MAIN_LAYOUT.contentPadX}
          paddingRight={DEALS_MAIN_LAYOUT.contentPadX}
          marginBottom={24}
          onItemPress={openDeal}
          onToggleFavorite={toggleFavorite}
        />

        <View style={styles.sectionBlock}>
          <HomeSectionHeader sx={sx} title="More " titleBold="Offers" actionLabel="See All" />
        </View>
        <ProductCardCarousel
          sx={sx}
          u={u}
          items={moreDeals}
          paddingLeft={DEALS_MAIN_LAYOUT.contentPadX}
          paddingRight={DEALS_MAIN_LAYOUT.contentPadX}
          marginBottom={24}
          onItemPress={openDeal}
          onToggleFavorite={toggleFavorite}
        />
      </ScrollView>
    </View>
  );
}
