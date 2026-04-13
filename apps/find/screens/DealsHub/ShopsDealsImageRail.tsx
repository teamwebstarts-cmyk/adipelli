import React, { useCallback } from "react";
import {
  FlatList,
  Image,
  ListRenderItem,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Coffee } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";

type ShopsDealsImageRailProps = {
  items: IDealCard[];
  onOpenStore: (item: IDealCard) => void;
};

export function ShopsDealsImageRail({ items, onOpenStore }: ShopsDealsImageRailProps) {
  const { width: screenW } = useWindowDimensions();
  const tileW = screenW - 32;
  const gap = 12;
  const snap = tileW + gap;

  const renderItem: ListRenderItem<IDealCard> = useCallback(
    ({ item }) => {
      const raw = item.productImage || item.storeImage;
      const uri = raw ? resolveImageUrl(raw) || raw : undefined;
      return (
        <TouchableOpacity
          style={[styles.tile, { width: tileW, marginRight: gap }]}
          onPress={() => onOpenStore(item)}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.storeName} deal`}
        >
          {uri ? (
            <Image source={{ uri }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={styles.placeholder}>
              <Coffee size={36} color="#166534" strokeWidth={2} />
            </View>
          )}
        </TouchableOpacity>
      );
    },
    [gap, onOpenStore, tileW]
  );

  if (!items.length) return null;

  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(item) =>
        `shop-deal-img:${String(item.source || "deal")}:${String(item.productId)}:${String(item.storeId)}`
      }
      renderItem={renderItem}
      showsHorizontalScrollIndicator={false}
      snapToInterval={snap}
      decelerationRate="fast"
      snapToAlignment="start"
      pagingEnabled
      contentContainerStyle={styles.listContent}
    />
  );
}

const TILE_HEIGHT = 168;

const styles = StyleSheet.create({
  listContent: {
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 4,
  },
  tile: {
    height: TILE_HEIGHT,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DCFCE7",
  },
});
