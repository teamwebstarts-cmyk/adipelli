import React from "react";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MapPin, ShoppingBasket, Sparkles, Store, Tag } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";

type DealCardProps = {
  item: IDealCard;
  inBasket?: boolean;
  onPress: (item: IDealCard) => void;
  onAddToBasket?: (item: IDealCard) => void;
};

function formatMoney(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value))) return "";
  return `$${Number(value).toFixed(2)}`;
}

function couponLabel(item: IDealCard): string {
  if (item.couponType === "percentage") return `${Math.round(item.couponValue || 0)}% off`;
  if (item.couponType === "fixed") return `${formatMoney(item.couponValue)} off`;
  if (item.couponType === "free_shipping") return "Free shipping";
  return "Coupon";
}

function cashbackLabel(item: IDealCard): string | null {
  if (!item.cashbackRate || !item.cashbackTier) return null;
  return `+${Math.round(item.cashbackRate * 1000) / 10}% ${item.cashbackTier} cashback`;
}

export function DealCard({ item, inBasket, onPress, onAddToBasket }: DealCardProps) {
  const imageUrl = item.productImage ? resolveImageUrl(item.productImage) || item.productImage : undefined;
  const showPrice = item.source !== "coupon" && item.dealPrice != null;
  const cashback = cashbackLabel(item);

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.96} onPress={() => onPress(item)}>
      <View style={styles.topRow}>
        <View style={styles.imageWrap}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.image} />
          ) : (
            <View style={styles.imageFallback}>
              <Sparkles size={20} color="#166534" strokeWidth={2.2} />
            </View>
          )}
        </View>

        <View style={styles.headerContent}>
          <View style={styles.chipRow}>
            {item.isStreakPartner ? (
              <View style={[styles.chip, styles.streakChip]}>
                <Sparkles size={12} color="#BE185D" strokeWidth={2.2} />
                <Text style={[styles.chipText, styles.streakChipText]}>Coffee Streak</Text>
              </View>
            ) : null}
            {cashback ? (
              <View style={[styles.chip, styles.cashbackChip]}>
                <Sparkles size={12} color="#166534" strokeWidth={2.2} />
                <Text style={[styles.chipText, styles.cashbackChipText]}>{cashback}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.productName} numberOfLines={2}>
            {item.productName}
          </Text>
          <Text style={styles.metaText} numberOfLines={1}>
            {item.brand || item.category || "Nearby deal"}
          </Text>
        </View>
      </View>

      <View style={styles.storeRow}>
        <View style={styles.storeMetaWrap}>
          <Store size={14} color="#166534" strokeWidth={2.3} />
          <Text style={styles.storeName} numberOfLines={1}>
            {item.storeName}
          </Text>
        </View>
        {item.storeDistanceText ? (
          <View style={styles.storeMetaWrap}>
            <MapPin size={14} color="#64748B" strokeWidth={2.2} />
            <Text style={styles.distanceText}>{item.storeDistanceText}</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.description} numberOfLines={2}>
        {item.personalizedReason || item.dealDescription || item.productDescription || "Tap to explore this nearby offer."}
      </Text>

      {showPrice ? (
        <View style={styles.priceRow}>
          <View style={styles.priceStack}>
            {item.originalPrice != null ? (
              <Text style={styles.originalPrice}>{formatMoney(item.originalPrice)}</Text>
            ) : null}
            <Text style={styles.dealPrice}>{formatMoney(item.dealPrice)}</Text>
          </View>
          {(item.savingsPercent ?? 0) > 0 ? (
            <View style={styles.savingsBadge}>
              <Tag size={12} color="#BE185D" strokeWidth={2.2} />
              <Text style={styles.savingsBadgeText}>Save {item.savingsPercent}%</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.priceRow}>
          <View style={[styles.savingsBadge, styles.couponBadge]}>
            <Tag size={12} color="#166534" strokeWidth={2.2} />
            <Text style={[styles.savingsBadgeText, styles.couponBadgeText]}>{couponLabel(item)}</Text>
          </View>
        </View>
      )}

      <View style={styles.footerRow}>
        <TouchableOpacity style={styles.viewButton} activeOpacity={0.9} onPress={() => onPress(item)}>
          <Text style={styles.viewButtonText}>View details</Text>
        </TouchableOpacity>
        {item.source !== "coupon" ? (
          <TouchableOpacity
            style={[styles.basketButton, inBasket && styles.basketButtonActive]}
            activeOpacity={0.9}
            onPress={() => onAddToBasket?.(item)}
          >
            <ShoppingBasket size={16} color={inBasket ? "#166534" : "#FFFFFF"} strokeWidth={2.2} />
            <Text style={[styles.basketButtonText, inBasket && styles.basketButtonTextActive]}>
              {inBasket ? "Added" : "Add"}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 6,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  imageWrap: {
    width: 72,
    height: 72,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginRight: 14,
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
  headerContent: {
    flex: 1,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 6,
    gap: 6,
  },
  streakChip: {
    backgroundColor: "#FCE7F3",
  },
  streakChipText: {
    color: "#BE185D",
  },
  cashbackChip: {
    backgroundColor: "#DCFCE7",
  },
  cashbackChipText: {
    color: "#166534",
  },
  chipText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  productName: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
    lineHeight: 22,
    marginBottom: 4,
  },
  metaText: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
  storeRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  storeMetaWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  storeName: {
    color: "#166534",
    fontWeight: "700",
    fontSize: 13,
    flexShrink: 1,
  },
  distanceText: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
  },
  description: {
    marginTop: 12,
    color: "#475569",
    fontSize: 13,
    lineHeight: 19,
  },
  priceRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  priceStack: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  originalPrice: {
    color: "#94A3B8",
    fontSize: 14,
    fontWeight: "700",
    textDecorationLine: "line-through",
  },
  dealPrice: {
    color: "#166534",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  savingsBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#FCE7F3",
  },
  savingsBadgeText: {
    color: "#BE185D",
    fontWeight: "800",
    fontSize: 12,
  },
  couponBadge: {
    backgroundColor: "#DCFCE7",
  },
  couponBadgeText: {
    color: "#166534",
  },
  footerRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  viewButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  viewButtonText: {
    color: "#166534",
    fontSize: 13,
    fontWeight: "800",
  },
  basketButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#166534",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  basketButtonActive: {
    backgroundColor: "#DCFCE7",
  },
  basketButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  basketButtonTextActive: {
    color: "#166534",
  },
});
