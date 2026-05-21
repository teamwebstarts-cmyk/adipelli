import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import {
  AppScreenHeader,
  AppScreenStatusBar,
  useAppScreenHeaderMetrics,
} from "../components/AppScreenHeader";
import { DEALS_C, u } from "./storeAdCreatorTheme";

/** Re-export for callers that import the status bar from this module. */
export { AppScreenStatusBar as SpecialDealsStatusBar };

type MainTab = "create" | "running";

type Props = {
  /** Kept for backwards compatibility; values now come from `useAppScreenHeaderMetrics`. */
  screenW?: number;
  sx: number;
  insetX?: number;
  headerBlockH?: number;
  headerImgH?: number;
  insetsTop?: number;
  mainTab: MainTab;
  editingDeal: boolean;
  onBack: () => void;
  onSelectTab: (tab: MainTab) => void;
};

export function StoreAdCreatorFigmaHeader({
  sx,
  mainTab,
  editingDeal,
  onBack,
  onSelectTab,
}: Props) {
  const tabH = u(58.539, sx);
  const underlineH = Math.max(2, u(2, sx));

  return (
    <View pointerEvents="box-none">
      <AppScreenHeader
        title="Special Deals"
        subtitle="Banners in Find"
        onBack={onBack}
      />

      <View style={[styles.tabBar, { height: tabH }]}>
        {(["create", "running"] as const).map((tab) => {
          const active = mainTab === tab;
          const label =
            tab === "create" ? (editingDeal ? "Edit deal" : "New deal") : "All deals";
          return (
            <Pressable
              key={tab}
              onPress={() => onSelectTab(tab)}
              style={styles.tabCell}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  styles.tabLabel,
                  {
                    fontSize: u(16, sx),
                    lineHeight: u(20, sx),
                    color: active ? DEALS_C.headerGreen : DEALS_C.tabInactive,
                    fontFamily: active
                      ? "Parkinsans_500Medium"
                      : "Parkinsans_400Regular",
                  },
                ]}
              >
                {label}
              </Text>
              {active ? (
                <View
                  style={[
                    styles.tabUnderline,
                    {
                      height: underlineH,
                      backgroundColor: DEALS_C.headerGreen,
                    },
                  ]}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Backwards-compatible metric hook that mirrors the shared one + tab-bar height. */
export function useStoreAdCreatorHeaderMetrics(
  screenW: number,
  insetsTop: number,
) {
  const metrics = useAppScreenHeaderMetrics(screenW, insetsTop);
  const tabH = u(58.539, metrics.sx);
  return {
    ...metrics,
    stickyHeaderH: metrics.stickyHeaderH + tabH,
  };
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
    zIndex: 10,
  },
  tabCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  tabLabel: {
    textAlign: "center",
  },
  tabUnderline: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
});
