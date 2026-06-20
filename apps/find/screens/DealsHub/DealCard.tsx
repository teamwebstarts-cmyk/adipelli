import React, { useState } from "react";
import { getProductPlaceholder } from "../../utils/fallbackImages";
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Coffee, MapPin, ShoppingBasket, Sparkles, Store, Tag } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";

type DealCardProps = {
  item: IDealCard;
  inBasket?: boolean;
  onPress: (item: IDealCard) => void;
  onAddToBasket?: (item: IDealCard) => void;
  compact?: boolean;
  /** Store Deals tab: larger thumbnail, tap opens store (no detail sheet). */
  storeDealsMode?: boolean;
  /** For You tab: tighter card sizing and typography. */
  forYouCompact?: boolean;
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

function offerLabel(item: IDealCard): string {
  switch (item.source) {
    case "streak":
      return "Coffee Streak offer";
    case "campaign":
      return "Store promotion";
    case "coupon":
      return couponLabel(item);
    case "deal":
      return "Store offer";
    default:
      return couponLabel(item);
  }
}

function offerHeadline(item: IDealCard): string {
  if (item.source === "streak") return "Coffee Streak program";
  if (item.source === "coupon") return item.couponName || couponLabel(item);
  return item.productName || "Store promotion";
}

function offerSupportText(item: IDealCard): string {
  return (
    item.dealDescription ||
    item.productDescription ||
    (item.source === "streak"
      ? "Buy an eligible coffee or tea and scan your receipt to keep the streak going."
      : "Open the store to see more details about this nearby offer.")
  );
}

function cashbackLabel(_item: IDealCard): string | null {
  // TODO: replace with real cashback value once backend coin logic is implemented.
  // **The coin UI here is reserved for promotional products only.** When
  // implementing, route the value through `promoProductService.getByProductId`
  // (or a future batch eligibility hook) and only return a non-null label
  // when the product is part of an active promo. The downstream JSX is
  // already gated on `cashback && !storeDealsMode`; the value source is
  // the only missing piece.
  return null;
}

export function DealCard({
  item,
  inBasket,
  onPress,
  onAddToBasket,
  compact = false,
  storeDealsMode = false,
  forYouCompact = false,
}: DealCardProps) {
  const [imageError, setImageError] = useState(false);
  const imageUrl = item.productImage ? resolveImageUrl(item.productImage) || item.productImage : undefined;
  const fallbackId = String(item.productId ?? item.storeId ?? item.productName ?? item.storeName ?? '');
  const imageSource = (imageUrl && !imageError) 
    ? { uri: imageUrl } 
    : getProductPlaceholder(fallbackId);

  const showPrice = item.source === "deal" && item.dealPrice != null;
  const streakStoreOnly = item.source === "streak" && String(item.productId).startsWith("streak:");
  const canAddToBasket = item.source === "deal" || (item.source === "streak" && !streakStoreOnly);
  const cashback = cashbackLabel(item);
  const compactOfferCard = compact && !showPrice;

  /** Store Deals — one minimal row per Coffee Streak partner (tap → store). */
  if (storeDealsMode && item.source === "streak") {
    return (
      <TouchableOpacity
        style={[styles.streakMiniCard, styles.cardFlat]}
        activeOpacity={0.92}
        onPress={() => onPress(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.storeName}, Coffee Streak partner, ${item.storeDistanceText || ""}`}
      >
        <View style={styles.streakMiniIconWrap}>
          <Coffee size={24} color="#92400E" strokeWidth={2} />
        </View>
        <View style={styles.streakMiniBody}>
          <Text style={styles.streakMiniStoreName} numberOfLines={1}>
            {item.storeName}
          </Text>
          <View style={styles.streakMiniLabelRow}>
            <View style={styles.streakMiniDot} />
            <Text style={styles.streakMiniLabel}>Earn free coffee</Text>
          </View>
        </View>
        {item.storeDistanceText ? (
          <View style={styles.streakMiniDistance}>
            <MapPin size={12} color="#94A3B8" strokeWidth={2.2} />
            <Text style={styles.streakMiniDistanceText}>{item.storeDistanceText}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  }

  if (compactOfferCard) {
    return (
      <TouchableOpacity
        style={[
          styles.card,
          styles.cardCompact,
          forYouCompact && styles.cardForYou,
          styles.offerCompactCard,
          storeDealsMode && styles.cardFlat,
        ]}
        activeOpacity={0.96}
        onPress={() => onPress(item)}
      >
        <View style={styles.offerCompactTopRow}>
          <View
            style={[
              styles.imageWrap,
              styles.imageWrapCompact,
              forYouCompact && styles.imageWrapForYou,
              storeDealsMode && styles.imageWrapStoreDeals,
            ]}
          >
            {imageSource ? (
              <Image
                source={imageSource}
                onError={() => {
                  if (imageUrl) setImageError(true);
                }}
                style={styles.image}
              />
            ) : (
              <View style={styles.imageFallback}>
                <Sparkles size={18} color="#fe5200" strokeWidth={2.2} />
              </View>
            )}
          </View>

          <View style={styles.offerCompactContent}>
            <View style={styles.offerCompactHeader}>
              <Text style={styles.offerCompactStoreName} numberOfLines={1}>
                {item.storeName}
              </Text>
              {item.storeDistanceText ? (
                <View style={styles.offerCompactDistanceWrap}>
                  <MapPin size={12} color="#64748B" strokeWidth={2.2} />
                  <Text style={styles.offerCompactDistanceText}>{item.storeDistanceText}</Text>
                </View>
              ) : null}
            </View>

            {!storeDealsMode ? (
              <Text style={styles.offerCompactTitle} numberOfLines={1}>
                {offerHeadline(item)}
              </Text>
            ) : null}

            <View style={[styles.offerCompactChipRow, storeDealsMode && styles.offerCompactChipRowTight]}>
              {item.source === "streak" ? (
                <View style={[styles.chip, styles.chipCompact, styles.streakChip]}>
                  <Sparkles size={11} color="#BE185D" strokeWidth={2.2} />
                  <Text style={[styles.chipText, styles.chipTextCompact, styles.streakChipText]}>
                    Coffee Streak
                  </Text>
                </View>
              ) : (
                <View style={[styles.chip, styles.chipCompact, styles.couponBadge]}>
                  <Tag size={11} color="#fe5200" strokeWidth={2.2} />
                  <Text style={[styles.chipText, styles.chipTextCompact, styles.couponBadgeText]}>
                    {offerLabel(item)}
                  </Text>
                </View>
              )}
              {cashback && !storeDealsMode ? (
                <View style={[styles.chip, styles.chipCompact, styles.cashbackChip]}>
                  <Sparkles size={11} color="#fe5200" strokeWidth={2.2} />
                  <Text style={[styles.chipText, styles.chipTextCompact, styles.cashbackChipText]}>{cashback}</Text>
                </View>
              ) : null}
            </View>

            {!storeDealsMode ? (
              <Text style={styles.offerCompactDescription} numberOfLines={1}>
                {offerSupportText(item)}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={[styles.offerCompactFooter, storeDealsMode && styles.offerCompactFooterStore]}>
          {!storeDealsMode ? (
            <Text style={styles.offerCompactMeta} numberOfLines={1}>
              {item.brand || item.category || "Nearby shop offer"}
            </Text>
          ) : (
            <View style={styles.footerMetaSpacer} />
          )}
          {!storeDealsMode || canAddToBasket ? (
            <View style={styles.offerCompactActions}>
              {!storeDealsMode ? (
                <TouchableOpacity
                  style={[styles.viewButton, styles.viewButtonCompact]}
                  activeOpacity={0.9}
                  onPress={() => onPress(item)}
                >
                  <Text style={[styles.viewButtonText, styles.viewButtonTextCompact]}>View details</Text>
                </TouchableOpacity>
              ) : null}
              {canAddToBasket ? (
                <TouchableOpacity
                  style={[styles.basketButton, styles.basketButtonCompact, inBasket && styles.basketButtonActive]}
                  activeOpacity={0.9}
                  onPress={() => onAddToBasket?.(item)}
                >
                  <ShoppingBasket size={15} color={inBasket ? "#fe5200" : "#FFFFFF"} strokeWidth={2.2} />
                  <Text
                    style={[
                      styles.basketButtonText,
                      styles.basketButtonTextCompact,
                      inBasket && styles.basketButtonTextActive,
                    ]}
                  >
                    {inBasket ? "Added" : "Add"}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[
        styles.card,
        compact && styles.cardCompact,
        forYouCompact && styles.cardForYou,
        storeDealsMode && styles.cardFlat,
      ]}
      activeOpacity={0.96}
      onPress={() => onPress(item)}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.imageWrap,
            compact && styles.imageWrapCompact,
            forYouCompact && styles.imageWrapForYou,
            storeDealsMode && styles.imageWrapStoreDeals,
          ]}
        >
          {imageSource ? (
            <Image
              source={imageSource}
              onError={() => {
                if (imageUrl) setImageError(true);
              }}
              style={styles.image}
            />
          ) : (
            <View style={styles.imageFallback}>
              <Sparkles size={20} color="#fe5200" strokeWidth={2.2} />
            </View>
          )}
        </View>

        <View style={styles.headerContent}>
          <View style={[styles.chipRow, compact && styles.chipRowCompact]}>
            {item.isStreakPartner && !storeDealsMode ? (
              <View style={[styles.chip, compact && styles.chipCompact, styles.streakChip]}>
                <Sparkles size={12} color="#BE185D" strokeWidth={2.2} />
                <Text style={[styles.chipText, compact && styles.chipTextCompact, styles.streakChipText]}>
                  Coffee Streak
                </Text>
              </View>
            ) : null}
            {cashback ? (
              <View style={[styles.chip, compact && styles.chipCompact, styles.cashbackChip]}>
                <Sparkles size={12} color="#fe5200" strokeWidth={2.2} />
                <Text style={[styles.chipText, compact && styles.chipTextCompact, styles.cashbackChipText]}>
                  {cashback}
                </Text>
              </View>
            ) : null}
          </View>

          <Text
            style={[
              styles.productName,
              compact && styles.productNameCompact,
              forYouCompact && styles.productNameForYou,
            ]}
            numberOfLines={2}
            // Always render the title text element so card height is constant
            // across siblings. When the API sends `productName: null` (or
            // the row is mid-hydration and only carries `productId`), we
            // still want the `Text` node to take its 2-line reserved height
            // so the card below doesn't shift up.
          >
            {item.productName || ' '}
          </Text>
          {!storeDealsMode ? (
            <Text style={[styles.metaText, compact && styles.metaTextCompact]} numberOfLines={1}>
              {item.brand || item.category || "Nearby deal"}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={[styles.storeRow, compact && styles.storeRowCompact, forYouCompact && styles.storeRowForYou]}>
        <View style={styles.storeMetaWrap}>
          <Store size={14} color="#fe5200" strokeWidth={2.3} />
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

      {!storeDealsMode ? (
        <Text
          style={[
            styles.description,
            compact && styles.descriptionCompact,
            forYouCompact && styles.descriptionForYou,
          ]}
          numberOfLines={compact ? 1 : 2}
        >
          {item.personalizedReason || item.dealDescription || item.productDescription || "Tap to explore this nearby offer."}
        </Text>
      ) : null}

      {showPrice ? (
        <View style={[styles.priceRow, compact && styles.priceRowCompact]}>
          <View style={styles.priceStack}>
            {item.originalPrice != null ? (
              <Text style={styles.originalPrice}>{formatMoney(item.originalPrice)}</Text>
            ) : null}
            <Text
              style={[
                styles.dealPrice,
                compact && styles.dealPriceCompact,
                forYouCompact && styles.dealPriceForYou,
              ]}
            >
              {formatMoney(item.dealPrice)}
            </Text>
          </View>
          {(item.savingsPercent ?? 0) > 0 ? (
            <View style={[styles.savingsBadge, compact && styles.chipCompact]}>
              <Tag size={12} color="#BE185D" strokeWidth={2.2} />
              <Text style={[styles.savingsBadgeText, compact && styles.chipTextCompact]}>
                Save {item.savingsPercent}%
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={[styles.priceRow, compact && styles.priceRowCompact]}>
          <View style={[styles.savingsBadge, compact && styles.chipCompact, styles.couponBadge]}>
            <Tag size={12} color="#fe5200" strokeWidth={2.2} />
            <Text style={[styles.savingsBadgeText, compact && styles.chipTextCompact, styles.couponBadgeText]}>
              {offerLabel(item)}
            </Text>
          </View>
        </View>
      )}

      <View style={[styles.footerRow, compact && styles.footerRowCompact]}>
        {!storeDealsMode ? (
          <TouchableOpacity
            style={[styles.viewButton, compact && styles.viewButtonCompact]}
            activeOpacity={0.9}
            onPress={() => onPress(item)}
          >
            <Text style={[styles.viewButtonText, compact && styles.viewButtonTextCompact]}>View details</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.footerSpacer} />
        )}
        {canAddToBasket ? (
          <TouchableOpacity
            style={[
              styles.basketButton,
              compact && styles.basketButtonCompact,
              inBasket && styles.basketButtonActive,
            ]}
            activeOpacity={0.9}
            onPress={() => onAddToBasket?.(item)}
          >
            <ShoppingBasket size={16} color={inBasket ? "#fe5200" : "#FFFFFF"} strokeWidth={2.2} />
            <Text
              style={[
                styles.basketButtonText,
                compact && styles.basketButtonTextCompact,
                inBasket && styles.basketButtonTextActive,
              ]}
            >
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
    borderColor: "rgba(20, 83, 45, 0.08)",
    ...Platform.select({
      ios: {
        shadowColor: "#e04900",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  cardFlat: {
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  cardForYou: {
    marginHorizontal: 14,
    marginBottom: 10,
    padding: 12,
    borderRadius: 18,
  },
  cardCompact: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 20,
  },
  offerCompactCard: {
    paddingBottom: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  offerCompactTopRow: {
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
  imageWrapCompact: {
    width: 58,
    height: 58,
    borderRadius: 16,
    marginRight: 12,
  },
  imageWrapStoreDeals: {
    width: 72,
    height: 72,
    borderRadius: 18,
    marginRight: 12,
  },
  imageWrapForYou: {
    width: 52,
    height: 52,
    borderRadius: 14,
    marginRight: 10,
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
    backgroundColor: "#fff5ee",
  },
  headerContent: {
    flex: 1,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 8,
  },
  chipRowCompact: {
    marginBottom: 6,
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
  chipCompact: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginRight: 6,
    marginBottom: 4,
    gap: 4,
  },
  streakChip: {
    backgroundColor: "#FCE7F3",
  },
  streakChipText: {
    color: "#BE185D",
  },
  cashbackChip: {
    backgroundColor: "#fff5ee",
  },
  cashbackChipText: {
    color: "#fe5200",
  },
  chipText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  chipTextCompact: {
    fontSize: 10,
  },
  productName: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
    lineHeight: 22,
    marginBottom: 4,
  },
  productNameCompact: {
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 2,
  },
  productNameForYou: {
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 2,
  },
  metaText: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
  metaTextCompact: {
    fontSize: 12,
  },
  storeRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  storeRowCompact: {
    marginTop: 10,
  },
  storeRowForYou: {
    marginTop: 8,
  },
  storeMetaWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  storeName: {
    color: "#fe5200",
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
  descriptionCompact: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 17,
  },
  descriptionForYou: {
    marginTop: 6,
    fontSize: 11,
    lineHeight: 15,
  },
  priceRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  priceRowCompact: {
    marginTop: 10,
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
    color: "#fe5200",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  dealPriceCompact: {
    fontSize: 21,
  },
  dealPriceForYou: {
    fontSize: 19,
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
    backgroundColor: "#fff5ee",
  },
  couponBadgeText: {
    color: "#fe5200",
  },
  footerRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerRowCompact: {
    marginTop: 12,
  },
  footerSpacer: {
    flex: 1,
  },
  viewButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  viewButtonCompact: {
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  viewButtonText: {
    color: "#fe5200",
    fontSize: 13,
    fontWeight: "800",
  },
  viewButtonTextCompact: {
    fontSize: 12,
  },
  basketButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fe5200",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  basketButtonCompact: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  basketButtonActive: {
    backgroundColor: "#fff5ee",
  },
  basketButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  basketButtonTextCompact: {
    fontSize: 12,
  },
  basketButtonTextActive: {
    color: "#fe5200",
  },
  offerCompactContent: {
    flex: 1,
  },
  offerCompactHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  offerCompactStoreName: {
    flex: 1,
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "800",
  },
  offerCompactDistanceWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  offerCompactDistanceText: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
  },
  offerCompactTitle: {
    marginTop: 4,
    color: "#fe5200",
    fontSize: 13,
    fontWeight: "800",
  },
  offerCompactChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
  },
  offerCompactChipRowTight: {
    marginTop: 4,
  },
  offerCompactDescription: {
    marginTop: 8,
    color: "#475569",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
  },
  offerCompactFooter: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#EEF2F7",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  offerCompactFooterStore: {
    justifyContent: "flex-end",
  },
  footerMetaSpacer: {
    flex: 1,
  },
  offerCompactMeta: {
    flex: 1,
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
  },
  offerCompactActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  streakMiniCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(20, 83, 45, 0.08)",
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: "#e04900",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  streakMiniIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  streakMiniBody: {
    flex: 1,
    minWidth: 0,
  },
  streakMiniStoreName: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 20,
  },
  streakMiniLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  streakMiniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fe5200",
  },
  streakMiniLabel: {
    color: "#fe5200",
    fontSize: 12,
    fontWeight: "700",
  },
  streakMiniDistance: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 0,
  },
  streakMiniDistanceText: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
  },
});
