import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  ListRenderItem,
  NativeSyntheticEvent,
  NativeScrollEvent,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Coffee } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";
import { DH } from "./dealsHubTheme";
import { getProductPlaceholder } from "../../utils/fallbackImages";

/** Same rhythm as station profile “Store deals” carousel. */
const AUTO_INTERVAL_MS = 5000;
const PAUSE_AFTER_USER_MS = 12000;

type ShopsDealsImageRailProps = {
  items: IDealCard[];
  onOpenStore: (item: IDealCard) => void;
};

const ShopsDealsTile = React.memo(({
  item,
  tileW,
  gap,
  onOpenStore,
}: {
  item: IDealCard;
  tileW: number;
  gap: number;
  onOpenStore: (item: IDealCard) => void;
}) => {
  const [imageError, setImageError] = useState(false);
  const raw = item.productImage;
  const resolved = raw ? resolveImageUrl(raw) || raw : undefined;
  const fallbackId = String(item.productId ?? item.productName ?? "");
  const imageSource = (resolved && !imageError) ? { uri: resolved } : getProductPlaceholder(fallbackId);

  return (
    <TouchableOpacity
      style={[styles.tile, { width: tileW, marginRight: gap }]}
      onPress={() => onOpenStore(item)}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.storeName} deal`}
    >
      <Image
        source={imageSource}
        onError={() => {
          if (resolved) {
            setImageError(true);
          }
        }}
        style={styles.image}
        resizeMode="cover"
      />
    </TouchableOpacity>
  );
});

export function ShopsDealsImageRail({ items, onOpenStore }: ShopsDealsImageRailProps) {
  const { width: screenW } = useWindowDimensions();
  const gap = 12;
  const tileW = screenW - 32;
  const snap = tileW + gap;

  const listRef = useRef<FlatList<IDealCard>>(null);
  const pauseUntilRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const railKey = useMemo(
    () => items.map((item) => `${String(item.productId)}:${String(item.storeId)}`).join(","),
    [items]
  );

  useEffect(() => {
    setActiveIndex(0);
    const t = requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    });
    return () => cancelAnimationFrame(t);
  }, [railKey]);

  useEffect(() => {
    if (items.length <= 1) return;
    const tick = () => {
      if (Date.now() < pauseUntilRef.current) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % items.length;
        listRef.current?.scrollToOffset({ offset: next * snap, animated: true });
        return next;
      });
    };
    const id = setInterval(tick, AUTO_INTERVAL_MS);
    return () => clearInterval(id);
  }, [items.length, snap, railKey]);

  const onScrollBeginDrag = useCallback(() => {
    pauseUntilRef.current = Date.now() + PAUSE_AFTER_USER_MS;
  }, []);

  const onMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.round(x / snap);
      setActiveIndex(Math.max(0, Math.min(items.length - 1, idx)));
    },
    [items.length, snap]
  );

  const renderItem: ListRenderItem<IDealCard> = useCallback(
    ({ item }) => (
      <ShopsDealsTile
        item={item}
        tileW={tileW}
        gap={gap}
        onOpenStore={onOpenStore}
      />
    ),
    [gap, onOpenStore, tileW]
  );

  const keyExtractor = useCallback(
    (item: IDealCard) =>
      `shop-deal-img:${String(item.source || "deal")}:${String(item.productId)}:${String(item.storeId)}`,
    []
  );

  if (!items.length) return null;

  return (
    <View>
      <FlatList
        ref={listRef}
        horizontal
        data={items}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        snapToInterval={snap}
        decelerationRate="fast"
        snapToAlignment="start"
        contentContainerStyle={styles.listContent}
        onScrollBeginDrag={onScrollBeginDrag}
        onMomentumScrollEnd={onMomentumScrollEnd}
        windowSize={5}
      />
      {items.length > 1 ? (
        <View style={styles.dotsRow}>
          {items.map((_, i) => (
            <View key={`shop-rail-dot:${i}`} style={[styles.dot, i === activeIndex && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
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
    backgroundColor: "#fff5ee",
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(22, 101, 52, 0.2)",
  },
  dotActive: {
    width: 22,
    height: 6,
    borderRadius: 3,
    backgroundColor: DH.primary,
  },
});
