import { StyleSheet } from "react-native";

export const CS_FIGMA_W = 428;

/** Webstart tokens — Figma 101:13435 Coffee Streak Program (see coffeeStreakAssets CS_FIGMA_NODES). */
export const CS_FIGMA = {
  headerGreen: "#083b30",
  accentYellow: "#ffc508",
  screenBg: "#FFFFFF",
  primaryText: "#070606",
  label: "#282727",
  hint: "#9f9e9e",
  muted: "#696969",
  fieldBorder: "#dddddd",
  cardBorder: "#efefef",
  liveGreen: "#04c129",
  livePill: "rgba(4, 193, 41, 0.15)",
  liveText: "#0b5d1b",
  programActiveBg: "rgba(4, 193, 41, 0.08)",
  programActiveBorder: "rgba(4, 193, 41, 0.33)",
  configuredBadgeBg: "#E8F5E9",
  configuredBadgeBorder: "rgba(4, 193, 41, 0.2)",
  configuredBadgeText: "#083b30",
  warningBg: "#fff6e9",
  warningBorder: "#b75f12",
  warningText: "#b75f12",
  statPendingBorder: "rgba(255, 197, 8, 0.35)",
  statGreenBorder: "rgba(4, 193, 41, 0.28)",
  statGradGreen: ["#ffffff", "#e3f8e6"] as const,
  statGradPending: ["#ffffff", "#fff5cd"] as const,
  /** Activity empty states — Figma 101:13556 / 101:13093 / 101:13153 */
  emptyIconHalo: "rgba(4, 193, 41, 0.12)",
  emptyIconDisc: "#04c129",
  tabInactive: "#696969",
  /** Activity list rows — Figma 606:874 / 606:969 / 607:1056 */
  rowTagActiveBg: "rgba(4, 193, 41, 0.15)",
  rowTagActiveText: "#0b5d1b",
  rowTagActiveBorder: "rgba(4, 193, 41, 0.33)",
  rowTagRewardBg: "rgba(255, 197, 8, 0.15)",
  rowTagRewardText: "#b75f12",
  rowTagRewardBorder: "rgba(255, 197, 8, 0.35)",
  rowTagScanBg: "rgba(4, 193, 41, 0.15)",
  rowTagScanText: "#0b5d1b",
  rowTagScanBorder: "rgba(4, 193, 41, 0.33)",
  rowAccentGreen: "#04c129",
  rowAccentYellow: "#ffc508",
  avatarGradGreen: ["#ffffff", "#e3f8e6"] as const,
  avatarGradReward: ["#ffffff", "#fff5cd"] as const,
} as const;

export const CS_FIGMA_ASSETS = {
  headerBg: require("../../assets/images/cart/header-bg.png"),
  bodyGradientBg: require("../../assets/images/cart/body-gradient-bg.png"),
  backChevron: require("../../assets/images/cart/back-chevron-figma.png"),
} as const;

export function csU(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

export function csCardShadow(opacity = 0.43) {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: opacity,
    shadowRadius: 45,
    elevation: 5,
  };
}

export function csStatShadow() {
  return {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.01,
    shadowRadius: 10,
    elevation: 2,
  };
}

export const csSharedStyles = StyleSheet.create({
  sectionKicker: {
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.primaryText,
    textTransform: "capitalize",
  },
  cardTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: CS_FIGMA.primaryText,
  },
  body: {
    fontFamily: "Parkinsans_400Regular",
    color: CS_FIGMA.hint,
  },
  ctaLabel: {
    fontFamily: "Parkinsans_500Medium",
    color: "#FFFFFF",
    textTransform: "uppercase",
    letterSpacing: 1,
    zIndex: 1,
  },
  secondaryCtaLabel: {
    fontFamily: "Parkinsans_500Medium",
    color: CS_FIGMA.headerGreen,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});

/** Figma 101:13093 — empty Rewards scan CTA width (compact, not full content row). */
export const CS_EMPTY_REWARDS_CTA_W_PT = 246;
export const CS_STAT_CARD_W_PT = 120;
export const CS_STAT_CARD_H_PT = 113.164;
export const CS_STAT_CARD_GAP_PT = 12.5;
