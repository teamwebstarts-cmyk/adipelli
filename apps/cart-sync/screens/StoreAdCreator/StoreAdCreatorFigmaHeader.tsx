import React, { useCallback } from "react";
import { Image, Platform, Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import HeaderBottomAccentStrip from "../Inventory/HeaderBottomAccentStrip";
import {
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
} from "../constants/screenHeader";
import { DEALS_ASSETS, DEALS_C, u } from "./storeAdCreatorTheme";

/** Translucent status bar — header paints safe area green (matches Coffee Streak / cart screens). */
export function SpecialDealsStatusBar() {
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle("light-content");
      if (Platform.OS === "android") {
        StatusBar.setTranslucent(true);
        StatusBar.setBackgroundColor("transparent");
      }
    }, []),
  );

  return (
    <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
  );
}

type MainTab = "create" | "running";

type Props = {
  screenW: number;
  sx: number;
  insetX: number;
  headerBlockH: number;
  headerImgH: number;
  insetsTop: number;
  mainTab: MainTab;
  editingDeal: boolean;
  onBack: () => void;
  onSelectTab: (tab: MainTab) => void;
};

export function StoreAdCreatorFigmaHeader({
  screenW,
  sx,
  insetX,
  headerBlockH,
  headerImgH,
  insetsTop,
  mainTab,
  editingDeal,
  onBack,
  onSelectTab,
}: Props) {
  const tabH = u(58.539, sx);
  const underlineH = Math.max(2, u(2, sx));

  return (
    <View style={[styles.wrap, { width: screenW }]} pointerEvents="box-none">
      <View style={[styles.headerBlock, { height: headerBlockH, width: screenW }]}>
        <View style={[styles.statusFill, { height: insetsTop, width: screenW }]} />
        <Image
          source={DEALS_ASSETS.headerBg}
          style={[styles.headerBgImage, { width: screenW, height: headerBlockH }]}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(8,59,48,0.22)", "rgba(8,59,48,0)"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[styles.headerGradient, { top: insetsTop, height: Math.max(0, headerImgH - insetsTop * 0.3) }]}
        />
        <View
          style={[
            styles.overlay,
            {
              paddingTop: insetsTop,
              paddingBottom: u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx),
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={[styles.inner, { paddingHorizontal: insetX }]}>
            <View style={[styles.topRow, { marginTop: u(8, sx), marginBottom: u(6, sx) }]}>
              <Pressable
                hitSlop={14}
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={DEALS_ASSETS.backChevron}
                  style={{ height: u(15, sx), aspectRatio: 23 / 18 }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>
            </View>
            <Text
              style={[
                styles.title,
                { fontSize: u(24, sx), lineHeight: u(33, sx), marginTop: u(6, sx) },
              ]}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              Special Deals
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  marginTop: u(4, sx),
                  fontSize: u(16, sx),
                  lineHeight: u(25, sx),
                  letterSpacing: 0.32,
                  maxWidth: u(320, sx),
                },
              ]}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              Banners in Find
            </Text>
          </View>
        </View>
      </View>

      <HeaderBottomAccentStrip width={screenW} sx={sx} />

      <View style={[styles.tabBar, { height: tabH, width: screenW }]}>
        {(["create", "running"] as const).map((tab) => {
          const active = mainTab === tab;
          const label = tab === "create" ? (editingDeal ? "Edit deal" : "New deal") : "All deals";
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
                    fontFamily: active ? "Parkinsans_500Medium" : "Parkinsans_400Regular",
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

export function useStoreAdCreatorHeaderMetrics(screenW: number, insetsTop: number) {
  const sx = screenW / 428;
  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insetsTop + headerImgH;
  const accentH = u(3, sx);
  const tabH = u(58.539, sx);
  const stickyHeaderH = headerBlockH + accentH + tabH;
  const insetX = u(21.5, sx);
  return { sx, headerImgH, headerBlockH, stickyHeaderH, insetX, contentW: u(385, sx) };
}

const styles = StyleSheet.create({
  wrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: "#FFFFFF",
  },
  headerBlock: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: DEALS_C.headerGreen,
  },
  statusFill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    backgroundColor: DEALS_C.headerGreen,
  },
  headerBgImage: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 0,
  },
  headerGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 2,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3,
    justifyContent: "flex-end",
  },
  inner: {
    width: "100%",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  backHit: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  title: {
    fontFamily: "Parkinsans_700Bold",
    color: "#FFFFFF",
    textTransform: "capitalize",
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    color: "#FFFFFF",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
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
