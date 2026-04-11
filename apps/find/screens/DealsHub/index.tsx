import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Animated, Platform, Text, TouchableOpacity, View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShoppingBasket, Sparkles, Store } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { Header } from "../../components/Header";
import { locationService } from "../../services";
import { DealDetailModal } from "./DealDetailModal";
import { ForYouTab } from "./ForYouTab";
import { SmartBasketSheet } from "./SmartBasketSheet";
import { StoreDealsTab } from "./StoreDealsTab";
import { styles } from "./styles";

type DealsHubTab = "store" | "foryou";

/** Space reserved for the custom glass bottom tab bar (see BottomBar/styles). */
const MAIN_TAB_BAR_OFFSET = Platform.OS === "ios" ? 96 : 92;
const SEGMENT_BAR_HEIGHT = 58;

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
  const basketScale = useState(new Animated.Value(1))[0];
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({
    lat: route.params?.lat,
    lng: route.params?.lng,
  });
  const [locationSubtitle, setLocationSubtitle] = useState<string>(
    route.params?.locationName || "Nearby deals and personalized offers"
  );

  const bottomChrome = MAIN_TAB_BAR_OFFSET + SEGMENT_BAR_HEIGHT + Math.max(insets.bottom, 8);

  useEffect(() => {
    if (typeof route.params?.lat === "number" && typeof route.params?.lng === "number") {
      setCoords({ lat: route.params.lat, lng: route.params.lng });
      if (route.params?.locationName) {
        setLocationSubtitle(route.params.locationName);
      }
      return;
    }

    const current = locationService.getCurrentLocation();
    if (current) {
      setCoords({ lat: current.lat, lng: current.lng });
      setLocationSubtitle(current.label || current.address || "Current location");
    }

    const unsubscribe = locationService.subscribe((addr) => {
      if (!addr) return;
      setCoords({ lat: addr.lat, lng: addr.lng });
      setLocationSubtitle(addr.label || addr.address || "Current location");
    });

    return unsubscribe;
  }, [route.params]);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(basketScale, {
        toValue: 1.06,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.spring(basketScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 16,
        bounciness: 8,
      }),
    ]).start();
  }, [basketItems.length, basketScale]);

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

  const fabBottom = MAIN_TAB_BAR_OFFSET + SEGMENT_BAR_HEIGHT + 12;

  return (
    <View style={styles.container}>
      <Header title="Deals Hub" icon={Sparkles} subtitle={locationSubtitle} />

      <View style={styles.mainColumn}>
        <View style={[styles.tabBody, { paddingBottom: bottomChrome }]}>
          {activeTab === "store" ? (
            <StoreDealsTab
              lat={coords.lat}
              lng={coords.lng}
              basketItems={basketItems}
              onOpenDetail={openDetail}
              onAddToBasket={addToBasket}
            />
          ) : (
            <ForYouTab
              lat={coords.lat}
              lng={coords.lng}
              basketItems={basketItems}
              onOpenDetail={openDetail}
              onAddToBasket={addToBasket}
            />
          )}
        </View>
      </View>

      <View
        style={[
          styles.bottomSegmentWrap,
          {
            bottom: MAIN_TAB_BAR_OFFSET,
            paddingBottom: Math.max(insets.bottom, 10),
          },
        ]}
        accessibilityRole="tablist"
      >
        <View style={styles.bottomSegmentInner}>
          <TouchableOpacity
            style={[styles.bottomTabButton, activeTab === "store" && styles.bottomTabButtonActive]}
            onPress={() => setActiveTab("store")}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "store" }}
          >
            <Store size={18} color={activeTab === "store" ? "#FFFFFF" : "#64748B"} strokeWidth={2.2} />
            <Text style={[styles.bottomTabLabel, activeTab === "store" && styles.bottomTabLabelActive]}>Store Deals</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.bottomTabButton, activeTab === "foryou" && styles.bottomTabButtonActive]}
            onPress={() => setActiveTab("foryou")}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "foryou" }}
          >
            <Sparkles size={18} color={activeTab === "foryou" ? "#FFFFFF" : "#64748B"} strokeWidth={2.2} />
            <Text style={[styles.bottomTabLabel, activeTab === "foryou" && styles.bottomTabLabelActive]}>For You</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Animated.View
        style={[styles.floatingBasketWrap, { bottom: fabBottom, transform: [{ scale: basketScale }] }]}
      >
        <TouchableOpacity style={styles.floatingBasketButton} onPress={() => setBasketVisible(true)} activeOpacity={0.92}>
          <ShoppingBasket size={20} color="#FFFFFF" strokeWidth={2.2} />
          <Text style={styles.floatingBasketLabel}>Basket</Text>
          {basketItems.length > 0 ? (
            <View style={styles.floatingBasketBadge}>
              <Text style={styles.floatingBasketBadgeText}>{basketItems.length}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </Animated.View>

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
        onRemoveItem={removeFromBasket}
        onOpenDetail={openDetail}
        onOpenStore={(storeId) => navigation.navigate("station-profile", { stationId: storeId })}
      />
    </View>
  );
}
