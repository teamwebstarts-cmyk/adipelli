import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { colors } from "../../theme/colors";
import { styles } from "./styles";

const { width: screenWidth } = Dimensions.get("window");

/** Mint background gradient — same on all auth screens */
export const MINT_GRADIENT = [
  "#E8F8F0",
  "#F0FDF4",
  "#DCFCE7",
  "#E6FEF5",
] as const;

export const MINT_GRADIENT_LOCATIONS = [0, 0.35, 0.72, 1] as const;

/** Primary CTA (Sign in, Submit, etc.) — matches app theme (LoadingScreen, BottomBar) */
export const PRIMARY_CTA_GRADIENT = [
  colors.primaryLight,
  colors.primary,
  colors.primaryDark,
] as const;

export const PRIMARY_CTA_LOCATIONS = [0, 0.5, 1] as const;

export const AUTH_FOCUS = colors.primary;
export const AUTH_LINK = colors.primary;
export const AUTH_ICON_MUTED = "#9CA3AF";

/** Bokeh circles — shared across auth */
export function AuthStaticDecoration() {
  const circles = [
    { size: 220, top: -80, left: -90, opacity: 0.14 },
    { size: 180, top: 120, right: -70, opacity: 0.1 },
    { size: 140, top: 320, left: -50, opacity: 0.09 },
    { size: 200, bottom: 80, right: -60, opacity: 0.11 },
    { size: 160, bottom: -40, left: 20, opacity: 0.08 },
    { size: 120, top: 60, left: screenWidth * 0.55, opacity: 0.06 },
  ];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {circles.map((circle, index) => (
        <View
          key={index}
          style={[
            styles.decorCircle,
            {
              width: circle.size,
              height: circle.size,
              borderRadius: circle.size / 2,
              top: circle.top,
              left: circle.left,
              right: circle.right,
              bottom: circle.bottom,
              opacity: circle.opacity,
            },
          ]}
        />
      ))}
    </View>
  );
}
