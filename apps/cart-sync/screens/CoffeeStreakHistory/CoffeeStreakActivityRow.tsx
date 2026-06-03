import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { CS_FIGMA, csU } from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import {
  CsActivityRowFlameIcon,
  CsCustomRewardTrophyIcon,
} from "../CoffeeStreakProgram/coffeeStreakAssets";
import { ProductDetailShadowCard } from "../Inventory/ProductDetailShadowCard";
import type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";

const androidNoFontPadding = Platform.OS === "android" ? { includeFontPadding: false as const } : {};

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type Props = {
  tab: CoffeeStreakHistoryTab;
  customerName: string;
  streakDay?: number;
  sx: number;
  contentW?: number;
  marginTop: number;
  metaLine: string;
  storeName?: string;
};

/** Figma 606:874 · 606:969 · 607:1056 — activity list row */
export function CoffeeStreakActivityRow({
  tab,
  customerName,
  streakDay,
  sx,
  contentW,
  marginTop,
  metaLine,
  storeName,
}: Props) {
  const initials = initialsFromName(customerName || "?");
  const avatar = csU(45, sx);
  const radius = csU(10, sx);

  return (
    <ProductDetailShadowCard
      shadow="soft"
      sx={sx}
      style={{ alignSelf: "stretch", marginTop }}
      surfaceStyle={[
        styles.cardSurface,
        {
          borderRadius: radius,
          borderColor: CS_FIGMA.cardBorder,
          minHeight: csU(98, sx),
        },
      ]}
    >
      <View style={[styles.rowInner, { paddingHorizontal: csU(15, sx), paddingVertical: csU(18, sx) }]}>
        <View
          style={[
            styles.avatarRing,
            {
              width: avatar,
              height: avatar,
              borderRadius: csU(8, sx),
              marginRight: csU(15, sx),
            },
          ]}
        >
          <LinearGradient
            colors={tab === "rewards" ? CS_FIGMA.avatarGradReward : CS_FIGMA.avatarGradGreen}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFillObject, { borderRadius: csU(8, sx) }]}
          />
          <Text
            style={[
              styles.initials,
              {
                fontSize: csU(16, sx),
                color: tab === "rewards" ? CS_FIGMA.rowTagRewardText : CS_FIGMA.rowTagActiveText,
              },
            ]}
            {...androidNoFontPadding}
          >
            {initials}
          </Text>
        </View>

        <View style={styles.body}>
          <Text
            style={[styles.name, { fontSize: csU(18, sx), lineHeight: csU(24, sx) }]}
            numberOfLines={1}
            {...androidNoFontPadding}
          >
            {customerName}
          </Text>
          <Text
            style={[styles.meta, { fontSize: csU(14, sx), lineHeight: csU(20, sx), marginTop: csU(2, sx) }]}
            numberOfLines={1}
            {...androidNoFontPadding}
          >
            {metaLine}
          </Text>
          {storeName ? (
            <Text
              style={[styles.store, { fontSize: csU(12, sx), lineHeight: csU(20, sx) }]}
              numberOfLines={1}
              {...androidNoFontPadding}
            >
              {storeName}
            </Text>
          ) : null}
        </View>

        <View style={styles.rightContent}>
          {tab === "active" ? (
            <View style={styles.activeRight}>
              <CsActivityRowFlameIcon width={csU(15, sx)} height={csU(19, sx)} />
              <Text style={[styles.activeRightText, { fontSize: csU(14, sx) }]} {...androidNoFontPadding}>
                Day {streakDay}
              </Text>
            </View>
          ) : tab === "rewards" ? (
            <View style={styles.rewardRight}>
              <CsCustomRewardTrophyIcon width={csU(14, sx)} height={csU(14, sx)} style={{ marginRight: csU(4, sx) }} />
              <Text style={[styles.rewardRightText, { fontSize: csU(14, sx) }]} {...androidNoFontPadding}>
                Rewards
              </Text>
            </View>
          ) : (
            <View style={styles.todayRight}>
              <Text style={[styles.todayRightText, { fontSize: csU(14, sx) }]} {...androidNoFontPadding}>
                Today
              </Text>
            </View>
          )}
        </View>
      </View>
    </ProductDetailShadowCard>
  );
}

const styles = StyleSheet.create({
  cardSurface: {
    alignSelf: "stretch",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    overflow: "hidden",
  },
  rowInner: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatarRing: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
  },
  initials: {
    fontFamily: "Parkinsans_600SemiBold",
    zIndex: 1,
  },
  body: {
    flex: 1,
    minWidth: 0,
    justifyContent: "flex-start",
    paddingTop: 1,
  },
  name: {
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.primaryText,
    textTransform: "capitalize",
  },
  meta: {
    fontFamily: "Parkinsans_400Regular",
    color: "#666666",
  },
  store: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.muted,
  },
  rightContent: {
    marginLeft: 12,
    alignItems: "flex-end",
    justifyContent: "flex-start",
    paddingTop: 2,
  },
  activeRight: {
    alignItems: "center",
  },
  activeRightText: {
    color: CS_FIGMA.liveGreen,
    fontFamily: "Parkinsans_400Regular",
    marginTop: 2,
    textTransform: "capitalize",
  },
  rewardRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  rewardRightText: {
    color: CS_FIGMA.accentYellow,
    fontFamily: "Parkinsans_400Regular",
    textTransform: "capitalize",
  },
  todayRight: {
    justifyContent: "center",
  },
  todayRightText: {
    color: CS_FIGMA.liveGreen,
    fontFamily: "Parkinsans_400Regular",
    textTransform: "capitalize",
  },
});
