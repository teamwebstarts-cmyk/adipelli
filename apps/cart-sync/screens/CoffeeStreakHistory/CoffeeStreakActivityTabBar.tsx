import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Flame, Trophy, TrendingUp, type LucideIcon } from "lucide-react-native";
import { CS_FIGMA, csU } from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";

const TABS: { key: CoffeeStreakHistoryTab; label: string; Icon: LucideIcon }[] = [
  { key: "active", label: "Active", Icon: Flame },
  { key: "rewards", label: "Rewards", Icon: Trophy },
  { key: "scans", label: "Today", Icon: TrendingUp },
];

type Props = {
  screenW: number;
  sx: number;
  tab: CoffeeStreakHistoryTab;
  onSelect: (tab: CoffeeStreakHistoryTab) => void;
};

/** Figma Activity — three underline tabs below header accent */
export function CoffeeStreakActivityTabBar({ screenW, sx, tab, onSelect }: Props) {
  const tabH = csU(58.539, sx);
  const underlineW = screenW / 3;

  return (
    <View style={[styles.bar, { height: tabH, width: screenW }, csTabShadow()]}>
      {TABS.map(({ key, label, Icon }) => {
        const active = tab === key;
        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            style={styles.cell}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Icon
              size={csU(18, sx)}
              color={active ? CS_FIGMA.headerGreen : CS_FIGMA.tabInactive}
              strokeWidth={active ? 2.4 : 2}
            />
            <Text
              style={[
                styles.label,
                {
                  fontSize: csU(14, sx),
                  lineHeight: csU(18, sx),
                  marginTop: csU(4, sx),
                  color: active ? CS_FIGMA.headerGreen : CS_FIGMA.tabInactive,
                  fontFamily: active ? "Parkinsans_500Medium" : "Parkinsans_400Regular",
                },
              ]}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              {label}
            </Text>
            {active ? (
              <View
                style={[
                  styles.underline,
                  {
                    width: underlineW,
                    marginTop: csU(8, sx),
                    height: csU(2, sx),
                  },
                ]}
              />
            ) : (
              <View style={{ height: csU(10, sx) }} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

function csTabShadow() {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 5,
  };
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    zIndex: 10,
  },
  cell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 8,
  },
  label: {
    textAlign: "center",
  },
  underline: {
    backgroundColor: CS_FIGMA.headerGreen,
  },
});
