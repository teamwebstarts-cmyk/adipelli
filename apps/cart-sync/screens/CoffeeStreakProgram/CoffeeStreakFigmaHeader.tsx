import React from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import HeaderBottomAccentStrip from "../Inventory/HeaderBottomAccentStrip";
import {
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
} from "../constants/screenHeader";
import { CS_FIGMA, CS_FIGMA_ASSETS, CS_FIGMA_W, csU } from "./coffeeStreakFigmaTheme";

type Props = {
  screenW: number;
  sx: number;
  insetX: number;
  headerBlockH: number;
  headerImgH: number;
  insetsTop: number;
  title?: string;
  subtitle?: string;
};

export function CoffeeStreakFigmaHeader({
  screenW,
  sx,
  insetX,
  headerBlockH,
  headerImgH,
  insetsTop,
  title = "Coffee Streak",
  subtitle = "7-day streak → free drink",
}: Props) {
  const navigation = useNavigation();

  return (
    <View style={[styles.wrap, { width: screenW }]} pointerEvents="box-none">
      <View style={[styles.headerBlock, { height: headerBlockH }]}>
        <View style={[styles.statusFill, { height: insetsTop, width: screenW }]} />
        <View style={[styles.imageWell, { width: screenW, height: headerImgH }]}>
          <Image
            source={CS_FIGMA_ASSETS.headerBg}
            style={{ width: screenW, height: headerImgH }}
            resizeMode="stretch"
            accessibilityIgnoresInvertColors
          />
        </View>
        <View
          style={[
            styles.overlay,
            {
              paddingTop: insetsTop,
              paddingBottom: csU(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx),
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={[styles.inner, { paddingHorizontal: insetX }]}>
            <View style={[styles.topRow, { marginTop: csU(8, sx), marginBottom: csU(6, sx) }]}>
              <Pressable
                hitSlop={14}
                onPress={() => navigation.goBack()}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={[styles.backHit, { marginLeft: csU(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={CS_FIGMA_ASSETS.backChevron}
                  style={{ height: csU(15, sx), aspectRatio: 23 / 18 }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>
            </View>
            <Text
              style={[
                styles.title,
                { fontSize: csU(24, sx), lineHeight: csU(33, sx), marginTop: csU(6, sx) },
              ]}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              {title}
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  marginTop: csU(4, sx),
                  fontSize: csU(16, sx),
                  lineHeight: csU(25, sx),
                  letterSpacing: 0.32,
                  maxWidth: csU(320, sx),
                },
              ]}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              {subtitle}
            </Text>
          </View>
        </View>
      </View>
      <HeaderBottomAccentStrip width={screenW} sx={sx} />
    </View>
  );
}

export function useCoffeeStreakHeaderMetrics(screenW: number, insetsTop: number) {
  const sx = screenW / CS_FIGMA_W;
  const headerImgH = csU(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insetsTop + headerImgH;
  const accentH = csU(3, sx);
  const insetX = csU(21.5, sx);
  const contentW = csU(385, sx);
  const stickyHeaderH = headerBlockH + accentH;
  return { sx, headerImgH, headerBlockH, stickyHeaderH, insetX, contentW };
}

const styles = StyleSheet.create({
  wrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: CS_FIGMA.screenBg,
  },
  headerBlock: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: CS_FIGMA.headerGreen,
  },
  statusFill: {
    backgroundColor: CS_FIGMA.headerGreen,
  },
  imageWell: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  inner: {
    width: "100%",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  backHit: {
    alignSelf: "flex-start",
    paddingVertical: 2,
    paddingRight: 12,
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
});
