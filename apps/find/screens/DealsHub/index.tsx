/**
 * Deals (Find app) — Fyngo UI pixel-perfect rebuild.
 *
 * Source of truth for visuals: `apps/fingo-ui/screens/Deals/DealsMain/index.tsx`
 * (Figma 527:1774). Source of truth for behavior: existing /deals-hub endpoints
 * + navigation routes — preserved from the previous green DealsHub implementation.
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import BackArrowIcon from "../../assets/icons/auth/sign-in/icon-back-arrow.svg";
import TopToMiddleBg from "../../assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { locationService } from "../../services";
import { hydrateUserLocation } from "../../services/locationHydration";
import { useFigmaScale } from "../../hooks/useFigmaScale";
import { FIGMA_FONT } from "../../theme/fonts";
import { FIGMA_COLORS } from "../../theme/figmaTheme";
import { FyngoSearchBar } from "../../components/search/FyngoSearchBar";
import { AuthCardBackground } from "../../screens/Auth/authFigmaUi";
import { HomeCoinBadge } from "../../screens/Dashboard/figma/homeFigmaUi";

import { DealDetailModal } from "./DealDetailModal";
import { ForYouTab } from "./ForYouTab";
import { StoreDealsTab } from "./StoreDealsTab";
import BasketIcon from "../../assets/icons/deals/basket-icon.svg";
import { DEALS_COPY, DEALS_LAYOUT } from "./dealsScreenFyngoAssets";
import { DealsSectionHeader, DealsTabSwitcher } from "./dealsFyngoUi";
import { useDealsHubBanners } from "./useDealsHubBanners";

type DealsHubTab = "store" | "forYou";

function itemKey(item: IDealCard): string {
  return `${item.source || "deal"}:${String(item.couponId || item.productId)}:${String(item.storeId)}`;
}

/** Space reserved for the custom glass bottom tab bar (see BottomBar/styles). */
const MAIN_TAB_BAR_OFFSET = Platform.OS === "ios" ? 96 : 92;

export default function DealsHubScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale();

  const [activeTab, setActiveTab] = useState<DealsHubTab>("store");
  const [storedSearchQuery, setStoredSearchQuery] = useState("");
  const [forYouSearchQuery, setForYouSearchQuery] = useState("");
  const [detailItem, setDetailItem] = useState<IDealCard | null>(null);
  const [basketItems, setBasketItems] = useState<IDealCard[]>([]);
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({
    lat: route.params?.lat,
    lng: route.params?.lng,
  });

  useEffect(() => {
    if (typeof route.params?.lat === "number" && typeof route.params?.lng === "number") {
      setCoords({ lat: route.params.lat, lng: route.params.lng });
      return;
    }

    let cancelled = false;

    const syncFromService = () => {
      const current = locationService.getCurrentLocation();
      if (current) {
        setCoords({ lat: current.lat, lng: current.lng });
      }
    };

    syncFromService();

    void (async () => {
      if (locationService.getCurrentLocation()) return;
      await hydrateUserLocation({ requestPermission: false });
      if (!cancelled) syncFromService();
    })();

    const unsubscribe = locationService.subscribe((addr) => {
      if (!addr) return;
      setCoords({ lat: addr.lat, lng: addr.lng });
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [route.params]);

  const basketKeys = useMemo(() => new Set(basketItems.map((item) => itemKey(item))), [basketItems]);

  /**
   * Store-special-deal banners + the user's favorited store IDs.
   * The same banners that appear on the Home screen carousel are reused
   * here, with the For You variant filtered to the user's favorites.
   */
  const bannerCoords = useMemo(
    () =>
      typeof coords.lat === "number" && typeof coords.lng === "number"
        ? { lat: coords.lat, lng: coords.lng }
        : coords,
    [coords.lat, coords.lng],
  );

  const { banners, forYouBanners, loading: bannersLoading } = useDealsHubBanners({ coords: bannerCoords });

  const addToBasket = useCallback((item: IDealCard) => {
    setBasketItems((prev) => {
      const key = itemKey(item);
      if (prev.some((existing) => itemKey(existing) === key)) {
        return prev;
      }
      return [...prev, item];
    });
  }, []);

  const removeFromBasket = useCallback((item: IDealCard) => {
    setBasketItems((prev) => prev.filter((existing) => itemKey(existing) !== itemKey(item)));
  }, []);

  const openDetail = useCallback((item: IDealCard) => {
    setDetailItem(item);
  }, []);

  const closeDetail = useCallback(() => {
    setDetailItem(null);
  }, []);

  const goToStore = useCallback(
    (item: IDealCard) => {
      closeDetail();
      navigation.navigate("station-profile", { stationId: item.storeId });
    },
    [closeDetail, navigation]
  );

  const openForYouStore = useCallback(
    (storeId: string) => {
      navigation.navigate("station-profile", { stationId: storeId });
    },
    [navigation]
  );

  const openSmartBasket = useCallback(() => {
    navigation.navigate("smart-basket");
  }, [navigation]);

  const handleBack = useCallback(() => {
    navigation.navigate("home");
  }, [navigation]);

  const basketCount = basketItems.length;
  const padX = DEALS_LAYOUT.contentPadX;
  const tabWidth = DEALS_LAYOUT.contentWidth;
  const headerScrollY = useRef(new Animated.Value(0)).current;
  const storeScrollOffset = useRef(0);
  const forYouScrollOffset = useRef(0);
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const collapseHeight = u(DEALS_LAYOUT.titleSize + 4 + 24 + 16);

  const handleStoreScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      storeScrollOffset.current = event.nativeEvent.contentOffset.y;
      if (activeTabRef.current === "store") {
        headerScrollY.setValue(storeScrollOffset.current);
      }
    },
    [headerScrollY],
  );

  const handleForYouScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      forYouScrollOffset.current = event.nativeEvent.contentOffset.y;
      if (activeTabRef.current === "forYou") {
        headerScrollY.setValue(forYouScrollOffset.current);
      }
    },
    [headerScrollY],
  );

  const handleTabChange = useCallback(
    (next: DealsHubTab) => {
      activeTabRef.current = next;
      setActiveTab(next);
      const y = next === "store" ? storeScrollOffset.current : forYouScrollOffset.current;
      headerScrollY.setValue(y);
    },
    [headerScrollY],
  );

  useLayoutEffect(() => {
    activeTabRef.current = activeTab;
    const y =
      activeTab === "store" ? storeScrollOffset.current : forYouScrollOffset.current;
    headerScrollY.setValue(y);
  }, [activeTab, headerScrollY]);

  const titleBlockTranslateY = headerScrollY.interpolate({
    inputRange: [0, collapseHeight],
    outputRange: [0, -collapseHeight],
    extrapolate: "clamp",
  });
  const titleBlockOpacity = headerScrollY.interpolate({
    inputRange: [0, collapseHeight * 0.55, collapseHeight],
    outputRange: [1, 0.35, 0],
    extrapolate: "clamp",
  });
  const titleBlockHeight = headerScrollY.interpolate({
    inputRange: [0, collapseHeight],
    outputRange: [collapseHeight, 0],
    extrapolate: "clamp",
  });
  const titleBlockMarginBottom = headerScrollY.interpolate({
    inputRange: [0, collapseHeight],
    outputRange: [u(16), 0],
    extrapolate: "clamp",
  });

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        topToMiddleBg: { position: "absolute", top: 0, left: 0 },
        body: { flex: 1 },
        stickyHeader: {
          zIndex: 2,
          backgroundColor: "transparent",
        },
        tabPane: {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        },
        tabPaneHidden: {
          opacity: 0,
          zIndex: 0,
        },
        tabPaneActive: {
          opacity: 1,
          zIndex: 1,
        },
        headerBlock: {
          paddingHorizontal: u(padX),
          paddingTop: insets.top + u(16),
          position: "relative",
          zIndex: 1,
        },
        topRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: u(20),
        },
        headerActions: {
          flexDirection: "row",
          alignItems: "center",
          gap: u(10),
        },
        backButton: {
          backgroundColor: "#ffffff",
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1,
          borderColor: "#ffe6d5",
        },
        cartButton: {
          backgroundColor: "rgba(255,255,255,0.8)",
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1,
          borderColor: "#ffffff",
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(DEALS_LAYOUT.titleSize),
          lineHeight: u(35),
          color: DEALS_LAYOUT.titleColor,
          textTransform: "capitalize",
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(DEALS_LAYOUT.subtitleSize),
          lineHeight: u(24),
          minHeight: u(24),
          color: DEALS_LAYOUT.subtitleColor,
          opacity: DEALS_LAYOUT.subtitleOpacity,
          marginTop: u(4),
        },
        tabContent: {
          // Children (banner carousel, section headers, deal card rows)
          // manage their own horizontal padding so they line up with the
          // search bar and tab switcher above. Adding padding here too
          // would double-pad the banner carousel and push the filter
          // pills and section headers 21.5px to the right of the search
          // bar.
          flex: 1,
        },
        tabBodyWrap: {
          flex: 1,
          position: "relative",
        },
        emptyState: {
          flex: 1,
          minHeight: 280,
        },
      }),
    [insets.top, padX, u]
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, { backgroundColor: "#ffffff" }]}
      >
        <TopToMiddleBg
          width={screenWidth}
          height={u(DEALS_LAYOUT.headerGradientHeight)}
          preserveAspectRatio="none"
          style={styles.topToMiddleBg}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.body}>
        <View style={styles.stickyHeader}>
          <View style={styles.headerBlock}>
            <View style={styles.topRow}>
              <Pressable
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={[
                  styles.backButton,
                  {
                    width: u(35),
                    height: u(35),
                    borderRadius: u(10),
                  },
                ]}
              >
                <BackArrowIcon width={u(8)} height={u(13)} />
              </Pressable>

              <View style={styles.headerActions}>
                <HomeCoinBadge sx={sx} amount={String(DEALS_LAYOUT.coinAmount)} />
                <Pressable
                  onPress={openSmartBasket}
                  style={[
                    styles.cartButton,
                    {
                      width: u(35),
                      height: u(35),
                      borderRadius: u(20),
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={basketCount ? `Smart basket, ${basketCount} items` : "Smart basket"}
                >
                  <BasketIcon
                    width={u(18)}
                    height={u(18)}
                    color="#fe5200"
                  />
                  {basketCount > 0 ? (
                    <View
                      style={{
                        position: "absolute",
                        top: u(-2),
                        right: u(-2),
                        minWidth: u(18),
                        height: u(18),
                        borderRadius: u(9),
                        backgroundColor: "#fe5200",
                        alignItems: "center",
                        justifyContent: "center",
                        paddingHorizontal: u(4),
                        borderWidth: 1.5,
                        borderColor: "#ffffff",
                      }}
                    >
                      <Text
                        style={{
                          color: "#ffffff",
                          fontSize: u(10),
                          fontFamily: FIGMA_FONT.semibold,
                        }}
                      >
                        {basketCount > 99 ? "99+" : String(basketCount)}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>
            </View>

            <Animated.View
              style={{
                height: titleBlockHeight,
                overflow: "hidden",
                marginBottom: titleBlockMarginBottom,
              }}
            >
              <Animated.View
                style={{
                  opacity: titleBlockOpacity,
                  transform: [{ translateY: titleBlockTranslateY }],
                }}
              >
                <Text style={styles.title}>{DEALS_COPY.title}</Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {activeTab === "store" ? DEALS_COPY.storeSubtitle : DEALS_COPY.forYouSubtitle}
                </Text>
              </Animated.View>
            </Animated.View>

            <DealsTabSwitcher
              u={u}
              sx={sx}
              activeTab={activeTab}
              onTabChange={(next) => handleTabChange(next as DealsHubTab)}
              width={tabWidth}
            />

            <FyngoSearchBar
              u={u}
              width={tabWidth}
              value={activeTab === "store" ? storedSearchQuery : forYouSearchQuery}
              onChangeText={activeTab === "store" ? setStoredSearchQuery : setForYouSearchQuery}
              hideScanner
              marginBottom={DEALS_LAYOUT.sectionMarginBottom}
              placeholder={DEALS_COPY.searchPlaceholder}
            />
          </View>
        </View>

        <View style={[styles.tabContent, styles.tabBodyWrap]}>
          <View
            style={[
              styles.tabPane,
              activeTab === "store" ? styles.tabPaneActive : styles.tabPaneHidden,
            ]}
            pointerEvents={activeTab === "store" ? "auto" : "none"}
          >
            <StoreDealsTab
              isActive={activeTab === "store"}
              lat={coords.lat}
              lng={coords.lng}
              basketItems={basketItems}
              searchQuery={storedSearchQuery}
              banners={banners}
              bannersLoading={bannersLoading}
              onAddToBasket={addToBasket}
              onOpenStore={openForYouStore}
              bottomScrollPadding={MAIN_TAB_BAR_OFFSET + insets.bottom}
              onScroll={handleStoreScroll}
            />
          </View>
          <View
            style={[
              styles.tabPane,
              activeTab === "forYou" ? styles.tabPaneActive : styles.tabPaneHidden,
            ]}
            pointerEvents={activeTab === "forYou" ? "auto" : "none"}
          >
            <ForYouTab
              isActive={activeTab === "forYou"}
              lat={coords.lat}
              lng={coords.lng}
              searchQuery={forYouSearchQuery}
              banners={forYouBanners}
              bannersLoading={bannersLoading}
              onOpenStore={openForYouStore}
              bottomScrollPadding={MAIN_TAB_BAR_OFFSET + insets.bottom}
              onScroll={handleForYouScroll}
            />
          </View>
        </View>
      </View>

      <DealDetailModal
        visible={!!detailItem}
        item={detailItem}
        inBasket={detailItem ? basketKeys.has(itemKey(detailItem)) : false}
        onClose={closeDetail}
        onGoToStore={goToStore}
        onAddToBasket={addToBasket}
      />
    </View>
  );
}

// Re-export sub-components that the previous DealsHub barrel exported.
export { DealsSectionHeader };
