/**
 * Smart Basket — Screen 1 (Find app).
 *
 * Source of truth for visuals: Fyngo `SmartDeals` in
 * `apps/fingo-ui/screens/Deals/SmartDeals/index.tsx`.
 * Source of truth for behavior: previous `SmartBasketSheet` (price-compare
 * logic preserved via the shared `useSmartBasket` hook).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ScanSearch,
  Package,
  X,
  Sparkles,
  MapPin,
  Store,
  Tag,
  Search as SearchIcon,
} from 'lucide-react-native';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';

import BackArrowIcon from '../../../assets/icons/auth/sign-in/icon-back-arrow.svg';
import BasketIcon from '../../../assets/icons/deals/basket-icon.svg';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_COLORS } from '../../../theme/figmaTheme';
import { FIGMA_FONT } from '../../../theme/fonts';
import { FyngoSearchBar } from '../../../components/search/FyngoSearchBar';
import { FyngoShimmerBone } from '../../../components/skeleton/FyngoShimmer';
import { HomeCoinBadge } from '../../Dashboard/figma/homeFigmaUi';

import {
  POPULAR_SEARCH_KEYWORDS,
  SMART_BASKET_CATEGORIES,
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  type ComparisonItem,
  type SmartBasketCategory,
  formatMoney,
} from './smartBasketAssets';
import {
  SmartBasketProductCard,
  SmartBasketProductCardSkeleton,
} from './SmartBasketProductCard';
import { useSmartBasket, resolveImageUrl } from './useSmartBasket';

type Props = {
  lat?: number;
  lng?: number;
  addedItems?: IDealCard[];
  onOpenStore?: (storeId: string) => void;
};

export default function SmartBasketScreen({
  lat,
  lng,
  addedItems = [],
  onOpenStore = () => undefined,
}: Props) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const L = SMART_BASKET_LAYOUT;

  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<SmartBasketCategory>('All');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const searchCardAnim = useRef(new Animated.Value(1)).current;
  const searchFocusAnim = useRef(new Animated.Value(0)).current;
  const suggestionsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  useEffect(() => {
    Animated.timing(searchFocusAnim, {
      toValue: isSearchFocused ? 1 : 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [isSearchFocused, searchFocusAnim]);

  const basket = useSmartBasket({ visible: true, lat, lng, addedItems });

  const categoryOptions = useMemo<SmartBasketCategory[]>(() => {
    return [...SMART_BASKET_CATEGORIES];
  }, []);

  const filteredComparisonItems = useMemo<ComparisonItem[]>(() => {
    const effectiveKeys = basket.hasManualSelection ? basket.selectedKeys : basket.defaultKeys;
    const selectedSet = new Set(effectiveKeys);
    const selectedOnly = basket.comparisonItems.filter((item) => selectedSet.has(item.comparisonKey));
    if (selectedCategory === 'All') return selectedOnly;
    return selectedOnly.filter((item) => item.category === selectedCategory);
  }, [basket.comparisonItems, basket.defaultKeys, basket.hasManualSelection, basket.selectedKeys, selectedCategory]);

  useEffect(() => {
    const show = basket.searchQuery.trim().length >= 1;
    Animated.timing(suggestionsAnim, {
      toValue: show ? 1 : 0,
      duration: show ? 170 : 130,
      easing: show ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [basket.searchQuery, suggestionsAnim]);

  const suggestionsAnimatedStyle = useMemo(
    () => ({
      opacity: suggestionsAnim,
      transform: [
        {
          translateY: suggestionsAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [-6, 0],
          }),
        },
        {
          scaleY: suggestionsAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.96, 1],
          }),
        },
      ],
    }),
    [suggestionsAnim],
  );

  const searchModuleAnimatedStyle = useMemo(
    () => ({
      opacity: searchCardAnim,
      transform: [
        {
          scale: searchFocusAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.01],
          }),
        },
      ],
      shadowOpacity: searchFocusAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.06, 0.12],
      }),
    }),
    [searchCardAnim, searchFocusAnim],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('home');
  }, [navigation]);

  const goToCart = useCallback(() => {
    const keys = basket.hasManualSelection ? basket.selectedKeys : basket.defaultKeys;
    const items = basket.comparisonItems.filter((item) => keys.includes(item.comparisonKey));
    navigation.navigate('smart-basket-cart', {
      items: items.map((item) => ({
        comparisonKey: item.comparisonKey,
        productId: item.productId,
        productName: item.productName,
        productImage: item.productImage,
        category: item.category,
        storeId: item.bestOffer.storeId,
        storeName: item.bestOffer.storeName,
        price: item.bestOffer.effectivePrice,
      })),
    });
  }, [basket.comparisonItems, basket.defaultKeys, basket.hasManualSelection, basket.selectedKeys, navigation]);

  const cartCount = useMemo(
    () =>
      (basket.hasManualSelection ? basket.selectedKeys : basket.defaultKeys).filter((key) =>
        basket.comparisonItems.some((item) => item.comparisonKey === key),
      ).length,
    [basket.comparisonItems, basket.defaultKeys, basket.hasManualSelection, basket.selectedKeys],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        topToMiddleBg: { position: 'absolute', top: 0, left: 0 },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(120),
        },
        headerBlock: {
          paddingHorizontal: u(L.contentPadX),
          paddingTop: insets.top + u(16),
        },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(20),
        },
        backButton: {
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: L.backButtonBorder,
        },
        headerActions: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(10),
        },
        cartButton: {
          backgroundColor: 'rgba(255,255,255,0.8)',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: '#ffffff',
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textTransform: 'capitalize',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          opacity: L.subtitleOpacity,
          marginTop: u(4),
          marginBottom: u(16),
        },
        searchWrap: {
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: u(46),
          borderRadius: u(14),
          borderWidth: 1.5,
          borderColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
          paddingHorizontal: u(12),
          gap: u(8),
        },
        searchWrapFocused: {
          borderColor: '#fe5200',
        },
        searchInput: {
          flex: 1,
          color: '#0F172A',
          fontSize: u(14),
          fontFamily: FIGMA_FONT.medium,
          paddingVertical: u(10),
        },
        popularRow: { marginTop: u(10) },
        popularChipRow: { paddingRight: u(2) },
        popularChip: {
          borderWidth: 1,
          borderColor: L.popularChipBorder,
          borderRadius: L.popularChipRadius,
          paddingHorizontal: u(12),
          paddingVertical: u(8),
          backgroundColor: L.popularChipBg,
          marginRight: u(L.popularChipGap),
        },
        popularChipAccent: {
          borderColor: '#fe5200',
          backgroundColor: '#fff5ee',
        },
        popularChipActive: {
          backgroundColor: L.popularChipActiveBg,
          borderColor: L.popularChipActiveBg,
        },
        popularChipText: {
          color: L.popularChipText,
          fontSize: u(L.popularChipSize),
          fontFamily: FIGMA_FONT.semibold,
        },
        popularChipTextAccent: { color: '#fe5200' },
        popularChipTextActive: { color: L.popularChipActiveText },
        searchModuleCard: {
          marginTop: u(4),
          marginBottom: u(12),
          borderRadius: u(16),
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          paddingHorizontal: u(12),
          paddingTop: u(12),
          paddingBottom: u(10),
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 4 } as const,
          shadowOpacity: 0.06,
          shadowRadius: 10,
          elevation: 2,
        },
        suggestBox: {
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          borderRadius: u(16),
          marginBottom: u(12),
          overflow: 'hidden',
        },
        loadingState: {
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: u(14),
          paddingVertical: u(12),
          gap: u(10),
        },
        dropdownRow: {
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: u(10),
          paddingHorizontal: u(16),
        },
        productImageSmall: {
          width: u(36),
          height: u(36),
          borderRadius: u(8),
          marginRight: u(14),
          borderWidth: 1,
          borderColor: '#E2E8F0',
        },
        dropdownRowContent: { flex: 1, gap: u(2) },
        dropdownRowTitle: {
          fontSize: u(15),
          fontFamily: FIGMA_FONT.semibold,
          color: '#1E293B',
        },
        metaBadge: {
          backgroundColor: '#F1F5F9',
          paddingHorizontal: u(6),
          paddingVertical: u(2),
          borderRadius: u(6),
          alignSelf: 'flex-start',
          marginTop: u(2),
        },
        metaText: { fontSize: u(10), fontFamily: FIGMA_FONT.semibold, color: '#64748B' },
        suggestEmptyRow: { padding: u(40), alignItems: 'center', justifyContent: 'center' },
        suggestEmptyTitle: {
          fontSize: u(16),
          fontFamily: FIGMA_FONT.semibold,
          color: '#1E293B',
          marginTop: u(12),
        },
        suggestEmptyText: {
          textAlign: 'center',
          color: '#94A3B8',
          fontSize: u(13),
          lineHeight: u(20),
          paddingHorizontal: u(20),
          marginTop: u(8),
        },
        singleStoreCard: {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#FFFFFF',
          borderRadius: u(16),
          marginBottom: u(12),
          padding: u(16),
          gap: u(14),
          borderWidth: 1,
          borderColor: '#E2E8F0',
        },
        singleStoreTextCol: { flex: 1, minWidth: 0, gap: u(3) },
        singleStoreProduct: {
          color: '#0F172A',
          fontSize: u(15),
          fontFamily: FIGMA_FONT.semibold,
        },
        singleStoreLabel: { color: '#64748B', fontSize: u(13), fontFamily: FIGMA_FONT.regular },
        singleStoreName: { color: '#fe5200', fontFamily: FIGMA_FONT.semibold },
        singleStorePrice: {
          color: '#fe5200',
          fontSize: u(15),
          fontFamily: FIGMA_FONT.semibold,
          marginTop: u(2),
        },
        noPriceTag: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(4),
          marginTop: u(4),
        },
        noPriceTagText: { color: '#94A3B8', fontSize: u(12), fontFamily: FIGMA_FONT.medium },
        visitStoreBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(5),
          backgroundColor: '#fe5200',
          borderRadius: u(10),
          paddingHorizontal: u(12),
          paddingVertical: u(8),
        },
        visitStoreBtnText: { color: '#FFFFFF', fontSize: u(13), fontFamily: FIGMA_FONT.semibold },
        notFoundStrip: {
          minHeight: u(40),
          borderRadius: u(10),
          paddingHorizontal: u(12),
          marginBottom: u(10),
          backgroundColor: '#FEF2F2',
          borderWidth: 1,
          borderColor: '#FECACA',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: u(10),
        },
        notFoundStripText: { flex: 1, color: '#B91C1C', fontSize: u(12), fontFamily: FIGMA_FONT.semibold },
        loadingCard: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(10),
          backgroundColor: '#FFFFFF',
          borderRadius: u(14),
          padding: u(18),
          marginBottom: u(12),
          borderWidth: 1,
          borderColor: '#ffe6d5',
        },
        loadingCardText: { color: '#fe5200', fontSize: u(14), fontFamily: FIGMA_FONT.semibold },
        emptyCard: {
          backgroundColor: '#FFFFFF',
          borderRadius: u(16),
          padding: u(22),
          alignItems: 'center',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          marginBottom: u(12),
        },
        emptyIconRing: {
          width: u(56),
          height: u(56),
          borderRadius: u(18),
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: u(12),
          backgroundColor: '#fff5ee',
        },
        emptyTitle: { color: '#0F172A', fontSize: u(17), fontFamily: FIGMA_FONT.semibold },
        emptyText: {
          marginTop: u(8),
          color: '#64748B',
          fontSize: u(14),
          fontFamily: FIGMA_FONT.regular,
          textAlign: 'center',
          lineHeight: u(21),
        },
        filterRow: {
          paddingBottom: u(14),
          gap: u(8),
          flexDirection: 'row',
          alignItems: 'center',
        },
        filterChip: {
          borderWidth: 1,
          borderColor: '#E2E8F0',
          borderRadius: 999,
          paddingHorizontal: u(14),
          paddingVertical: u(8),
          backgroundColor: '#FFFFFF',
          marginRight: u(8),
        },
        filterChipActive: { backgroundColor: '#fe5200', borderColor: '#fe5200' },
        filterChipText: { color: '#475569', fontSize: u(13), fontFamily: FIGMA_FONT.semibold },
        filterChipTextActive: { color: '#FFFFFF' },
        ctaFooter: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: u(L.contentPadX),
          paddingTop: u(12),
          paddingBottom: insets.bottom + u(12),
          backgroundColor: 'rgba(255,255,255,0.95)',
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: '#FFE6D5',
        },
        ctaButton: {
          height: u(L.cartCtaHeight),
          backgroundColor: L.cartCtaBg,
          borderRadius: u(L.cartCtaRadius),
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: u(8),
        },
        ctaButtonText: { color: '#ffffff', fontSize: u(16), fontFamily: FIGMA_FONT.semibold, letterSpacing: 0.4 },
        ctaButtonCount: {
          color: '#fe5200',
          fontSize: u(12),
          fontFamily: FIGMA_FONT.semibold,
          backgroundColor: '#ffffff',
          borderRadius: 999,
          minWidth: u(20),
          height: u(20),
          paddingHorizontal: u(6),
          textAlign: 'center',
          lineHeight: u(20),
        },
      }),
    [insets.bottom, insets.top, L.cartCtaBg, L.cartCtaHeight, L.cartCtaRadius, L.contentPadX, L.titleColor, L.titleLineHeight, L.titleSize, L.subtitleColor, L.subtitleLineHeight, L.subtitleSize, L.subtitleOpacity, L.backButtonBorder, sx, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        {/* Figma top-to-middle orange wash. Lazy import the SVG to avoid breaking tree-shake. */}
        {React.createElement(
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          require('../../../assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg').default,
          {
            width: screenWidth,
            height: u(L.headerGradientHeight),
            preserveAspectRatio: 'none',
            style: styles.topToMiddleBg,
          },
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={[
                styles.backButton,
                { width: u(L.backButtonSize), height: u(L.backButtonSize), borderRadius: u(L.backButtonRadius) },
              ]}
            >
              <BackArrowIcon width={u(8)} height={u(13)} />
            </Pressable>

            <View style={styles.headerActions}>
              <HomeCoinBadge sx={sx} amount={L.coinAmount} />
              <Pressable
                onPress={goToCart}
                style={[
                  styles.cartButton,
                  { width: u(L.headerActionSize), height: u(L.headerActionSize), borderRadius: u(L.headerActionRadius) },
                ]}
                accessibilityRole="button"
                accessibilityLabel={cartCount ? `View cart, ${cartCount} items` : 'View cart'}
              >
                <BasketIcon width={u(18)} height={u(18)} color="#fe5200" />
                {cartCount > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: u(-3),
                      right: u(-3),
                      minWidth: u(18),
                      height: u(18),
                      borderRadius: u(9),
                      backgroundColor: '#fe5200',
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: u(4),
                      borderWidth: 1.5,
                      borderColor: '#ffffff',
                    }}
                  >
                    <Text
                      style={{
                        color: '#ffffff',
                        fontSize: u(10),
                        fontFamily: FIGMA_FONT.semibold,
                      }}
                    >
                      {cartCount > 99 ? '99+' : String(cartCount)}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
          </View>

          <Text style={styles.title}>{SMART_BASKET_COPY.title}</Text>
          <Text style={styles.subtitle}>{SMART_BASKET_COPY.subtitleBestPrice}</Text>

          <FyngoSearchBar
            u={u}
            width={L.contentWidth}
            value={basket.searchQuery}
            onChangeText={basket.setSearchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            placeholder={SMART_BASKET_COPY.searchPlaceholder}
            onScannerPress={() => navigation.navigate('scan')}
            marginBottom={u(12)}
          />
        </View>

        <View style={{ paddingHorizontal: u(L.contentPadX) }}>
          <Animated.View style={[styles.searchModuleCard, searchModuleAnimatedStyle]}>
            <View style={styles.popularRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.popularChipRow}
              >
                {POPULAR_SEARCH_KEYWORDS.map((keyword, idx) => (
                  <TouchableOpacity
                    key={keyword}
                    onPress={() => basket.setSearchQuery(keyword)}
                    activeOpacity={0.82}
                    style={[
                      styles.popularChip,
                      idx === 0 && styles.popularChipAccent,
                      basket.searchQuery.trim().toLowerCase() === keyword.toLowerCase() && styles.popularChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.popularChipText,
                        idx === 0 && styles.popularChipTextAccent,
                        basket.searchQuery.trim().toLowerCase() === keyword.toLowerCase() && styles.popularChipTextActive,
                      ]}
                    >
                      {keyword}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </Animated.View>

          {basket.searchQuery.trim().length >= 1 ? (
            <Animated.View style={[styles.suggestBox, suggestionsAnimatedStyle]}>
              {basket.typeaheadLoading ? (
                <View style={styles.loadingState}>
                  <ActivityIndicator size="small" color="#fe5200" />
                  <Text style={styles.loadingCardText}>Searching products…</Text>
                </View>
              ) : null}

              {!basket.typeaheadLoading &&
                basket.suggestions.map((item) => (
                  <TouchableOpacity
                    key={`${item.comparisonKey}-suggest`}
                    style={styles.dropdownRow}
                    onPress={() => basket.selectSuggestionAndCompare(item)}
                    activeOpacity={0.82}
                  >
                    {item.image ? (
                      <Image
                        source={{ uri: resolveImageUrl(item.image) }}
                        style={styles.productImageSmall}
                        resizeMode="cover"
                      />
                    ) : (
                      <View
                        style={[
                          styles.productImageSmall,
                          { backgroundColor: '#fff5ee', alignItems: 'center', justifyContent: 'center' },
                        ]}
                      >
                        <Package size={18} color="#fe5200" />
                      </View>
                    )}
                    <View style={styles.dropdownRowContent}>
                      <Text style={styles.dropdownRowTitle}>{item.productName}</Text>
                      <View style={styles.dropdownRowContent}>
                        <View style={styles.metaBadge}>
                          <Text style={styles.metaText}>{item.category || 'Product'}</Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}

              {!basket.typeaheadLoading && basket.suggestions.length === 0 ? (
                <View style={styles.suggestEmptyRow}>
                  <Text style={styles.suggestEmptyTitle}>No matches found</Text>
                  <Text style={styles.suggestEmptyText}>
                    Try checking for typos or using different keywords.
                  </Text>
                </View>
              ) : null}
            </Animated.View>
          ) : null}

          {basket.compareOutcome?.kind === 'single' ? (
            <View style={styles.singleStoreCard}>
              <View
                style={{
                  width: u(44),
                  height: u(44),
                  borderRadius: u(14),
                  backgroundColor: '#F8FAFC',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                }}
              >
                <MapPin size={20} color="#fe5200" strokeWidth={2.1} />
              </View>
              <View style={styles.singleStoreTextCol}>
                <Text style={styles.singleStoreProduct} numberOfLines={2}>
                  {basket.compareOutcome.productName}
                </Text>
                <Text style={styles.singleStoreLabel}>
                  Available at <Text style={styles.singleStoreName}>{basket.compareOutcome.storeName}</Text>
                </Text>
                {basket.compareOutcome.price != null ? (
                  <Text style={styles.singleStorePrice}>{formatMoney(basket.compareOutcome.price)}</Text>
                ) : (
                  <View style={styles.noPriceTag}>
                    <Tag size={11} color="#94A3B8" strokeWidth={2} />
                    <Text style={styles.noPriceTagText}>No price listed</Text>
                  </View>
                )}
              </View>
              {basket.compareOutcome.storeId ? (
                <TouchableOpacity
                  style={styles.visitStoreBtn}
                  activeOpacity={0.82}
                  onPress={() => onOpenStore(basket.compareOutcome!.kind === 'single' ? basket.compareOutcome!.storeId : '')}
                >
                  <Store size={14} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.visitStoreBtnText}>Visit</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          {basket.compareOutcome?.kind === 'none' ? (
            <View style={styles.notFoundStrip}>
              <Text style={styles.notFoundStripText} numberOfLines={1}>
                No nearby match. Try another keyword.
              </Text>
              <X size={14} color="#DC2626" strokeWidth={2.4} />
            </View>
          ) : null}

          {basket.compareLoading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="small" color="#fe5200" />
              <Text style={styles.loadingCardText}>
                Comparing nearby prices for "{basket.compareSearchTerm}"…
              </Text>
            </View>
          ) : null}

          {!basket.loading &&
          basket.compareOutcome == null &&
          filteredComparisonItems.length === 0 &&
          basket.comparisonItems.length === 0 &&
          basket.suggestions.length === 0 &&
          basket.searchQuery.trim() === '' ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconRing}>
                <Sparkles size={26} color="#fe5200" strokeWidth={2} />
              </View>
              <Text style={styles.emptyTitle}>Search a product</Text>
              <Text style={styles.emptyText}>
                Type a product name above and tap to compare prices across nearby stores.
              </Text>
            </View>
          ) : null}

          {!basket.loading && basket.searchQuery.trim() === '' && filteredComparisonItems.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {categoryOptions.map((category) => {
                const active = category === selectedCategory;
                return (
                  <TouchableOpacity
                    key={category}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setSelectedCategory(category)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{category}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}

          {basket.loading && basket.comparisonItems.length === 0
            ? [0, 1, 2].map((i) => <SmartBasketProductCardSkeleton key={`skeleton-${i}`} u={u} sx={sx} />)
            : null}

          {!basket.loading && basket.searchQuery.trim() === ''
            ? filteredComparisonItems.map((item) => {
                const expanded = expandedKey === item.comparisonKey;
                const isFav = basket.selectedKeys.includes(item.comparisonKey);
                return (
                  <SmartBasketProductCard
                    key={item.comparisonKey}
                    u={u}
                    sx={sx}
                    item={item}
                    expanded={expanded}
                    inCart={isFav}
                    onToggleExpand={() => setExpandedKey((prev) => (prev === item.comparisonKey ? null : item.comparisonKey))}
                    onToggleFavorite={() => basket.toggleSaved(item.comparisonKey)}
                    onOpenStore={onOpenStore}
                  />
                );
              })
            : null}
        </View>
      </ScrollView>

      <View style={styles.ctaFooter}>
        <Pressable
          onPress={goToCart}
          accessibilityRole="button"
          accessibilityLabel="View cart"
          style={({ pressed }) => [
            styles.ctaButton,
            L.cartCtaShadow,
            { opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={styles.ctaButtonText}>View Cart</Text>
          {cartCount > 0 ? (
            <Text style={styles.ctaButtonCount}>{cartCount}</Text>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}
