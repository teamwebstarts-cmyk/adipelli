import React from "react";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ChevronRight, ShoppingBasket, Sparkles, Tag } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";

type StoreDealCarouselCardProps = {
  item: IDealCard;
  cardWidth: number;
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

function headline(item: IDealCard): string {
  if (item.source === "deal" && item.dealPrice != null) {
    if (item.originalPrice != null && item.originalPrice > item.dealPrice) {
      return `Now ${formatMoney(item.dealPrice)}`;
    }
    return `From ${formatMoney(item.dealPrice)}`;
  }
  if (item.source === "coupon") return item.couponName || couponLabel(item);
  if (item.source === "campaign") return item.productName || "Store promotion";
  return item.productName || "Nearby offer";
}

function subtitle(item: IDealCard): string {
  return (
    item.dealDescription ||
    item.productDescription ||
    item.category ||
    item.brand ||
    item.productName ||
    "Tap to open this store"
  );
}

export function StoreDealCarouselCard({
  item,
  cardWidth,
  inBasket,
  onPress,
  onAddToBasket,
}: StoreDealCarouselCardProps) {
  const imageUrl = item.productImage ? resolveImageUrl(item.productImage) || item.productImage : undefined;
  const canAddToBasket =
    item.source === "deal" ||
    (item.source === "streak" && !String(item.productId).startsWith("streak:"));
  const badge =
    item.source === "coupon"
      ? couponLabel(item)
      : item.source === "campaign"
        ? "Promotion"
        : (item.savingsPercent ?? 0) > 0
          ? `${Math.round(item.savingsPercent!)}% off`
          : null;

  return (
    <TouchableOpacity
      style={[styles.card, { width: cardWidth }]}
      activeOpacity={0.94}
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.storeName}, ${headline(item)}`}
    >
      <View style={styles.left}>
        <View style={styles.brandRow}>
          <Text style={styles.storeName} numberOfLines={1}>
            {item.storeName}
          </Text>
          <View style={styles.logoRing}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.logoImg} />
            ) : (
              <Text style={styles.logoLetter}>{item.storeName.charAt(0).toUpperCase()}</Text>
            )}
          </View>
        </View>

        <Text
          style={[
            styles.headline,
            !(item.source === "deal" && item.dealPrice != null) && styles.headlineNeutral,
          ]}
          numberOfLines={2}
        >
          {headline(item)}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {subtitle(item)}
        </Text>

        <View style={styles.bottomRow}>
          <View style={styles.arrowCircle}>
            <ChevronRight size={18} color="#166534" strokeWidth={2.6} />
          </View>
          {canAddToBasket && onAddToBasket ? (
            <TouchableOpacity
              style={[styles.basketMini, inBasket && styles.basketMiniOn]}
              onPress={() => onAddToBasket(item)}
              hitSlop={8}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel={inBasket ? "In basket" : "Add to basket"}
            >
              <ShoppingBasket size={16} color={inBasket ? "#166534" : "#FFFFFF"} strokeWidth={2.2} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <View style={styles.right}>
        <View style={styles.imageShell}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.heroImg} />
          ) : (
            <View style={styles.imageFallback}>
              <Sparkles size={28} color="#166534" strokeWidth={2} />
            </View>
          )}
          {badge ? (
            <View style={styles.badge}>
              <Tag size={11} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.badgeText} numberOfLines={1}>
                {badge}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    paddingVertical: 16,
    paddingLeft: 16,
    paddingRight: 10,
    minHeight: 188,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  left: {
    flex: 1,
    paddingRight: 8,
    justifyContent: "space-between",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  storeName: {
    flex: 1,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  logoRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: {
    width: "100%",
    height: "100%",
  },
  logoLetter: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "800",
  },
  headline: {
    color: "#166534",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.5,
    lineHeight: 26,
    marginBottom: 4,
  },
  headlineNeutral: {
    color: "#0F172A",
  },
  subtitle: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
    flexGrow: 1,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  arrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#DCFCE7",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    alignItems: "center",
    justifyContent: "center",
  },
  basketMini: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#166534",
    alignItems: "center",
    justifyContent: "center",
  },
  basketMiniOn: {
    backgroundColor: "#BBF7D0",
  },
  right: {
    width: "38%",
    maxWidth: 132,
    justifyContent: "flex-end",
  },
  imageShell: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    minHeight: 140,
    justifyContent: "flex-end",
  },
  heroImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 140,
    backgroundColor: "#DCFCE7",
  },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "92%",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(22, 101, 52, 0.92)",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
    flexShrink: 1,
  },
});
