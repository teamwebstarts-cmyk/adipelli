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

import { FIGMA_COLORS, FIGMA_LAYOUT } from '../../theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '../../theme/fonts';
import { u } from '../../utils/figmaScale';
import { AUTH_ASSETS } from './authAssets';
import { AUTH_HEADER_DECO } from './authFigmaUi';

type MascotLayout = {
  top: number;
  left: number;
  width: number;
  height: number;
  overlay?: number;
  overlayStyle?: {
    right: number;
    bottom: number;
    width: number;
    height: number;
  };
};

type TitleStyle = {
  fontFamily: string;
  fontWeight: '400' | '500' | '600';
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  color: string;
  textTransform: 'capitalize' | 'uppercase' | 'none';
};

type Props = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  titleStyle?: TitleStyle;
  titleTopFromCard?: number;
  subtitleMaxWidth?: number;
  headerIcon?: number;
  headerIconSize?: { width: number; height: number };
  showBackButton?: boolean;
  onBack?: () => void;
  mascot?: MascotLayout;
};

const DEFAULT_MASCOT: MascotLayout = {
  top: 64.79,
  left: 277.82,
  width: 92.12,
  height: 76.94,
  overlay: AUTH_ASSETS.coinOverlay,
  overlayStyle: { right: -8, bottom: -18, width: 58, height: 58 },
};

export default function AuthLayout({
  title,
  subtitle,
  children,
  titleStyle = FIGMA_TYPOGRAPHY.title,
  titleTopFromCard = 47.23,
  subtitleMaxWidth = 258,
  headerIcon,
  headerIconSize = { width: 45, height: 48 },
  showBackButton,
  onBack,
  mascot = DEFAULT_MASCOT,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_LAYOUT.frameWidth;

  const contentW = u(FIGMA_LAYOUT.contentWidth, sx);
  const padX = (screenW - contentW) / 2;
  const headerH = u(FIGMA_LAYOUT.headerHeight, sx);
  const cardTop = u(FIGMA_LAYOUT.cardTop, sx) + insets.top;
  const cardRadius = u(FIGMA_LAYOUT.cardBorderRadius, sx);
  const subtitleGap = u(5.5, sx);
  const bodyContentTopPad = u(30, sx);
  const headerIconGap = u(29, sx);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <Image
        source={AUTH_ASSETS.headerBg}
        style={{
          position: 'absolute',
          top: insets.top,
          left: 0,
          width: screenW,
          height: headerH,
        }}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      <AUTH_ASSETS.headerDecoEllipseGlow
        width={u(AUTH_HEADER_DECO.glow.width, sx)}
        height={u(AUTH_HEADER_DECO.glow.height, sx)}
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: u(AUTH_HEADER_DECO.glow.left, sx),
          top: insets.top + u(AUTH_HEADER_DECO.glow.top, sx),
          zIndex: 2,
        }}
      />
      <AUTH_ASSETS.headerDecoMaskGroup
        width={u(
          AUTH_HEADER_DECO.maskGroup.width + AUTH_HEADER_DECO.maskGroup.widthExtra,
          sx,
        )}
        height={u(
          AUTH_HEADER_DECO.maskGroup.height + AUTH_HEADER_DECO.maskGroup.heightExtra,
          sx,
        )}
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: insets.top + u(AUTH_HEADER_DECO.maskGroup.top, sx),
          left: u(AUTH_HEADER_DECO.maskGroup.left, sx),
          zIndex: 3,
        }}
      />

      {showBackButton ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={{
            position: 'absolute',
            top: insets.top + u(68.65, sx),
            left: u(22.11, sx),
            width: u(35, sx),
            height: u(35, sx),
            zIndex: 4,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Image
            source={AUTH_ASSETS.iconBack}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <Image
            source={AUTH_ASSETS.iconBackArrow}
            style={{
              width: u(6.85, sx),
              height: u(11.67, sx),
              transform: [{ scaleX: -1 }],
            }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </Pressable>
      ) : null}

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: insets.top + u(mascot.top, sx),
          left: u(mascot.left, sx),
          width: u(mascot.width, sx),
          height: u(mascot.height, sx),
          zIndex: 3,
        }}
      >
        <Image
          source={AUTH_ASSETS.mascotFox}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        {mascot.overlay ? (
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
        ) : null}
      </View>

      <View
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
        }}
      >
        <Image
          source={AUTH_ASSETS.bodyGradient}
          style={{
            position: 'absolute',
            left: u(-109, sx),
            bottom: u(-120, sx),
            width: u(587, sx),
            height: u(658, sx),
            transform: [{ scaleY: -1 }, { rotate: '180deg' }],
          }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <Image
          source={AUTH_ASSETS.ellipseDecorBr}
          style={{
            position: 'absolute',
            right: u(-78, sx),
            bottom: u(-13, sx),
            width: u(292, sx),
            height: u(292, sx),
          }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>

      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingTop: cardTop + u(titleTopFromCard, sx),
          paddingHorizontal: padX,
          paddingBottom: insets.bottom + u(48, sx),
          minHeight: screenH,
        }}
        enableOnAndroid
        enableAutomaticScroll
        extraHeight={120}
        extraScrollHeight={Platform.OS === 'android' ? 64 : 32}
        keyboardOpeningTime={Platform.OS === 'ios' ? 250 : 0}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        showsVerticalScrollIndicator={false}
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
            },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            styles.subtitle,
            {
              fontSize: u(FIGMA_TYPOGRAPHY.subtitle.fontSize, sx),
              lineHeight: u(FIGMA_TYPOGRAPHY.subtitle.lineHeight, sx),
              marginBottom: bodyContentTopPad,
              maxWidth: u(subtitleMaxWidth, sx),
            },
          ]}
        >
          {subtitle}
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
  scroll: {
    flex: 1,
  },
  title: {
    ...FIGMA_TYPOGRAPHY.title,
  },
  subtitle: {
    ...FIGMA_TYPOGRAPHY.subtitle,
  },
});
