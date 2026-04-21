import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Sparkles } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";
import { StoreDealCarouselCard } from "./StoreDealCarouselCard";
import { DH, DH_RADIUS } from "./dealsHubTheme";

function forYouEyebrow(key: string): string {
  if (key === "based") return "Your purchases";
  if (key === "stores") return "Your stores";
  if (key === "trending") return "Trending";
  return "Picks";
}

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
  items: IDealCard[];
};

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
          items: basedOnPurchases,
        });
      }
      if (favoriteStores.length > 0) {
        nextSections.push({
          key: "stores",
          title: "New at your favorite stores",
          subtitle: "From places you already shop.",
          items: favoriteStores,
        });
      }
      if (trending.length > 0 || topDeals.length > 0) {
        nextSections.push({
          key: "trending",
          title: "Trending near you",
          subtitle: "Popular deals around you.",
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
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[DH.primary]} tintColor={DH.primary} />
      }
    >
      {loading ? (
        <View style={styles.stateCard}>
          <View style={styles.stateIconCircle}>
            <ActivityIndicator size="large" color={DH.primary} />
          </View>
          <Text style={styles.stateTitle}>Personalizing your feed</Text>
          <Text style={styles.stateText}>
            Matching your purchase history with nearby store deals.
          </Text>
        </View>
      ) : null}

      {!loading && sections.length === 0 ? (
        <View style={styles.stateCard}>
          <View style={styles.stateIconCircleMuted}>
            <Sparkles size={22} color={DH.primary} strokeWidth={2.2} />
          </View>
          <Text style={styles.stateTitle}>Recommendations improve as you shop</Text>
          <Text style={styles.stateText}>
            Scan receipts and use rewards to grow your offer history. Until then, Finder will lean on trending nearby deals.
          </Text>
        </View>
      ) : null}

      {sections.map((section) => (
        <View key={section.key} style={styles.sectionBlock}>
          <View style={styles.sectionIntro}>
            <Text style={styles.sectionEyebrow}>{forYouEyebrow(section.key)}</Text>
            <Text style={styles.sectionTitleMain}>{section.title}</Text>
            <Text style={styles.sectionSubtitle}>{section.subtitle}</Text>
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
                  variant="grid"
                  hideBasket
                  hideOfferBadge
                  onPress={(item) => onOpenStore(String(item.storeId))}
                />
                {pair[1] ? (
                  <StoreDealCarouselCard
                    item={pair[1]}
                    cardWidth={dayDealCardW}
                    variant="grid"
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
    backgroundColor: "transparent",
  },
  content: {
    paddingBottom: 148,
    paddingTop: 8,
  },
  stateCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: DH.surfaceCard,
    borderRadius: DH_RADIUS.sheet,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: DH.borderHair,
    ...Platform.select({
      ios: {
        shadowColor: DH.shadow,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.07,
        shadowRadius: 20,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  stateIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: DH.surfaceMint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DH.borderHair,
  },
  stateIconCircleMuted: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: DH.surfaceMint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DH.borderHair,
  },
  stateTitle: {
    color: DH.ink,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  stateText: {
    marginTop: 8,
    color: DH.textMuted,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "600",
    textAlign: "center",
    maxWidth: 300,
  },
  sectionBlock: {
    marginBottom: 24,
  },
  sectionIntro: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  sectionEyebrow: {
    color: DH.textMuted,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  sectionTitleMain: {
    color: DH.ink,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.35,
    lineHeight: 24,
  },
  sectionSubtitle: {
    marginTop: 2,
    color: DH.textMuted,
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    maxWidth: "96%",
  },
  grid: {
    marginBottom: 4,
  },
  gridRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
});
