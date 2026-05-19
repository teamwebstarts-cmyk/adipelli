import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Flame, Trophy, TrendingUp, type LucideIcon } from "lucide-react-native";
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
};

const TOKENS: Record<
  Kind,
  { border: string; grad: readonly [string, string]; iconBg: string; Icon: LucideIcon; iconColor: string }
> = {
  active: {
    border: CS_FIGMA.statGreenBorder,
    grad: CS_FIGMA.statGradGreen,
    iconBg: "rgba(4, 193, 41, 0.12)",
    Icon: Flame,
    iconColor: CS_FIGMA.headerGreen,
  },
  rewards: {
    border: CS_FIGMA.statPendingBorder,
    grad: CS_FIGMA.statGradPending,
    iconBg: "rgba(255, 197, 8, 0.15)",
    Icon: Trophy,
    iconColor: CS_FIGMA.warningText,
  },
  scans: {
    border: CS_FIGMA.statGreenBorder,
    grad: CS_FIGMA.statGradGreen,
    iconBg: "rgba(4, 193, 41, 0.12)",
    Icon: TrendingUp,
    iconColor: CS_FIGMA.headerGreen,
  },
};

export function CoffeeStreakMiniStat({ kind, value, label, sx, width, height, onPress }: Props) {
  const t = TOKENS[kind];
  const { Icon } = t;
  const iconWell = csU(28, sx);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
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
      ]}
    >
      <LinearGradient colors={[...t.grad]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <View style={styles.iconRow}>
        <View
          style={[
            styles.iconWell,
            {
              width: iconWell,
              height: iconWell,
              borderRadius: csU(8, sx),
              backgroundColor: t.iconBg,
              borderColor: t.border,
            },
          ]}
        >
          <Icon size={csU(15, sx)} color={t.iconColor} strokeWidth={2.2} />
        </View>
      </View>
      <Text
        style={[
          styles.value,
          { fontSize: csU(22, sx), lineHeight: csU(28, sx), marginTop: csU(6, sx) },
        ]}
      >
        {value}
      </Text>
      <Text style={[styles.label, { fontSize: csU(11, sx), lineHeight: csU(14, sx), marginTop: csU(4, sx) }]}>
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
  },
  iconRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  iconWell: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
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
