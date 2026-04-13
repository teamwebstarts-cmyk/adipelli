import React, { useMemo } from "react";
import { StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, ShoppingCart, Sparkles } from "lucide-react-native";
import Svg, { Circle, Path } from "react-native-svg";

type DealsHubHeroHeaderProps = {
  basketCount: number;
  onBackPress: () => void;
  onBasketPress: () => void;
  showHero?: boolean;
};

export function DealsHubHeroHeader({
  basketCount,
  onBackPress,
  onBasketPress,
  showHero = true,
}: DealsHubHeroHeaderProps) {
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
          stroke="#14532D"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Svg>
    ),
    []
  );

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      <View style={[styles.headerBg, !showHero && styles.headerBgCompact]}>
        <View style={[styles.headerCircle, { top: -44, right: -20 }]} />
        <View style={[styles.headerCircle, { top: 90, left: -34 }]} />
        <View style={[styles.headerCircle, { bottom: 26, right: 34, width: 92, height: 92 }]} />
        <View style={styles.dotField} pointerEvents="none">
          {Array.from({ length: 9 }).map((_, row) =>
            Array.from({ length: 14 }).map((__, col) => (
              <View
                key={`${row}-${col}`}
                style={[
                  styles.dot,
                  {
                    left: col * 28 + (row % 2) * 14,
                    top: row * 22 + 84,
                  },
                ]}
              />
            ))
          )}
        </View>

        <SafeAreaView edges={["top"]} style={styles.safeArea}>
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={onBackPress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <ArrowLeft size={22} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.titleWrap}>
              <View style={styles.titleRow}>
                <Sparkles size={20} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.title}>Deals Hub</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.iconButton}
              onPress={onBasketPress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={basketCount ? `Basket, ${basketCount} items` : "Basket, empty"}
            >
              <ShoppingCart size={22} color="#FFFFFF" strokeWidth={2.2} />
              {basketCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{basketCount > 99 ? "99+" : String(basketCount)}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>

          {showHero ? (
            <View style={styles.heroRow}>
              <View style={styles.heroTextWrap}>
                <Text style={styles.great}>Great</Text>
                <Text style={styles.offers}>OFFERS</Text>
              </View>
              {silhouette}
            </View>
          ) : null}
        </SafeAreaView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  headerBg: {
    backgroundColor: "#166534",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: "hidden",
    position: "relative",
    paddingBottom: 10,
  },
  headerBgCompact: {
    paddingBottom: 18,
  },
  headerCircle: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  dotField: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.18,
  },
  dot: {
    position: "absolute",
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
  },
  safeArea: {
    paddingTop: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    minHeight: 56,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.32)",
  },
  titleWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
    textAlign: "center",
  },
  badge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: "#166534",
  },
  badgeText: {
    color: "#166534",
    fontSize: 10,
    fontWeight: "800",
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingLeft: 24,
    paddingRight: 10,
    paddingTop: 10,
  },
  heroTextWrap: {
    flex: 1,
    paddingBottom: 6,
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
    marginRight: -4,
    marginBottom: -8,
  },
});
