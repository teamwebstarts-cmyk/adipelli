import React, { useMemo } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MapPin, Sparkles, Store } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";

type ForYouProductTileProps = {
  item: IDealCard;
  width: number;
  onOpenStore: (storeId: string) => void;
};

export function ForYouProductTile({ item, width, onOpenStore }: ForYouProductTileProps) {
  const imageUri = useMemo(() => {
    if (!item.productImage) return undefined;
    return resolveImageUrl(item.productImage) || item.productImage;
  }, [item.productImage]);

  const imageHeight = Math.round(width * 0.92);
  const savingsPct = item.savingsPercent != null && Number(item.savingsPercent) > 0 ? Math.round(item.savingsPercent) : null;

  return (
    <TouchableOpacity
      style={[styles.card, { width }]}
      activeOpacity={0.92}
      onPress={() => onOpenStore(String(item.storeId))}
      accessibilityRole="button"
      accessibilityLabel={`${item.productName} at ${item.storeName}. Opens store.`}
    >
      <View style={[styles.imageWrap, { height: imageHeight }]}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} />
        ) : (
          <View style={styles.imageFallback}>
            <Sparkles size={22} color="#166534" strokeWidth={2.2} />
          </View>
        )}
        {savingsPct != null ? (
          <View style={styles.savingsPill} pointerEvents="none">
            <Text style={styles.savingsPillText}>{savingsPct}% off</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.productName}
        </Text>
        <View style={styles.storeRow}>
          <Store size={12} color="#64748B" strokeWidth={2.2} />
          <Text style={styles.storeName} numberOfLines={1}>
            {item.storeName}
          </Text>
        </View>
        {item.storeDistanceText ? (
          <View style={styles.distanceRow}>
            <MapPin size={12} color="#94A3B8" strokeWidth={2.2} />
            <Text style={styles.distanceText} numberOfLines={1}>
              {item.storeDistanceText}
            </Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  imageWrap: {
    width: "100%",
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
  savingsPill: {
    position: "absolute",
    left: 8,
    top: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
  },
  savingsPillText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  body: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 12,
  },
  productName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
    lineHeight: 18,
    letterSpacing: -0.2,
  },
  storeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 6,
  },
  storeName: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
  },
  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 5,
  },
  distanceText: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
  },
});
