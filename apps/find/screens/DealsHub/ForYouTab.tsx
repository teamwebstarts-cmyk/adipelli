import React, { useCallback, useEffect, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Sparkles, Store, TrendingUp } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";
import { StoreDealCarouselCard } from "./StoreDealCarouselCard";

/** Match Store Deals → Deals of the day grid. */
const DAY_DEALS_GRID_GAP = 10;
const DAY_DEALS_PAD = 16;

type ForYouTabProps = {
  lat?: number;
  lng?: number;
  onOpenStore: (storeId: string) => void;
};

function chunkPairs<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

function forYouGridRowKey(sectionKey: string, first: IDealCard): string {
  return `${sectionKey}:${String(first.couponId || first.productId)}:${String(first.storeId)}`;
}

type SectionConfig = {
  key: string;
  title: string;
  subtitle: string;
  icon: "sparkles" | "store" | "trending";
  items: IDealCard[];
};

function SectionIcon({ icon }: { icon: SectionConfig["icon"] }) {
  if (icon === "store") return <Store size={16} color="#166534" strokeWidth={2.2} />;
  if (icon === "trending") return <TrendingUp size={16} color="#166534" strokeWidth={2.2} />;
  return <Sparkles size={16} color="#166534" strokeWidth={2.2} />;
}

export function ForYouTab({ lat, lng, onOpenStore }: ForYouTabProps) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sections, setSections] = useState<SectionConfig[]>([]);

  const load = useCallback(async () => {
    if (typeof lat !== "number" || typeof lng !== "number") {
      setSections([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const response = await dealsHubService.getPersonalized({ lat, lng });
      const topDeals = response.deals || [];
      const nextSections: SectionConfig[] = [];

      const basedOnPurchases = response.sections?.basedOnPurchases || [];
      const favoriteStores = response.sections?.favoriteStores || [];
      const trending = response.sections?.trending || [];

      if (basedOnPurchases.length > 0) {
        nextSections.push({
          key: "based",
          title: "Based on your purchases",
          subtitle: "Picks aligned with what you buy often.",
          icon: "sparkles",
          items: basedOnPurchases,
        });
      }
      if (favoriteStores.length > 0) {
        nextSections.push({
          key: "stores",
          title: "New at your favorite stores",
          subtitle: "From places you already shop.",
          icon: "store",
          items: favoriteStores,
        });
      }
      if (trending.length > 0 || topDeals.length > 0) {
        nextSections.push({
          key: "trending",
          title: "Trending near you",
          subtitle: "Popular deals around you.",
          icon: "trending",
          items: trending.length > 0 ? trending : topDeals.slice(0, 8),
        });
      }

      setSections(nextSections);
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

  const { width: screenW } = useWindowDimensions();
  const dayDealCardW = Math.floor((screenW - DAY_DEALS_PAD * 2 - DAY_DEALS_GRID_GAP) / 2);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#166534"]} />
      }
    >
      {loading ? (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Loading personalized offers...</Text>
          <Text style={styles.stateText}>We’re matching your purchase history with nearby store deals.</Text>
        </View>
      ) : null}

      {!loading && sections.length === 0 ? (
        <View style={styles.stateCard}>
          <Sparkles size={20} color="#166534" strokeWidth={2.2} />
          <Text style={styles.stateTitle}>Recommendations will improve as you shop</Text>
          <Text style={styles.stateText}>
            Scan receipts and use rewards to grow your offer history. Until then, Finder will lean on trending nearby deals.
          </Text>
        </View>
      ) : null}

      {sections.map((section) => (
        <View key={section.key} style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <SectionIcon icon={section.icon} />
            </View>
            <View style={styles.sectionHeaderText}>
              <Text style={styles.sectionTitle} numberOfLines={1}>
                {section.title}
              </Text>
              <Text style={styles.sectionSubtitle} numberOfLines={1}>
                {section.subtitle}
              </Text>
            </View>
          </View>

          <View style={styles.grid}>
            {chunkPairs(section.items).map((pair) => (
              <View
                key={forYouGridRowKey(section.key, pair[0])}
                style={[styles.gridRow, { gap: DAY_DEALS_GRID_GAP, paddingHorizontal: DAY_DEALS_PAD }]}
              >
                <StoreDealCarouselCard
                  item={pair[0]}
                  cardWidth={dayDealCardW}
                  hideBasket
                  hideOfferBadge
                  onPress={(item) => onOpenStore(String(item.storeId))}
                />
                {pair[1] ? (
                  <StoreDealCarouselCard
                    item={pair[1]}
                    cardWidth={dayDealCardW}
                    hideBasket
                    hideOfferBadge
                    onPress={(item) => onOpenStore(String(item.storeId))}
                  />
                ) : (
                  <View style={{ width: dayDealCardW }} />
                )}
              </View>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 148,
  },
  stateCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  stateTitle: {
    marginTop: 10,
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  stateText: {
    marginTop: 8,
    color: "#64748B",
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "center",
  },
  sectionBlock: {
    marginBottom: 16,
  },
  grid: {
    marginBottom: 4,
  },
  gridRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 8,
    paddingVertical: 4,
  },
  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sectionHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
    lineHeight: 15,
  },
});
