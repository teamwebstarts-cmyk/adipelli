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

  width: number;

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

    iconSize: 36,

  },

  rewards: {

    border: CS_FIGMA.statPendingBorder,

    grad: CS_FIGMA.statGradPending,

    Icon: CsStatRewardIcon,

    iconSize: 36,

  },

  scans: {

    border: CS_FIGMA.statPendingBorder,

    grad: CS_FIGMA.statGradPending,

    Icon: CsStatScansTodayIcon,

    iconSize: 36,

  },

};



/** Figma 101:13468 — header stat tiles (120×113.164) with bundled icon badges. */

export function CoffeeStreakMiniStat({

  kind,

  value,

  label,

  sx,

  width,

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

          width,

          height,

          borderRadius: csU(10, sx),

          borderColor: t.border,

          paddingHorizontal: csU(8, sx),

          paddingVertical: csU(8, sx),

        },

        csStatShadow(),

        disabled && styles.cardDisabled,

      ]}

    >

      <LinearGradient colors={[...t.grad]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />

      <View style={styles.iconRow}>

        <Icon width={iconSize} height={iconSize} />

      </View>

      <Text style={[styles.value, { fontSize: csU(16, sx), lineHeight: csU(20, sx), marginTop: csU(4, sx) }]}>

        {value}

      </Text>

      <Text style={[styles.label, { fontSize: csU(12, sx), lineHeight: csU(16, sx), marginTop: csU(4, sx) }]}>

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

