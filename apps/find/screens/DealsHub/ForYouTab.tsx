import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";

import { useFigmaScale } from "../../hooks/useFigmaScale";
import { ProductCardCarousel } from "../../components/product/ProductCardCarousel";
import { FyngoEmptyState } from "../../components/common/FyngoEmptyState";
import { dealsHubService } from "../../services";

import { dealCardToProductCardData } from "./dealCardAdapter";
import { DealsBannerCarousel, DealsSectionHeader } from "./dealsFyngoUi";
import { DEALS_BANNERS, DEALS_LAYOUT } from "./dealsScreenFyngoAssets";

type ForYouTabProps = {
  lat?: number;
  lng?: number;
  onOpenStore: (storeId: string) => void;
};

type SectionConfig = {
  key: string;
  title: string;
  titleBold: string;
  actionLabel?: string;
  items: IDealCard[];
};

const SCREEN_PAD_X = 16;

function forYouSectionConfig(basedOnPurchases: IDealCard[], favoriteStores: IDealCard[]): SectionConfig[] {
  const out: SectionConfig[] = [];
  if (basedOnPurchases.length > 0) {
    out.push({
      key: "based",
      title: "Based on your",
      titleBold: "purchases",
      actionLabel: "View All",
      items: basedOnPurchases,
    });
  }
  if (favoriteStores.length > 0) {
    out.push({
      key: "stores",
      title: "New at your",
      titleBold: "favorite stores",
      actionLabel: "View All",
      items: favoriteStores,
    });
  }
  return out;
}

export function ForYouTab({ lat, lng, onOpenStore }: ForYouTabProps) {
  const navigation = useNavigation<any>();
  const { sx, u } = useFigmaScale();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sections, setSections] = useState<SectionConfig[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (typeof lat !== "number" || typeof lng !== "number") {
      setSections([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const response = await dealsHubService.getPersonalized({ lat, lng });
      const basedOnPurchases = response.sections?.basedOnPurchases || [];
      const favoriteStores = response.sections?.favoriteStores || [];
      setSections(forYouSectionConfig(basedOnPurchases, favoriteStores));
    } catch (error) {
      console.warn("[DealsHub] personalized error:", error);
      setSections([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);

  const handleItemPress = useCallback(
    (item: { id: string; storeId?: string }) => {
      if (item.storeId) onOpenStore(item.storeId);
    },
    [onOpenStore]
  );

  const handleToggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: "transparent" },
        content: { paddingBottom: u(160), paddingTop: u(4) },
        loadingWrap: {
          flex: 1,
          minHeight: u(360),
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: u(SCREEN_PAD_X),
        },
        emptyWrap: {
          paddingHorizontal: u(SCREEN_PAD_X),
          paddingVertical: u(40),
          minHeight: u(360),
          alignItems: "center",
          justifyContent: "center",
        },
      }),
    [u]
  );

  // Loading state
  if (loading) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#fe5200" />
        </View>
      </ScrollView>
    );
  }

  // Empty state (no sections at all)
  if (sections.length === 0) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#fe5200"]}
            tintColor="#fe5200"
          />
        }
      >
        <View style={styles.emptyWrap}>
          <FyngoEmptyState
            u={u}
            title="Recommendations improve as you shop"
            description='Scan receipt to unlock personalized picks'
          />
        </View>
      </ScrollView>
    );
  }

  // Normal state — render section(s) with banners in between
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#fe5200"]}
          tintColor="#fe5200"
        />
      }
    >
      {sections.map((section, sectionIndex) => {
        const productCards = section.items.map((item) =>
          dealCardToProductCardData(
            item,
            favorites.has(`${String(item.storeId)}:${String(item.productId)}`),
          ),
        );

        return (
          <View
            key={section.key}
            style={{
              paddingHorizontal: u(SCREEN_PAD_X),
              marginBottom: u(DEALS_LAYOUT.sectionGap),
            }}
          >
            <DealsSectionHeader
              sx={sx}
              u={u}
              title={section.title}
              titleBold={section.titleBold}
              actionLabel={section.actionLabel}
              onActionPress={() => navigation.navigate("top-deals-list")}
            />
            <ProductCardCarousel
              sx={sx}
              u={u}
              items={productCards}
              paddingLeft={0}
              paddingRight={0}
              paddingBottom={0}
              marginBottom={0}
              onItemPress={handleItemPress}
              onToggleFavorite={handleToggleFavorite}
            />
          </View>
        );
      })}

      <DealsBannerCarousel u={u} sx={sx} banners={DEALS_BANNERS} padX={SCREEN_PAD_X} />
    </ScrollView>
  );
}
