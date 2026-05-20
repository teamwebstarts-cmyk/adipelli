import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import {
  CsTabFlameIcon,
  CsTabScansIcon,
  CsTabTrophyIcon,
} from "../CoffeeStreakProgram/coffeeStreakAssets";
import { CS_FIGMA, csU } from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";
import type { CoffeeStreakHistoryTab } from "./coffeeStreakHistoryTypes";

const TABS: {
  key: CoffeeStreakHistoryTab;
  label: string;
  Icon: React.ComponentType<{ width?: number; height?: number; color?: string }>;
}[] = [
    { key: "active", label: "Active", Icon: CsTabFlameIcon },
    { key: "rewards", label: "Rewards", Icon: CsTabTrophyIcon },
    { key: "scans", label: "Today", Icon: CsTabScansIcon },
  ];

type Props = {
  screenW: number;
  sx: number;
  tab: CoffeeStreakHistoryTab;
  onSelect: (tab: CoffeeStreakHistoryTab) => void;
};

/** Figma 101:13495 — Activity tab bar below header accent. */
export function CoffeeStreakActivityTabBar({ screenW, sx, tab, onSelect }: Props) {
  const tabH = csU(58.539, sx);
  const underlineW = screenW / 3;
  const iconSize = csU(18, sx);

  return (
    <View style={[styles.bar, { height: tabH, width: screenW }, csTabShadow()]}>
      {TABS.map(({ key, label, Icon }) => {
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
            <View style={{ opacity: active ? 1 : 0.5 }}>
              <Icon width={iconSize} height={iconSize} />
            </View>
            <Text
              style={[
                styles.label,
                {
                  fontSize: csU(14, sx),
                  lineHeight: csU(18, sx),
                  marginTop: csU(4, sx),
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
