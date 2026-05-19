import { StyleSheet } from "react-native";

export const FIGMA_W = 428;

export const DEALS_C = {
  headerGreen: "#083b30",
  accentYellow: "#ffc508",
  screenBg: "#FFFFFF",
  primaryText: "#070606",
  label: "#282727",
  hint: "#9f9e9e",
  context: "#7c7c7c",
  tabInactive: "#696969",
  placeholder: "#c7c7c7",
  fieldBorder: "#dddddd",
  uploadBorder: "#04c129",
  uploadIconBg: "rgba(4, 193, 41, 0.06)",
  uploadIconBorder: "rgba(4, 193, 41, 0.08)",
  /** Figma 453:22582 — no-deals icon halo + disc */
  emptyIconBg: "rgba(4, 193, 41, 0.1)",
  emptyIconHalo: "rgba(4, 193, 41, 0.12)",
  emptyIconDisc: "#04c129",
  warningBg: "#fff6e9",
  warningBorder: "#b75f12",
  warningText: "#b75f12",
  divider: "#ebebeb",
  livePill: "rgba(4, 193, 41, 0.15)",
  liveText: "#0b5d1b",
  upcomingPill: "#E0F2FE",
  upcomingText: "#0369A1",
  endedPill: "#F4F4F4",
  endedText: "#696969",
  editBg: "rgba(4, 193, 41, 0.06)",
  deleteBg: "#ffeded",
} as const;

export const DEALS_ASSETS = {
  /** 192pt receipt-scan / special-deals band (Figma 101:13203). */
  headerBg: require("../../assets/images/cart/header-bg.png"),
  bodyGradientBg: require("../../assets/images/cart/body-gradient-bg.png"),
  backChevron: require("../../assets/images/cart/back-chevron-figma.png"),
} as const;

export function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

export function fieldShadow(opacity = 0.25) {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: opacity,
    shadowRadius: 45,
    elevation: 5,
  };
}

export function formatDealDateTime(d: Date): string {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const y = d.getFullYear();
  const time = d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  return `${m}-${day}-${y}, ${time}`;
}

export const dealsSharedStyles = StyleSheet.create({
  sectionTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: DEALS_C.primaryText,
    textTransform: "capitalize",
  },
  sectionHint: {
    fontFamily: "Parkinsans_400Regular",
    color: DEALS_C.hint,
  },
  fieldLabel: {
    fontFamily: "Parkinsans_400Regular",
    color: DEALS_C.label,
    letterSpacing: 0.16,
  },
  input: {
    fontFamily: "Parkinsans_400Regular",
    color: DEALS_C.primaryText,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: DEALS_C.fieldBorder,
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
    color: DEALS_C.headerGreen,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
