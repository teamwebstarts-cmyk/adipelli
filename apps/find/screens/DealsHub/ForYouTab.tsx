import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Sparkles, Store, TrendingUp } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";
import { DealCard } from "./DealCard";

type ForYouTabProps = {
  lat?: number;
  lng?: number;
  basketItems: IDealCard[];
  onOpenDetail: (item: IDealCard) => void;
  onAddToBasket: (item: IDealCard) => void;
};

type SectionConfig = {
  key: string;
  title: string;
  subtitle: string;
  icon: "sparkles" | "store" | "trending";
  items: IDealCard[];
};

function SectionIcon({ icon }: { icon: SectionConfig["icon"] }) {
  if (icon === "store") return <Store size={18} color="#166534" strokeWidth={2.2} />;
  if (icon === "trending") return <TrendingUp size={18} color="#166534" strokeWidth={2.2} />;
  return <Sparkles size={18} color="#166534" strokeWidth={2.2} />;
}

export function ForYouTab({
  lat,
  lng,
  basketItems,
  onOpenDetail,
  onAddToBasket,
}: ForYouTabProps) {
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
          subtitle: "Deals tied to what you already buy most often.",
          icon: "sparkles",
          items: basedOnPurchases,
        });
      }
      if (favoriteStores.length > 0) {
        nextSections.push({
          key: "stores",
          title: "New at your favorite stores",
          subtitle: "Fresh value from stores you already visit.",
          icon: "store",
          items: favoriteStores,
        });
      }
      if (trending.length > 0 || topDeals.length > 0) {
        nextSections.push({
          key: "trending",
          title: "Trending near you",
          subtitle: "Strong nearby offers even when your history is still growing.",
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

  const basketKeys = useMemo(
    () => new Set(basketItems.map((item) => `${item.productId}:${item.storeId}`)),
    [basketItems]
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#166534"]} />
      }
    >
      <View style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <Sparkles size={20} color="#166534" strokeWidth={2.2} />
        </View>
        <View style={styles.heroTextWrap}>
          <Text style={styles.heroTitle}>Personalized offers engine</Text>
          <Text style={styles.heroText}>
            Finder is reading your existing receipt and rewards history to rank the nearby deals that are most likely to matter to you.
          </Text>
        </View>
      </View>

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
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.sectionSubtitle}>{section.subtitle}</Text>
            </View>
          </View>

          {section.items.map((item) => (
            <DealCard
              key={`${section.key}:${item.productId}:${item.storeId}:${item.couponId || "deal"}`}
              item={item}
              inBasket={basketKeys.has(`${item.productId}:${item.storeId}`)}
              onPress={onOpenDetail}
              onAddToBasket={onAddToBasket}
            />
          ))}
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
    paddingBottom: 120,
  },
  heroCard: {
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "flex-start",
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  heroTextWrap: {
    flex: 1,
  },
  heroTitle: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "900",
  },
  heroText: {
    marginTop: 6,
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 20,
  },
  stateCard: {
    marginHorizontal: 20,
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
    marginBottom: 4,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 12,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionTitle: {
    color: "#0F172A",
    fontSize: 17,
    fontWeight: "900",
  },
  sectionSubtitle: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
    lineHeight: 18,
  },
});
