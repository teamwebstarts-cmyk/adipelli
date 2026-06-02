/**

 * Unified app screen header — single source of truth for the green hero header

 * shared by Settings, Coffee Streak, Cart, Inventory, Dashboard, etc.

 *

 * Locked chrome (identical on every screen — see screenHeader.ts):

 *   - Status bar:  light-content, transparent, translucent

 *   - Back arrow:  marginLeft 4pt, height 15pt, aspect 23/18, top offset 62.93→12.93pt from band

 *   - Title:       24pt / 33pt line-height, Parkinsans_700Bold, capitalize, white

 *   - Subtitle:    14pt / 25pt line-height, Inter_400Regular, white

 *   - Gaps:        arrow → title 8pt, title → subtitle 2pt, subtitle → extras 18pt

 *   - Bottom pad:  18pt (when no extras)

 *

 * Screens with extra content (stat cards, tabs, search) grow the band downward

 * via `extraBandHeightPt` and pass that content as `extras`. The locked chrome

 * above never changes layout — only the band height grows.

 */



import React, { useCallback } from "react";

import {

  Image,

  Platform,

  Pressable,

  StatusBar,

  StyleSheet,

  Text,

  View,

  useWindowDimensions,

  type ImageSourcePropType,

  type StyleProp,

  type ViewStyle,

} from "react-native";

import { useFocusEffect, useNavigation } from "@react-navigation/native";

import { useSafeAreaInsets } from "react-native-safe-area-context";



import {

  FIGMA_CART_HEADER_BACK_ICON_H_PT,

  FIGMA_CART_HEADER_BACK_ROW_H_PT,

  FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT,

  FIGMA_CART_HEADER_BOTTOM_PAD_PT,

  FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT,

  FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT,

  FIGMA_CART_HEADER_SUBTITLE_LINE_PT,

  FIGMA_CART_HEADER_SUBTITLE_SIZE_PT,

  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,

  FIGMA_CART_HEADER_TITLE_LINE_PT,

  FIGMA_CART_HEADER_TITLE_SIZE_PT,

  HEADER_BACK_MARGIN_LEFT_PT,

  HEADER_BAND_PT,

} from "../constants/screenHeader";

import HeaderBottomAccentStrip from "../Inventory/HeaderBottomAccentStrip";



export const APP_SCREEN_FIGMA_W = 428;



const ASSETS = {

  headerBg: require("../../assets/images/cart/header-bg.png"),

  backChevron: require("../../assets/images/cart/back-chevron-figma.png"),

};



/** Locked layout tokens — sourced from screenHeader.ts; do not deviate per screen. */

export const APP_SCREEN_HEADER_TOKENS = {

  headerGreen: "#083b30",

  textWhite: "#ffffff",

  insetXPt: 21,

  backMarginLeftPt: HEADER_BACK_MARGIN_LEFT_PT,

  backTopFromBandPt: FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT,

  backIconHPt: FIGMA_CART_HEADER_BACK_ICON_H_PT,

  backIconAspect: 23 / 18,

  backRowHPt: FIGMA_CART_HEADER_BACK_ROW_H_PT,

  gapBackToTitlePt: FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,

  titleSizePt: FIGMA_CART_HEADER_TITLE_SIZE_PT,

  titleLineHeightPt: FIGMA_CART_HEADER_TITLE_LINE_PT,

  gapTitleToSubtitlePt: FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT,

  subtitleSizePt: FIGMA_CART_HEADER_SUBTITLE_SIZE_PT,

  subtitleLineHeightPt: FIGMA_CART_HEADER_SUBTITLE_LINE_PT,

  gapSubtitleToExtrasPt: FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT,

  bottomPadPt: FIGMA_CART_HEADER_BOTTOM_PAD_PT,

  figmaW: APP_SCREEN_FIGMA_W,

  defaultBandHeightPt: HEADER_BAND_PT,

} as const;



/** Header pt → device px helper (matches the existing `u(n, sx)` pattern). */

export function appU(n: number, sx: number) {

  return (n * sx * 1000) / 1000;

}



/** Translucent status bar that re-applies on focus so back-nav restores light icons. */

export function AppScreenStatusBar() {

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

    <StatusBar

      barStyle="light-content"

      backgroundColor="transparent"

      translucent

    />

  );

}



export type AppScreenHeaderMetrics = {

  /** Figma-to-device scale factor (screenW / 428). */

  sx: number;

  /** Green band height (without status bar). */

  headerImgH: number;

  /** Full header height including status bar safe-area inset. */

  headerBlockH: number;

  /** Header + accent strip (use as sticky offset for body content). */

  stickyHeaderH: number;

  /** Standard horizontal inset used by the locked chrome. */

  insetX: number;

  /** Standard content column width (385pt Figma). */

  contentW: number;

};



/** Computes header metrics. Pass `extraBandHeightPt` for screens with stat cards/tabs. */

export function useAppScreenHeaderMetrics(

  screenW: number,

  insetsTop: number,

  options?: { extraBandHeightPt?: number },

): AppScreenHeaderMetrics {

  const extra = options?.extraBandHeightPt ?? 0;

  const sx = screenW / APP_SCREEN_FIGMA_W;

  const headerImgH = appU(HEADER_BAND_PT + extra, sx);

  const headerBlockH = insetsTop + headerImgH;

  const accentH = appU(3, sx);

  const insetX = appU(APP_SCREEN_HEADER_TOKENS.insetXPt, sx);

  const contentW = appU(385, sx);

  return {

    sx,

    headerImgH,

    headerBlockH,

    stickyHeaderH: headerBlockH + accentH,

    insetX,

    contentW,

  };

}



export type AppScreenHeaderProps = {

  /** Hero title (e.g. "Settings"). Omit when using `titleRowContent`. */

  title?: string;

  /**
   * Replaces the default title row — e.g. Support Chat avatar + stacked title/subtitle.
   * When set, `subtitle` is not rendered unless also passed explicitly.
   */
  titleRowContent?: React.ReactNode;

  /** Subtitle line below the title. */

  subtitle?: string | React.ReactNode;

  /** Custom back handler (defaults to navigation.goBack). */
  onBack?: () => void;
  /** Hide the back arrow entirely. */
  hideBack?: boolean;
  /** Icon rendered immediately to the right of the title text. */
  titleRightIcon?: React.ReactNode;
  /** Right slot on the title row (notification bell, etc.). */
  titleRowRight?: React.ReactNode;
  /** Extra content rendered inside the band, below the subtitle (stat cards, tabs, search). */
  extras?: React.ReactNode;
  /**
   * Adds height to the green band to fit extras.
   * The default 152pt band fits chrome + 18pt bottom padding. Add the height
   * of your extras + any gap above them here.
   */
  extraBandHeightPt?: number;
  /** Override bottom padding (default 18pt — clearance from subtitle/extras to accent strip). */
  bottomPadPt?: number;
  /** Wrapper style overrides. */
  style?: StyleProp<ViewStyle>;
  /** Override the back chevron image source. */
  backChevronSource?: ImageSourcePropType;
  /** Override the header background image. */
  headerBgSource?: ImageSourcePropType;
  /** Hide the green/yellow/green accent strip under the band. */
  hideAccentStrip?: boolean;
  /**
   * Pin header chrome from the top of the green band (back near status bar).
   * Default bottom-anchors chrome; use for Support Chat–style tall avatar rows.
   */
  anchorChromeFromTop?: boolean;
};

/**
 * Renders the locked status bar + image background + chrome + accent strip.
 * Body content should be offset by `headerBlockH` from `useAppScreenHeaderMetrics`.
 */
export function AppScreenHeader({
  title = "",
  titleRowContent,
  subtitle,
  onBack,
  hideBack,
  titleRightIcon,
  titleRowRight,
  extras,
  extraBandHeightPt,
  bottomPadPt = APP_SCREEN_HEADER_TOKENS.bottomPadPt,
  style,
  backChevronSource = ASSETS.backChevron,
  headerBgSource = ASSETS.headerBg,
  hideAccentStrip,
  anchorChromeFromTop,
}: AppScreenHeaderProps) {
  const navigation = useNavigation();
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { sx, headerBlockH, insetX } = useAppScreenHeaderMetrics(
    screenW,
    insets.top,
    { extraBandHeightPt },
  );

  const T = APP_SCREEN_HEADER_TOKENS;
  const handleBack = onBack ?? (() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      (navigation as any).navigate('AppTabs', { screen: 'home' });
    }
  });
  const backTop = appU(T.backTopFromBandPt, sx);

  return (
    <View style={[styles.wrap, { width: screenW }, style]} pointerEvents="box-none">
      <AppScreenStatusBar />
      <View style={[styles.headerBlock, { height: headerBlockH, width: screenW }]}>
        <Image
          source={headerBgSource}
          style={[styles.headerBgImage, { width: screenW, height: headerBlockH }]}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <View
          style={[
            styles.headerOverlay,
            anchorChromeFromTop ? styles.headerOverlayTop : styles.headerOverlayBottom,
            {
              paddingTop: insets.top,
              paddingBottom: appU(bottomPadPt, sx),
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
            {hideBack ? (
              <View
                style={{
                  height: appU(T.backRowHPt, sx),
                }}
              />
            ) : (
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={handleBack}
                style={[
                  styles.backHit,
                  {
                    marginLeft: appU(T.backMarginLeftPt, sx),
                  },
                ]}
              >
                <Image
                  source={backChevronSource}
                  style={{
                    height: appU(T.backIconHPt, sx),
                    aspectRatio: T.backIconAspect,
                  }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>
            )}

            <View
              style={[
                styles.titleRow,
                titleRowContent ? styles.titleRowCustom : null,
                {
                  marginTop: appU(T.gapBackToTitlePt, sx),
                },
              ]}
            >
              {titleRowContent ? (
                <View style={styles.titleRowCustomInner}>{titleRowContent}</View>
              ) : (
                <>
                  <View style={{ flex: titleRowRight ? 1 : 0, flexDirection: 'row', alignItems: 'center' }}>
                    <Text
                      style={[
                        styles.title,
                        {
                          fontSize: appU(T.titleSizePt, sx),
                          lineHeight: appU(T.titleLineHeightPt, sx),
                          flexShrink: 1,
                        },
                      ]}
                      numberOfLines={1}
                      {...(Platform.OS === "android"
                        ? { includeFontPadding: false }
                        : {})}
                    >
                      {title}
                    </Text>
                    {titleRightIcon}
                  </View>
                  {titleRowRight}
                </>
              )}
            </View>

            {subtitle != null && titleRowContent == null ? (
              typeof subtitle === "string" ? (

                <Text

                  style={[

                    styles.subtitle,

                    {

                      marginTop: appU(T.gapTitleToSubtitlePt, sx),

                      fontSize: appU(T.subtitleSizePt, sx),

                      lineHeight: appU(T.subtitleLineHeightPt, sx),

                    },

                  ]}

                  {...(Platform.OS === "android"

                    ? { includeFontPadding: false }

                    : {})}

                >

                  {subtitle}

                </Text>

              ) : (

                <View style={{ marginTop: appU(T.gapTitleToSubtitlePt, sx) }}>

                  {subtitle}

                </View>

              )

            ) : null}



            {extras ? (

              <View style={{ marginTop: appU(T.gapSubtitleToExtrasPt, sx) }}>

                {extras}

              </View>

            ) : null}

          </View>

        </View>

      </View>

      {hideAccentStrip ? null : (

        <HeaderBottomAccentStrip width={screenW} sx={sx} />

      )}

    </View>

  );

}



const styles = StyleSheet.create({

  wrap: {

    zIndex: 10,

    elevation: 10,

    backgroundColor: "transparent",

  },

  headerBlock: {

    width: "100%",

    overflow: "hidden",

    backgroundColor: APP_SCREEN_HEADER_TOKENS.headerGreen,

  },

  headerBgImage: {

    position: "absolute",

    top: 0,

    left: 0,

    zIndex: 0,

  },

  headerOverlay: {

    ...StyleSheet.absoluteFillObject,

    zIndex: 2,

    flexDirection: "column",

  },

  headerOverlayBottom: {

    justifyContent: "flex-end",

  },

  headerOverlayTop: {

    justifyContent: "flex-start",

  },

  headerInner: {

    width: "100%",

  },

  titleRow: {

    flexDirection: "row",

    alignItems: "center",

    width: "100%",

  },

  titleRowCustom: {

    alignItems: "flex-start",

  },

  titleRowCustomInner: {

    width: "100%",

  },

  backHit: {

    alignSelf: "flex-start",

    paddingVertical: 4,

    paddingRight: 12,

  },

  title: {

    fontFamily: "Parkinsans_700Bold",

    color: "#ffffff",

    textTransform: "capitalize",

  },

  subtitle: {

    fontFamily: "Inter_400Regular",

    color: "#ffffff",

  },

});


