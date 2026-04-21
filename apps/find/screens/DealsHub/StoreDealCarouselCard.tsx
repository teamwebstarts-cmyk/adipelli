import React from "react";
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronRight, MapPin, ShoppingBasket, Sparkles, Tag } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";
import { DH, DH_RADIUS } from "./dealsHubTheme";

type StoreDealCarouselCardProps = {
  item: IDealCard;
  cardWidth: number;
  inBasket?: boolean;
  onPress: (item: IDealCard) => void;
  onAddToBasket?: (item: IDealCard) => void;
  /** When true, the basket control is hidden (card layout unchanged). */
  hideBasket?: boolean;
  /** When true, no offer / % pill on the product image (For You). */
  hideOfferBadge?: boolean;
  /** `rail` — wide horizontal carousel (default). `grid` — vertical tile for 2-column grids. */
  variant?: "rail" | "grid";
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

function GridPriceBlock({ item }: { item: IDealCard }) {
  const dealPrice =
    item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
      ? Number(item.dealPrice)
      : null;
  const originalPrice =
    item.originalPrice != null && Number.isFinite(Number(item.originalPrice))
      ? Number(item.originalPrice)
      : null;
  const currentPrice = dealPrice ?? originalPrice;
  const hasAnyPrice = currentPrice != null;
  const hasStrike =
    dealPrice != null &&
    originalPrice != null &&
    originalPrice > dealPrice;

  if (!hasAnyPrice) {
    return null;
  }

  if (hasStrike) {
    return (
      <View style={styles.gridPriceRow}>
        <Text
          style={styles.gridDealPrice}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {formatMoney(dealPrice)}
        </Text>
        <Text
          style={styles.gridWasPrice}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {formatMoney(originalPrice)}
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.gridPriceRow}>
      <Text
        style={[styles.gridDealPrice, styles.gridHeadlineNeutral]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.72}
      >
        {formatMoney(currentPrice)}
      </Text>
    </View>
  );
}

export function StoreDealCarouselCard({
  item,
  cardWidth,
  inBasket,
  onPress,
  onAddToBasket,
  hideBasket = false,
  hideOfferBadge = false,
  variant = "rail",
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

  if (variant === "grid") {
    return (
      <TouchableOpacity
        style={[styles.cardGrid, { width: cardWidth }]}
        activeOpacity={0.92}
        onPress={() => onPress(item)}
        accessibilityRole="button"
        accessibilityLabel={[item.storeName, headline(item), item.storeDistanceText].filter(Boolean).join(". ")}
      >
        <View style={styles.gridImageSection}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.gridHeroImg} />
          ) : (
            <View style={styles.gridImageFallback}>
              <Sparkles size={32} color={DH.primary} strokeWidth={2} />
            </View>
          )}
          <LinearGradient
            colors={["transparent", "rgba(12, 10, 9, 0.55)"]}
            locations={[0.35, 1]}
            style={styles.gridImageGradient}
            pointerEvents="none"
          />
          {badge && !hideOfferBadge ? (
            <View style={styles.gridBadgePill}>
              <Tag size={11} color={DH.primary} strokeWidth={2.2} />
              <Text style={styles.gridBadgeText} numberOfLines={1}>
                {badge}
              </Text>
            </View>
          ) : null}
          {item.storeDistanceText ? (
            <View style={styles.gridDistanceChip} accessible={false} accessibilityElementsHidden>
              <MapPin size={11} color="#FAFAF9" strokeWidth={2.2} />
              <Text style={styles.gridDistanceText} numberOfLines={1}>
                {item.storeDistanceText}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.gridBody}>
          <View style={styles.gridStoreRow}>
            <Text style={styles.gridStoreName} numberOfLines={2}>
              {item.productName || item.storeName}
            </Text>
            <ChevronRight size={16} color={DH.textMuted} strokeWidth={2.4} />
          </View>

          <GridPriceBlock item={item} />

          {canAddToBasket && onAddToBasket && !hideBasket ? (
            <TouchableOpacity
              style={[styles.gridBasketBtn, inBasket && styles.gridBasketBtnOn]}
              onPress={() => onAddToBasket(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel={inBasket ? "In basket" : "Add to basket"}
            >
              <ShoppingBasket size={17} color={inBasket ? DH.primary : "#FFFFFF"} strokeWidth={2.2} />
            </TouchableOpacity>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  }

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
          {canAddToBasket && onAddToBasket && !hideBasket ? (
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
          {badge && !hideOfferBadge ? (
            <View style={[styles.badgeBase, styles.badgeImageTop]}>
              <Tag size={11} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.badgeTextTop} numberOfLines={1}>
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
  cardGrid: {
    backgroundColor: DH.surfaceCard,
    borderRadius: DH_RADIUS.card,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: DH.borderHair,
    ...Platform.select({
      ios: {
        shadowColor: DH.shadow,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  gridImageSection: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: DH.surface2,
    overflow: "hidden",
  },
  gridHeroImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  gridImageGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "48%",
  },
  gridImageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: DH.surfaceMint,
  },
  gridBadgePill: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    maxWidth: "78%",
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderWidth: 1,
    borderColor: "rgba(22, 101, 52, 0.12)",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      },
    }),
  },
  gridBadgeText: {
    color: DH.primaryDark,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  gridDistanceChip: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(12, 10, 9, 0.42)",
    maxWidth: "55%",
  },
  gridDistanceText: {
    color: "#FAFAF9",
    fontSize: 10,
    fontWeight: "700",
    flexShrink: 1,
  },
  gridBody: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 4,
  },
  gridStoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  gridLogoRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: DH.surface2,
    borderWidth: 1,
    borderColor: DH.border,
    alignItems: "center",
    justifyContent: "center",
  },
  gridLogoImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  gridLogoLetter: {
    color: DH.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  gridStoreName: {
    flex: 1,
    minWidth: 0,
    color: DH.ink,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: -0.15,
  },
  gridHeadline: {
    color: DH.primary,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.35,
    lineHeight: 22,
  },
  gridHeadlineNeutral: {
    color: DH.text,
  },
  gridPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  gridDealPrice: {
    color: DH.primary,
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.4,
    flexShrink: 1,
    minWidth: 0,
    paddingRight: 4,
  },
  gridWasPrice: {
    color: DH.textMuted,
    fontSize: 12,
    fontWeight: "600",
    textDecorationLine: "line-through",
    flexShrink: 0,
    textAlign: "right",
  },
  gridSubtitle: {
    color: DH.textSoft,
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 15,
    marginTop: 2,
  },
  gridBasketBtn: {
    marginTop: 6,
    alignSelf: "flex-end",
    minWidth: 44,
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: DH.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  gridBasketBtnOn: {
    backgroundColor: "#BBF7D0",
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    paddingVertical: 16,
    paddingLeft: 16,
    paddingRight: 10,
    minHeight: 188,
    borderWidth: 1,
    borderColor: "rgba(20, 83, 45, 0.08)",
    ...Platform.select({
      ios: {
        shadowColor: "#14532D",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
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
  badgeBase: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 1,
  },
  badgeImageTop: {
    top: 8,
    left: 8,
    maxWidth: "92%",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(22, 101, 52, 0.92)",
  },
  badgeTextTop: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
    flexShrink: 1,
  },
});
