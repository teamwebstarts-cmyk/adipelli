import React, { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MapPin, ShoppingBasket, Sparkles, Store, Tag, X } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { resolveImageUrl } from "../../services/utils";
import { getProductPlaceholder } from "../../utils/fallbackImages";

type DealDetailModalProps = {
  visible: boolean;
  item: IDealCard | null;
  inBasket?: boolean;
  onClose: () => void;
  onGoToStore: (item: IDealCard) => void;
  onAddToBasket?: (item: IDealCard) => void;
};

function formatMoney(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value))) return "";
  return `$${Number(value).toFixed(2)}`;
}

export function DealDetailModal({
  visible,
  item,
  inBasket,
  onClose,
  onGoToStore,
  onAddToBasket,
}: DealDetailModalProps) {
  const [imageError, setImageError] = useState(false);
  if (!visible || !item) return null;

  const imageUrl = item.productImage ? resolveImageUrl(item.productImage) || item.productImage : undefined;
  const showPriceCard = item.source === "deal" && item.dealPrice != null;
  const canAddToBasket = item.source === "deal" || item.source === "streak";
  const fallbackId = String(item.productId ?? item.storeId ?? item.productName ?? item.storeName ?? '');
  const imageSource = (imageUrl && !imageError) 
    ? { uri: imageUrl } 
    : getProductPlaceholder(fallbackId);


  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <LinearGradient colors={["#fe5200", "#fe5200", "#ff7a33"]} style={styles.header}>
          <Pressable style={styles.closeButton} onPress={onClose}>
            <X size={20} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>

          <View style={styles.heroCard}>
            {imageSource ? (
              <Image
                source={imageSource}
                onError={() => {
                  if (imageUrl) setImageError(true);
                }}
                style={styles.heroImage}
              />
            ) : null}
          </View>
        </LinearGradient>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.chipRow}>
            {item.isStreakPartner ? (
              <View style={[styles.chip, styles.streakChip]}>
                <Sparkles size={12} color="#BE185D" strokeWidth={2.2} />
                <Text style={[styles.chipText, styles.streakChipText]}>Coffee Streak store</Text>
              </View>
            ) : null}
            {item.cashbackRate ? (
              <View style={[styles.chip, styles.cashbackChip]}>
                <Tag size={12} color="#fe5200" strokeWidth={2.2} />
                <Text style={[styles.chipText, styles.cashbackChipText]}>
                  {/* TODO: replace with real cashback value once backend coin logic is implemented */}
                  +0% {item.cashbackTier} cashback
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.title}>{item.productName}</Text>
          <Text style={styles.subTitle}>{item.brand || item.category || "Nearby offer"}</Text>

          <View style={styles.storeBlock}>
            <View style={styles.storeMetaRow}>
              <Store size={16} color="#fe5200" strokeWidth={2.2} />
              <Text style={styles.storeName}>{item.storeName}</Text>
            </View>
            {item.storeDistanceText ? (
              <View style={styles.storeMetaRow}>
                <MapPin size={14} color="#64748B" strokeWidth={2.2} />
                <Text style={styles.storeDistance}>{item.storeDistanceText}</Text>
              </View>
            ) : null}
          </View>

          {showPriceCard ? (
            <View style={styles.priceCard}>
              <View>
                {item.originalPrice != null ? (
                  <Text style={styles.originalPrice}>{formatMoney(item.originalPrice)}</Text>
                ) : null}
                <Text style={styles.dealPrice}>{formatMoney(item.dealPrice)}</Text>
              </View>
              {(item.savingsPercent ?? 0) > 0 ? (
                <View style={styles.savingsPill}>
                  <Text style={styles.savingsText}>Save {item.savingsPercent}%</Text>
                </View>
              ) : null}
            </View>
          ) : item.source === "streak" ? (
            <View style={styles.priceCard}>
              <View>
                <Text style={styles.couponTitle}>Coffee Streak offer</Text>
                <Text style={styles.couponSubtitle}>Buy, scan, and keep your streak moving</Text>
              </View>
            </View>
          ) : item.source === "coupon" ? (
            <View style={styles.priceCard}>
              <View>
                <Text style={styles.couponTitle}>Coupon available</Text>
                <Text style={styles.couponSubtitle}>{item.couponName || item.productName}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.priceCard}>
              <View>
                <Text style={styles.couponTitle}>Store offer</Text>
                <Text style={styles.couponSubtitle}>Featured promotion from {item.storeName}</Text>
              </View>
            </View>
          )}

          {item.personalizedReason ? (
            <View style={styles.reasonCard}>
              <Text style={styles.reasonLabel}>Why this is for you</Text>
              <Text style={styles.reasonText}>{item.personalizedReason}</Text>
            </View>
          ) : null}

          <View style={styles.descriptionCard}>
            <Text style={styles.sectionTitle}>Offer details</Text>
            <Text style={styles.sectionText}>
              {item.dealDescription || item.productDescription || "Open the store to see more details about this nearby offer."}
            </Text>
          </View>

          {item.storeAddress ? (
            <View style={styles.descriptionCard}>
              <Text style={styles.sectionTitle}>Store address</Text>
              <Text style={styles.sectionText}>{item.storeAddress}</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          {canAddToBasket ? (
            <TouchableOpacity
              style={[styles.secondaryButton, inBasket && styles.secondaryButtonActive]}
              activeOpacity={0.92}
              onPress={() => onAddToBasket?.(item)}
            >
              <ShoppingBasket size={18} color={inBasket ? "#fe5200" : "#FFFFFF"} strokeWidth={2.2} />
              <Text style={[styles.secondaryButtonText, inBasket && styles.secondaryButtonTextActive]}>
                {inBasket ? "Added" : "Add to basket"}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity style={styles.primaryButton} activeOpacity={0.92} onPress={() => onGoToStore(item)}>
            <Text style={styles.primaryButtonText}>Go to store</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    alignItems: "center",
  },
  closeButton: {
    alignSelf: "flex-end",
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    marginBottom: 18,
  },
  heroCard: {
    width: 160,
    height: 160,
    borderRadius: 30,
    overflow: "hidden",
    borderWidth: 4,
    borderColor: "rgba(255,255,255,0.4)",
    backgroundColor: "#FFFFFF",
  },
  heroImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  heroFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff5ee",
  },
  body: {
    padding: 20,
    paddingBottom: 120,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 14,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "800",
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
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -0.6,
  },
  subTitle: {
    marginTop: 6,
    fontSize: 15,
    color: "#64748B",
    fontWeight: "600",
  },
  storeBlock: {
    marginTop: 18,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10,
  },
  storeMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  storeName: {
    fontSize: 16,
    color: "#fe5200",
    fontWeight: "800",
  },
  storeDistance: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "600",
  },
  priceCard: {
    marginTop: 18,
    padding: 18,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  originalPrice: {
    color: "#94A3B8",
    textDecorationLine: "line-through",
    fontSize: 15,
    fontWeight: "700",
  },
  dealPrice: {
    color: "#fe5200",
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -0.8,
  },
  savingsPill: {
    backgroundColor: "#FCE7F3",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  savingsText: {
    color: "#BE185D",
    fontWeight: "900",
    fontSize: 13,
  },
  couponTitle: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  couponSubtitle: {
    marginTop: 6,
    color: "#fe5200",
    fontSize: 24,
    fontWeight: "900",
  },
  reasonCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#fff5ee",
  },
  reasonLabel: {
    color: "#fe5200",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  reasonText: {
    color: "#e04900",
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 21,
  },
  descriptionCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  sectionTitle: {
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 8,
  },
  sectionText: {
    color: "#475569",
    fontSize: 14,
    lineHeight: 21,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    gap: 12,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#fe5200",
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#0F172A",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 15,
    justifyContent: "center",
  },
  secondaryButtonActive: {
    backgroundColor: "#fff5ee",
  },
  secondaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  secondaryButtonTextActive: {
    color: "#fe5200",
  },
});
