import React, { useMemo } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";

const COUPON_NOTCH = 7;
const NOTCH_DIAM = 14;

export function StoreDealsOffersHeader() {
  const width = Dimensions.get("window").width;
  const notchCount = Math.ceil(width / NOTCH_DIAM) + 2;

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
    <View style={[styles.wrap, { width }]}>
      <LinearGradient
        colors={["#15803D", "#166534", "#14532D"]}
        locations={[0, 0.45, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.4, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.dotField} pointerEvents="none">
          {Array.from({ length: 9 }).map((_, row) =>
            Array.from({ length: 14 }).map((__, col) => (
              <View
                key={`${row}-${col}`}
                style={[
                  styles.dot,
                  {
                    left: col * 28 + (row % 2) * 14,
                    top: row * 22,
                  },
                ]}
              />
            ))
          )}
        </View>

        <View style={styles.heroRow}>
          <View style={styles.titleBlock}>
            <Text style={styles.great}>Great</Text>
            <Text style={styles.offers}>OFFERS</Text>
          </View>
          {silhouette}
        </View>
      </LinearGradient>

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
  gradient: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 22,
    overflow: "hidden",
  },
  dotField: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.2,
  },
  dot: {
    position: "absolute",
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 10,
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
