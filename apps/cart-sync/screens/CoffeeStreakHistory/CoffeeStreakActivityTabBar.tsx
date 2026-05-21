import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CS_FIGMA, csU } from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";

const TABS: { key: CoffeeStreakHistoryTab; label: string }[] = [
  { key: "active", label: "Active" },
  { key: "rewards", label: "Rewards" },
  { key: "scans", label: "Today" },
];

type Props = {
  screenW: number;
  sx: number;
  tab: CoffeeStreakHistoryTab;
  onSelect: (tab: CoffeeStreakHistoryTab) => void;
};

/** Figma 101:13495 — Activity tab bar (text only, no icons). */
export function CoffeeStreakActivityTabBar({ screenW, sx, tab, onSelect }: Props) {
  const tabH = csU(48, sx);
  const underlineW = screenW / 3;

  return (
    <View style={[styles.bar, { height: tabH, width: screenW }, csTabShadow()]}>
      {TABS.map(({ key, label }) => {
        const active = tab === key;
        const tint = active ? CS_FIGMA.headerGreen : CS_FIGMA.tabInactive;
        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            style={styles.cell}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[
                styles.label,
                {
                  fontSize: csU(14, sx),
                  lineHeight: csU(18, sx),
                  color: tint,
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
                    marginTop: csU(6, sx),
                    height: csU(2, sx),
                  },
                ]}
              />
            ) : (
              <View style={{ height: csU(8, sx) }} />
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
    paddingTop: 6,
  },
  label: {
    textAlign: "center",
    textTransform: "capitalize",
  },
  underline: {
    backgroundColor: CS_FIGMA.headerGreen,
  },
});
