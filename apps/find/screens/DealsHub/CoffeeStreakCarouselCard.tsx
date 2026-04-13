import React from "react";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Coffee, Star, Zap } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";

type CoffeeStreakCarouselCardProps = {
  item: IDealCard;
  cardWidth: number;
  onPress: (item: IDealCard) => void;
};

export function CoffeeStreakCarouselCard({ item, cardWidth, onPress }: CoffeeStreakCarouselCardProps) {
  const imageUrl = item.productImage ? resolveImageUrl(item.productImage) || item.productImage : undefined;
  const distance = item.storeDistanceText || "Nearby";

  return (
    <TouchableOpacity
      style={[styles.card, { width: cardWidth }]}
      activeOpacity={0.94}
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.storeName}, Coffee Streak partner`}
    >
      <View style={styles.imageBlock}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.image} />
        ) : (
          <View style={styles.imageFallback}>
            <Coffee size={36} color="#166534" strokeWidth={2} />
          </View>
        )}
        <View style={styles.offerBadge}>
          <Text style={styles.offerBadgeText} numberOfLines={1}>
            Earn free coffee
          </Text>
        </View>
        <View style={styles.adDot} accessibilityLabel="Partner">
          <Text style={styles.adDotText}>★</Text>
        </View>
      </View>

      <View style={styles.ratingRow}>
        <View style={styles.ratingPill}>
          <Star size={12} color="#FFFFFF" fill="#FFFFFF" strokeWidth={0} />
          <Text style={styles.ratingText}>Partner</Text>
        </View>
      </View>

      <Text style={styles.storeTitle} numberOfLines={2}>
        {item.storeName}
      </Text>
      <View style={styles.timeRow}>
        <Zap size={14} color="#16A34A" strokeWidth={2.4} />
        <Text style={styles.timeText} numberOfLines={1}>
          {distance}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 4,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  imageBlock: {
    height: 132,
    backgroundColor: "#F1F5F9",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DCFCE7",
  },
  offerBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    maxWidth: "88%",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(22, 101, 52, 0.9)",
  },
  offerBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  adDot: {
    position: "absolute",
    bottom: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  adDotText: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "900",
  },
  ratingRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    marginTop: 10,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#166534",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratingText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  storeTitle: {
    marginTop: 8,
    paddingHorizontal: 12,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 14,
  },
  timeText: {
    flex: 1,
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
  },
});
