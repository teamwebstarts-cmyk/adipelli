/**
 * StoreDealsOffersHeader — pixel-perfect hero banner for the Store Deals tab.
 *
 * Behavior contract:
 *   - The banner is driven by **real store data**, not a hardcoded default.
 *     `store` is the deal/store payload for the active Store Deals tab.
 *   - If no `store` is supplied (or it has no `bannerImageUrl` AND no
 *     `homeFeedBanner`), the entire header does NOT render — no placeholder,
 *     no "no banners" copy, no gray block.
 *   - When a banner is available, we render:
 *       • the deal-card/store image (with rounded corners, dim overlay, and
 *         the white notch row at the bottom for the coupon-strip aesthetic);
 *       • a thin top-row chip with the store name + category hint;
 *       • a bottom discount ribbon (if the deal has a percent/dollar off).
 *
 * Visual source of truth: the original `StoreDealsOffersHeader` design
 * (orange hero with white notch strip) — kept verbatim so the rest of the
 * Store Deals tab still feels familiar; only the data source is replaced.
 */
import React, { useMemo } from "react";
import { Dimensions, Image, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";

import { resolveImageUrl } from "../../services/utils";
import type { IHomeFeedBanner } from "@adipeli/shared-types/src/home";
import { useFigmaScale } from "../../hooks/useFigmaScale";
import { FIGMA_FONT } from "../../theme/fonts";

const COUPON_NOTCH = 7;
const NOTCH_DIAM = 14;

type StoreBannerLike = {
  /** Primary image (deal-card hero or store avatar). */
  bannerImageUrl?: string;
  /** Fallback image (e.g. partner / chain logo). */
  logoImageUrl?: string;
  storeName?: string;
  categoryHint?: string;
  /** Display label for the discount (e.g. "25% OFF" or "$3 OFF"). */
  discountLabel?: string;
};

type StoreDealsOffersHeaderProps = {
  /**
   * The currently selected store. When undefined, the header hides.
   * `homeFeedBanner` is used as a fallback when the store has no own
   * `bannerImageUrl` (e.g. "all stores" view).
   */
  store?: StoreBannerLike | null;
  /** Optional home-feed banner to use when `store` doesn't have one. */
  homeFeedBanner?: IHomeFeedBanner | null;
};

export function StoreDealsOffersHeader({
  store,
  homeFeedBanner,
}: StoreDealsOffersHeaderProps) {
  const width = Dimensions.get("window").width;
  const notchCount = Math.ceil(width / NOTCH_DIAM) + 2;
  const { u } = useFigmaScale();

  const resolvedImageUri = useMemo<string | undefined>(() => {
    if (store?.bannerImageUrl) return resolveImageUrl(store.bannerImageUrl);
    if (store?.logoImageUrl) return resolveImageUrl(store.logoImageUrl);
    if (homeFeedBanner?.imageUrl) return resolveImageUrl(homeFeedBanner.imageUrl);
    return undefined;
  }, [store?.bannerImageUrl, store?.logoImageUrl, homeFeedBanner?.imageUrl]);

  const storeName = store?.storeName?.trim();
  const categoryHint = store?.categoryHint?.trim();
  const discountLabel = store?.discountLabel?.trim();

  // Hide entirely when there's no real banner to show. NEVER show a
  // hardcoded default / "no banners" / gray placeholder.
  if (!resolvedImageUri) return null;

  const silhouette = useMemo(
    () => (
      <Svg width={120} height={130} viewBox="0 0 120 130" style={styles.silhouette}>
        <Path
          d="M78 18c0 9-7 16-16 16s-16-7-16-16 7-16 16-16 16 7 16 16zM44 38c-8 22-12 48-10 78h18l4-32 4 32h18c2-30-2-56-10-78-6-4-14-6-22-6s-16 2-22 6z"
          fill="rgba(255,255,255,0.92)"
        />
        <Path
          d="M88 52c8-2 14 2 16 10l8 28c1 6-3 12-9 13l-4 1"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={102} cy={48} r={18} fill="rgba(255,255,255,0.95)" />
        <Path
          d="M94 48h16M102 40v16"
          stroke="#e04900"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Svg>
    ),
    []
  );

  return (
    <View style={[styles.wrap, { width }]}>
      <View style={styles.imageLayer}>
        <Image
          source={{ uri: resolvedImageUri }}
          style={styles.bannerImage}
          resizeMode="cover"
          accessibilityLabel={
            storeName ? `${storeName} promotional banner` : "Promotional banner"
          }
        />
        <LinearGradient
          colors={["rgba(0,0,0,0.05)", "rgba(0,0,0,0.45)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.gradient}
          pointerEvents="none"
        />

        {(storeName || categoryHint) && (
          <View style={styles.topRow}>
            {storeName ? (
              <View style={styles.storeChip}>
                <Text
                  style={styles.storeChipText}
                  numberOfLines={1}
                >
                  {storeName}
                </Text>
              </View>
            ) : null}
            {categoryHint ? (
              <View style={styles.categoryChip}>
                <Text style={styles.categoryChipText} numberOfLines={1}>
                  {categoryHint}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {discountLabel ? (
          <View style={styles.discountRibbon}>
            <Text style={styles.discountText}>{discountLabel}</Text>
          </View>
        ) : null}

        <View style={styles.heroRow} pointerEvents="none">
          <View style={styles.titleBlock}>
            <Text style={styles.great}>Great</Text>
            <Text style={styles.offers}>OFFERS</Text>
          </View>
          {silhouette}
        </View>
      </View>

      <View style={[styles.notchRow, { width }]} pointerEvents="none">
        {Array.from({ length: notchCount }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.notchCircle,
              { marginLeft: i === 0 ? 0 : -COUPON_NOTCH },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "visible",
    marginTop: -10,
  },
  imageLayer: {
    height: 200,
    overflow: "hidden",
    position: "relative",
  },
  bannerImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
  },
  topRow: {
    position: "absolute",
    top: 12,
    left: 14,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  storeChip: {
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: "60%",
  },
  storeChipText: {
    color: "#101010",
    fontSize: 12,
    fontFamily: FIGMA_FONT.semibold,
  },
  categoryChip: {
    backgroundColor: "rgba(254,82,0,0.92)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  categoryChipText: {
    color: "#ffffff",
    fontSize: 11,
    fontFamily: FIGMA_FONT.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  discountRibbon: {
    position: "absolute",
    right: 14,
    top: 50,
    backgroundColor: "#fe5200",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
  },
  discountText: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: FIGMA_FONT.semibold,
    letterSpacing: 0.4,
  },
  heroRow: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 18,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  titleBlock: {
    flex: 1,
    paddingBottom: 4,
  },
  great: {
    color: "rgba(255,255,255,0.95)",
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    marginBottom: -4,
  },
  offers: {
    color: "#FFFFFF",
    fontSize: 44,
    fontWeight: "900",
    letterSpacing: -1.2,
    lineHeight: 48,
  },
  silhouette: {
    marginRight: -8,
    marginBottom: -8,
  },
  notchRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-start",
    height: NOTCH_DIAM / 2 + 2,
    marginTop: -(NOTCH_DIAM / 2 + 2),
    marginBottom: 0,
  },
  notchCircle: {
    width: NOTCH_DIAM,
    height: NOTCH_DIAM,
    borderRadius: NOTCH_DIAM / 2,
    backgroundColor: "#F8FAFC",
  },
});
