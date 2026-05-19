import React from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { Handshake, Tag } from "lucide-react-native";
import { DEALS_C, u } from "./storeAdCreatorTheme";

type Variant = "noDeals" | "finishSetup";

const androidNoFontPadding = Platform.OS === "android" ? { includeFontPadding: false as const } : {};

const COPY: Record<Variant, { title: string; subtitle: string }> = {
  noDeals: {
    title: "No Deals found",
    subtitle: "Store related deal you will see here.",
  },
  finishSetup: {
    title: "Finish store setup",
    subtitle: "Complete setup in Settings, then come back here.",
  },
};

/** Figma 453:22582 — soft green halo, bright disc, handshake icon */
function DealsEmptyIcon({ sx, variant }: { sx: number; variant: Variant }) {
  const halo = u(88, sx);
  const disc = u(64, sx);
  const iconSize = u(30, sx);

  if (variant === "finishSetup") {
    return (
      <View
        style={[
          styles.iconHalo,
          {
            width: halo,
            height: halo,
            borderRadius: halo / 2,
            marginBottom: u(20, sx),
          },
        ]}
      >
        <View
          style={{
            width: disc,
            height: disc,
            borderRadius: disc / 2,
            backgroundColor: DEALS_C.emptyIconBg,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Tag size={u(26, sx)} color={DEALS_C.hint} strokeWidth={2} />
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.iconHalo,
        {
          width: halo,
          height: halo,
          borderRadius: halo / 2,
          marginBottom: u(20, sx),
        },
      ]}
    >
      <View
        style={{
          width: disc,
          height: disc,
          borderRadius: disc / 2,
          backgroundColor: DEALS_C.emptyIconDisc,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Handshake size={iconSize} color="#FFFFFF" strokeWidth={2} />
      </View>
    </View>
  );
}

/** All-deals empty state — Figma Webstart 453:22582 */
export function StoreDealsEmptyState({
  sx,
  minHeight,
  maxWidth,
  variant = "noDeals",
}: {
  sx: number;
  minHeight?: number;
  maxWidth?: number;
  variant?: Variant;
}) {
  const copy = COPY[variant];
  const contentMaxW = maxWidth ?? u(340, sx);

  return (
    <View
      style={[
        styles.root,
        {
          minHeight,
          paddingHorizontal: u(24, sx),
        },
      ]}
    >
      <DealsEmptyIcon sx={sx} variant={variant} />

      <Text
        style={[
          styles.title,
          {
            fontSize: u(20, sx),
            lineHeight: u(28, sx),
            marginBottom: u(10, sx),
            maxWidth: contentMaxW,
          },
        ]}
        {...androidNoFontPadding}
      >
        {copy.title}
      </Text>

      <Text
        style={[
          styles.subtitle,
          {
            fontSize: u(14, sx),
            lineHeight: u(20, sx),
            maxWidth: contentMaxW,
          },
        ]}
        {...androidNoFontPadding}
      >
        {copy.subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    zIndex: 1,
  },
  iconHalo: {
    backgroundColor: DEALS_C.emptyIconHalo,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: "Parkinsans_600SemiBold",
    color: DEALS_C.primaryText,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Parkinsans_400Regular",
    color: DEALS_C.primaryText,
    textAlign: "center",
  },
});
