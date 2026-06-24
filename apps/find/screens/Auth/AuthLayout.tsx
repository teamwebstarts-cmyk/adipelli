import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AUTH_CONTENT_LAYOUT, FIGMA_COLORS, FIGMA_LAYOUT } from '../../theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '../../theme/fonts';
import { u } from '../../utils/figmaScale';
import { AUTH_ASSETS } from './authAssets';
import { AuthCardBackground } from './authFigmaUi';

type MascotLayout = {
  top: number;
  left: number;
  width: number;
  height: number;
  image?: number;
  element?: React.ReactNode;
  overlay?: number;
  overlayElement?: React.ReactNode;
  overlayStyle?: {
    right: number;
    bottom: number;
    width: number;
    height: number;
  };
};

type TextStyle = {
  fontFamily: string;
  fontWeight?: '400' | '500' | '600';
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  color: string;
  textTransform?: 'capitalize' | 'uppercase' | 'none';
  opacity?: number;
  fontVariationSettings?: string;
};

type Props = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  titleStyle?: TextStyle;
  subtitleStyle?: TextStyle;
  titleTopFromCard?: number;
  titleWidth?: number;
  titleHeight?: number;
  subtitleMaxWidth?: number;
  subtitleHeight?: number;
  titleToSubtitleGap?: number;
  subtitleMarginBottom?: number;
  /** Renders inline after subtitle copy — e.g. Verify OTP “…your email. Change”. */
  subtitleInlineLink?: {
    label: string;
    onPress: () => void;
  };
  headerIcon?: number;
  headerIconSize?: { width: number; height: number };
  headerBg?: number;
  showMascot?: boolean;
  showHeaderDeco?: boolean;
  showCardDecorations?: boolean;
  cardBackgroundElement?: React.ReactNode;
  showBackButton?: boolean;
  onBack?: () => void;
  backIconBg?: React.ReactNode;
  backIconArrow?: React.ReactNode;
  showSkip?: boolean;
  onSkip?: () => void;
  skipLabel?: string;
  mascot?: MascotLayout;
};

const DEFAULT_MASCOT: MascotLayout = {
  top: 64.79,
  left: 277.82,
  width: 92.12,
  height: 76.94,
};

export default function AuthLayout({
  title,
  subtitle,
  children,
  titleStyle = FIGMA_TYPOGRAPHY.title,
  subtitleStyle = FIGMA_TYPOGRAPHY.subtitle,
  titleTopFromCard = AUTH_CONTENT_LAYOUT.titleTopFromCard,
  titleWidth,
  titleHeight,
  subtitleMaxWidth = AUTH_CONTENT_LAYOUT.subtitleMaxWidth,
  subtitleHeight,
  titleToSubtitleGap = AUTH_CONTENT_LAYOUT.titleToSubtitleGap,
  subtitleMarginBottom = AUTH_CONTENT_LAYOUT.subtitleMarginBottom,
  subtitleInlineLink,
  headerIcon,
  headerIconSize = { width: 45, height: 48 },
  headerBg = AUTH_ASSETS.headerBg,
  showMascot = true,
  showHeaderDeco = false,
  showCardDecorations = true,
  cardBackgroundElement,
  showBackButton,
  onBack,
  backIconBg,
  backIconArrow,
  showSkip,
  onSkip,
  skipLabel = 'SKIP',
  mascot = DEFAULT_MASCOT,
}: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_LAYOUT.frameWidth;

  const padLeft = u(FIGMA_LAYOUT.contentPadX, sx);
  const padRight = screenW - padLeft - u(FIGMA_LAYOUT.contentWidth, sx);
  const headerImageH = u(FIGMA_LAYOUT.headerHeight, sx) + insets.top;
  const cardTop = u(FIGMA_LAYOUT.cardTop, sx) + insets.top;
  const cardRadius = u(FIGMA_LAYOUT.cardBorderRadius, sx);
  const subtitleGap = u(titleToSubtitleGap, sx);
  const bodyContentTopPad = u(subtitleMarginBottom, sx);
  const headerIconGap = u(29, sx);
  const scrollTopPad = u(titleTopFromCard, sx);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Header image — fixed behind the curved white card */}
      <Image
        source={headerBg}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenW,
          height: headerImageH,
          zIndex: 0,
        }}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* White card with top curves (Figma 30px radius) — must sit above header, below form */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: cardTop,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: FIGMA_COLORS.screenBg,
          borderTopLeftRadius: cardRadius,
          borderTopRightRadius: cardRadius,
          overflow: 'hidden',
          zIndex: 1,
        }}
      >
        {cardBackgroundElement ??
          (showCardDecorations ? (
            <AuthCardBackground screenW={screenW} sx={sx} />
          ) : null)}
      </View>

      {/* Back / skip / mascot — overlay only; does not cover card curves */}
      <View pointerEvents="box-none" style={[styles.heroChrome, { height: cardTop + cardRadius }]}>
        {showSkip ? (
          <Pressable
            onPress={onSkip}
            accessibilityRole="button"
            accessibilityLabel={skipLabel}
            style={{
              position: 'absolute',
              top: insets.top + u(80, sx),
              right: u(24, sx),
              zIndex: 4,
              paddingVertical: u(4, sx),
              paddingHorizontal: u(8, sx),
            }}
          >
            <Text
              style={{
                fontFamily: FIGMA_TYPOGRAPHY.subtitle.fontFamily,
                fontSize: u(16, sx),
                lineHeight: u(20, sx),
                color: 'rgba(0,0,0,0.5)',
              }}
            >
              {skipLabel}
            </Text>
          </Pressable>
        ) : null}

        {showBackButton ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={{
              position: 'absolute',
              top: insets.top + u(FIGMA_LAYOUT.backButtonTop, sx),
              left: u(FIGMA_LAYOUT.backButtonLeft, sx),
              width: u(FIGMA_LAYOUT.backButtonSize, sx),
              height: u(FIGMA_LAYOUT.backButtonSize, sx),
              zIndex: 4,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {backIconBg ?? (
              <Image
                source={AUTH_ASSETS.iconBack}
                style={StyleSheet.absoluteFillObject}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
            )}
            {backIconArrow ?? (
              <Image
                source={AUTH_ASSETS.iconBackArrow}
                style={{
                  width: u(FIGMA_LAYOUT.backArrowWidth, sx),
                  height: u(FIGMA_LAYOUT.backArrowHeight, sx),
                  transform: [{ scaleX: -1 }],
                }}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
            )}
          </Pressable>
        ) : null}

        {showMascot ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: insets.top + u(mascot.top, sx),
              left: u(mascot.left, sx),
              width: u(mascot.width, sx),
              height: u(mascot.height, sx),
            }}
          >
            {mascot.element ??
              (mascot.image ? (
                <Image
                  source={mascot.image}
                  style={StyleSheet.absoluteFillObject}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <AUTH_ASSETS.mascotSVG width="100%" height="100%" />
              ))}
            {mascot.overlayElement ??
              (mascot.overlay ? (
                <Image
                  source={mascot.overlay}
                  style={{
                    position: 'absolute',
                    right: u(mascot.overlayStyle?.right ?? 0, sx),
                    bottom: u(mascot.overlayStyle?.bottom ?? 0, sx),
                    width: u(mascot.overlayStyle?.width ?? 58, sx),
                    height: u(mascot.overlayStyle?.height ?? 58, sx),
                  }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              ) : null)}
          </View>
        ) : null}
      </View>

      {/* Form scrolls inside the white card — header + curves stay fixed */}
      <KeyboardAwareScrollView
        style={[styles.scroll, { marginTop: cardTop, zIndex: 2, backgroundColor: 'transparent' }]}
        contentContainerStyle={{
          paddingTop: scrollTopPad,
          paddingLeft: padLeft,
          paddingRight: padRight,
          // ponytail: the previous `insets.bottom + u(48, sx)` was not
          // tall enough to clear the bottom CTA when the keyboard was
          // open — the Sign In / Continue with Google button ended up
          // under the keyboard. The CTA is 60 pt + 16 pt of internal
          // margin, so we add that to the bottom padding. If the CTA
          // height changes, this number must change too.
          paddingBottom: insets.bottom + u(48, sx) + u(60, sx) + u(16, sx),
          flexGrow: 1,
          backgroundColor: 'transparent',
        }}
        enableOnAndroid
        enableAutomaticScroll
        enableResetScrollToCoords={false}
        extraHeight={Platform.OS === 'android' ? 96 : 40}
        extraScrollHeight={Platform.OS === 'android' ? 56 : 16}
        keyboardOpeningTime={Platform.OS === 'ios' ? 250 : 0}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {headerIcon ? (
          <Image
            source={headerIcon}
            style={{
              width: u(headerIconSize.width, sx),
              height: u(headerIconSize.height, sx),
              marginBottom: headerIconGap,
            }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        ) : null}
        <Text
          style={[
            styles.title,
            titleStyle,
            {
              fontSize: u(titleStyle.fontSize, sx),
              lineHeight: u(titleStyle.lineHeight, sx),
              marginBottom: subtitleGap,
              ...(titleWidth != null ? { width: u(titleWidth, sx) } : null),
              ...(titleHeight != null ? { height: u(titleHeight, sx) } : null),
            },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        >
          {title}
        </Text>
        <Text
          style={[
            subtitleStyle,
            {
              fontSize: u(subtitleStyle.fontSize, sx),
              lineHeight: u(subtitleStyle.lineHeight, sx),
              marginBottom: bodyContentTopPad,
              maxWidth: u(subtitleMaxWidth, sx),
              paddingBottom: u(2, sx),
              ...(subtitleHeight != null ? { minHeight: u(subtitleHeight, sx) } : null),
            },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        >
          {subtitle}
          {subtitleInlineLink ? (
            <>
              {' '}
              <Text
                onPress={subtitleInlineLink.onPress}
                accessibilityRole="link"
                accessibilityLabel={subtitleInlineLink.label}
                style={{
                  ...FIGMA_TYPOGRAPHY.changeLink,
                  fontSize: u(FIGMA_TYPOGRAPHY.changeLink.fontSize, sx),
                  lineHeight: u(FIGMA_TYPOGRAPHY.changeLink.lineHeight, sx),
                }}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {subtitleInlineLink.label}
              </Text>
            </>
          ) : null}
        </Text>
        {children}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: FIGMA_COLORS.screenBg,
  },
  heroChrome: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 3,
  },
  scroll: {
    flex: 1,
  },
  title: {
    ...FIGMA_TYPOGRAPHY.title,
  },
});
