import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScanSearch, Sparkles, Store } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { Header } from "../../components/Header";
import { styles as headerStyles } from "../../components/Header/styles";
import { locationService } from "../../services";
import { hydrateUserLocation } from "../../services/locationHydration";
import { DealDetailModal } from "./DealDetailModal";
import { ForYouTab } from "./ForYouTab";
import { SmartBasketSheet } from "./SmartBasketSheet";
import { StoreDealsTab } from "./StoreDealsTab";
import { DH } from "./dealsHubTheme";
import { styles } from "./styles";

type DealsHubTab = "store" | "foryou";

/** Space reserved for the custom glass bottom tab bar (see BottomBar/styles). */
const MAIN_TAB_BAR_OFFSET = Platform.OS === "ios" ? 96 : 92;
const SEGMENT_BAR_HEIGHT = 62;

function itemKey(item: IDealCard): string {
  return `${item.source || "deal"}:${String(item.couponId || item.productId)}:${String(item.storeId)}`;
}

export default function DealsHubScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<DealsHubTab>("store");
  const [detailItem, setDetailItem] = useState<IDealCard | null>(null);
  const [basketVisible, setBasketVisible] = useState(false);
  const [basketItems, setBasketItems] = useState<IDealCard[]>([]);
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({
    lat: route.params?.lat,
    lng: route.params?.lng,
  });
  const bottomChrome = MAIN_TAB_BAR_OFFSET + SEGMENT_BAR_HEIGHT + Math.max(insets.bottom, 8);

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
      setBasketVisible(false);
      navigation.navigate("station-profile", { stationId: item.storeId });
    },
    [closeDetail, navigation]
  );

  const openForYouStore = useCallback(
    (storeId: string) => {
      setBasketVisible(false);
      navigation.navigate("station-profile", { stationId: storeId });
    },
    [navigation]
  );

  const basketCount = basketItems.length;

  const segmentInner = (
    <View style={styles.bottomSegmentInner}>
      <TouchableOpacity
        style={[styles.bottomTabButton, activeTab === "store" && styles.bottomTabButtonActive]}
        onPress={() => setActiveTab("store")}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === "store" }}
      >
        <Store size={18} color={activeTab === "store" ? "#FFFFFF" : DH.textMuted} strokeWidth={2} />
        <Text style={[styles.bottomTabLabel, activeTab === "store" && styles.bottomTabLabelActive]}>Store Deals</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.bottomTabButton, activeTab === "foryou" && styles.bottomTabButtonActive]}
        onPress={() => setActiveTab("foryou")}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === "foryou" }}
      >
        <Sparkles size={18} color={activeTab === "foryou" ? "#FFFFFF" : DH.textMuted} strokeWidth={2} />
        <Text style={[styles.bottomTabLabel, activeTab === "foryou" && styles.bottomTabLabelActive]}>For You</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <LinearGradient
      colors={[DH.surface, DH.surface2, "#ECECEA"]}
      locations={[0, 0.45, 1]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={styles.gradientRoot}
    >
    <View style={styles.container}>
      <Header
        title="Deals"
        subtitle={activeTab === "store" ? "Nearby stores" : "Picked for you"}
        onBackPress={() => {
          try {
            navigation.navigate("home");
          } catch {
            navigation.goBack();
          }
        }}
        rightElement={
          <TouchableOpacity
            style={[headerStyles.backBtn, { position: "relative" }]}
            onPress={() => setBasketVisible(true)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={basketCount ? `Compare prices, ${basketCount} items` : "Compare prices"}
          >
            <ScanSearch size={22} color="#FFFFFF" strokeWidth={2} />
            {basketCount > 0 ? (
              <View style={styles.headerBasketBadge}>
                <Text style={styles.headerBasketBadgeText}>
                  {basketCount > 99 ? "99+" : String(basketCount)}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        }
      />

      <View style={styles.mainColumn}>
        <View style={[styles.tabBody, { paddingBottom: bottomChrome }]}>
          <View style={{ flex: 1, display: activeTab === "store" ? "flex" : "none" }}>
            <StoreDealsTab lat={coords.lat} lng={coords.lng} basketItems={basketItems} onAddToBasket={addToBasket} />
          </View>
          <View style={{ flex: 1, display: activeTab === "foryou" ? "flex" : "none" }}>
            <ForYouTab lat={coords.lat} lng={coords.lng} onOpenStore={openForYouStore} />
          </View>
        </View>
      </View>

      <View
        style={[styles.bottomSegmentPosition, { bottom: MAIN_TAB_BAR_OFFSET, paddingBottom: Math.max(insets.bottom, 12) }]}
        accessibilityRole="tablist"
      >
        {Platform.OS === "ios" ? (
          <BlurView intensity={80} tint="light" style={styles.bottomSegmentBlur}>
            {segmentInner}
          </BlurView>
        ) : (
          <View style={styles.bottomSegmentSolid}>{segmentInner}</View>
        )}
      </View>

      <DealDetailModal
        visible={!!detailItem}
        item={detailItem}
        inBasket={detailItem ? basketKeys.has(itemKey(detailItem)) : false}
        onClose={closeDetail}
        onGoToStore={goToStore}
        onAddToBasket={addToBasket}
      />

      <SmartBasketSheet
        visible={basketVisible}
        lat={coords.lat}
        lng={coords.lng}
        addedItems={basketItems}
        onClose={() => setBasketVisible(false)}
        onOpenStore={(storeId) => navigation.navigate("station-profile", { stationId: storeId })}
      />
    </View>
    </LinearGradient>
  );
}
