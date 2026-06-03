import React from "react";

import { Pressable, StyleSheet, Text, View } from "react-native";

import { LinearGradient } from "expo-linear-gradient";

import {

  CsStatActiveIcon,

  CsStatRewardIcon,

  CsStatScansTodayIcon,

} from "./coffeeStreakAssets";

import { CS_FIGMA, csStatShadow, csU } from "./coffeeStreakFigmaTheme";



type Kind = "active" | "rewards" | "scans";



type Props = {

  kind: Kind;

  value: number;

  label: string;

  sx: number;

  height: number;

  onPress: () => void;

  disabled?: boolean;

};



const TOKENS: Record<

  Kind,

  {

    border: string;

    grad: readonly [string, string];

    Icon: React.ComponentType<{ width?: number; height?: number }>;

    iconSize: number;

  }

> = {

  active: {

    border: CS_FIGMA.statGreenBorder,

    grad: CS_FIGMA.statGradGreen,

    Icon: CsStatActiveIcon,

    iconSize: 36.697,

  },

  rewards: {

    border: CS_FIGMA.statGreenBorder,

    grad: CS_FIGMA.statGradGreen,

    Icon: CsStatRewardIcon,

    iconSize: 36.697,

  },

  scans: {

    border: CS_FIGMA.statPendingBorder,

    grad: CS_FIGMA.statGradPending,

    Icon: CsStatScansTodayIcon,

    iconSize: 36.697,

  },

};



/** Figma 101:13468 — header stat tiles (120×113.164) with bundled icon badges. */

export function CoffeeStreakMiniStat({

  kind,

  value,

  label,

  sx,

  height,

  onPress,

  disabled = false,

}: Props) {

  const t = TOKENS[kind];

  const { Icon } = t;

  const iconSize = csU(t.iconSize, sx);



  return (

    <Pressable

      onPress={onPress}

      disabled={disabled}

      accessibilityRole="button"

      accessibilityState={{ disabled }}

      style={[

        styles.card,

        {

          flex: 1,

          minWidth: 0,

          height,

          borderRadius: csU(10, sx),

          borderColor: t.border,

          paddingHorizontal: csU(10, sx),

          paddingTop: csU(10, sx),

          paddingBottom: csU(8, sx),

        },

        csStatShadow(),

        disabled && styles.cardDisabled,

      ]}

    >

      <LinearGradient colors={[...t.grad]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />

      <View style={[styles.iconRow, { minHeight: iconSize }]}>

        <Icon width={iconSize} height={iconSize} />

      </View>

      <Text style={[styles.value, { fontSize: csU(18, sx), lineHeight: csU(22, sx), marginTop: csU(8, sx) }]}>

        {value}

      </Text>

      <Text
        style={[styles.label, { fontSize: csU(13, sx), lineHeight: csU(18, sx), marginTop: csU(2, sx) }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {label}
      </Text>

    </Pressable>

  );

}



const styles = StyleSheet.create({

  card: {

    borderWidth: 1,

    overflow: "hidden",

    justifyContent: "flex-start",

    backgroundColor: "#FFFFFF",

  },

  cardDisabled: {

    opacity: 0.55,

  },

  iconRow: {

    width: "100%",

    flexDirection: "row",

    justifyContent: "flex-end",

  },

  value: {

    fontFamily: "Parkinsans_600SemiBold",

    color: CS_FIGMA.primaryText,

  },

  label: {

    fontFamily: "Parkinsans_400Regular",

    color: CS_FIGMA.hint,

    textTransform: "capitalize",

  },

});

