import React, { useMemo, useState } from "react";
import { getStorePlaceholder } from "../../utils/fallbackImages";
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";
import { CoffeeCupBadgeIcon } from "./CoffeeCupBadgeIcon";

type CoffeeStreakCarouselCardProps = {
  item: IDealCard;
  cardWidth: number;
  onPress: (item: IDealCard) => void;
};

export function CoffeeStreakCarouselCard({ item, cardWidth, onPress }: CoffeeStreakCarouselCardProps) {
  const [imageError, setImageError] = useState(false);
  const bannerRaw = item.storeImage || item.productImage;
  const bannerUri = useMemo(
    () => (bannerRaw ? resolveImageUrl(bannerRaw) || bannerRaw : undefined),
    [bannerRaw]
  );
  const fallbackId = String(item.storeId ?? item.productId ?? item.storeName ?? item.productName ?? '');
  const imageSource = (bannerUri && !imageError) 
    ? { uri: bannerUri } 
    : getStorePlaceholder(fallbackId);

  const distance = (item.storeDistanceText || "").trim();
  const distanceLabel = distance && distance.toUpperCase() !== "N/A" ? distance : "Nearby";

  return (
    <TouchableOpacity
      style={[styles.card, { width: cardWidth }]}
      activeOpacity={0.94}
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.storeName}, ${distanceLabel}`}
    >
      <View style={styles.hero}>
        {imageSource ? (
          <Image
            source={imageSource}
            onError={() => {
              if (bannerUri) {
                setImageError(true);
              }
            }}
            style={styles.heroImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.heroFallback} />
        )}
        {Platform.OS === "ios" ? (
          <BlurView intensity={16} tint="light" style={StyleSheet.absoluteFill} />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.androidBlurStandIn]} />
        )}
        <View style={styles.heroWash} />
        <View style={styles.heroIconLayer} pointerEvents="none">
          <View style={styles.iconBubble}>
            <CoffeeCupBadgeIcon size={34} color="#fe5200" />
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.storeTitle} numberOfLines={1}>
          {item.storeName}
        </Text>
        <Text style={styles.distanceText} numberOfLines={1}>
          {distanceLabel}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  hero: {
    height: 120,
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  heroFallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#fff5ee",
  },
  androidBlurStandIn: {
    backgroundColor: "rgba(248, 250, 252, 0.62)",
  },
  heroWash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
  heroIconLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  iconBubble: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(226, 232, 240, 0.9)",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  storeTitle: {
    flex: 1,
    minWidth: 0,
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  distanceText: {
    flexShrink: 0,
    maxWidth: "42%",
    color: "#64748B",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
  },
});
