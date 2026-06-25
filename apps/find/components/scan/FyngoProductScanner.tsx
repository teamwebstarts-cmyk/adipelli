import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Keyboard,
  type KeyboardEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import { FIGMA_COLORS, FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FIGMA_FONT, FIGMA_TYPOGRAPHY } from '@/theme/fonts';

import { SCANNER_COPY, SCANNER_ICONS, SCANNER_LAYOUT } from './scannerAssets';

type ScaleFn = (n: number) => number;
export type FyngoScannerPhase = 'scanning' | 'manual';

/** Lift only when the keyboard would cover the manual sheet (works with resize + pan). */
export function manualSheetKeyboardLiftPx(
  keyboardScreenY: number,
  windowHeight: number,
  sheetHeight: number,
  sheetBottom: number,
  extraPad = 12,
): number {
  const sheetTop = windowHeight - sheetBottom - sheetHeight;
  const overlap = sheetTop + sheetHeight - keyboardScreenY + extraPad;
  return Math.max(0, overlap);
}

if (__DEV__) {
  const h = 800;
  const sh = 335;
  const bottom = 24;
  console.assert(
    manualSheetKeyboardLiftPx(h - 100, h, sh, bottom) > 0,
    '[manualSheetKeyboardLiftPx] overlap when keyboard covers sheet',
  );
  console.assert(
    manualSheetKeyboardLiftPx(h, h, sh, bottom) === 0,
    '[manualSheetKeyboardLiftPx] no lift when keyboard below sheet',
  );
}

export type FyngoProductScannerProps = {
  u: ScaleFn;
  screenWidth: number;
  topInset: number;
  bottomInset: number;
  phase: FyngoScannerPhase;
  onBack: () => void;
  onEnterUpcManually: () => void;
  manualUpc: string;
  onManualUpcChange: (value: string) => void;
  onManualCancel: () => void;
  onManualSearch: () => void;
  onFlipCamera?: () => void;
  onMoreOptions?: () => void;
  style?: StyleProp<ViewStyle>;
};

function ScannerHeader({ u, topInset, onBack }: { u: ScaleFn; topInset: number; onBack: () => void }) {
  const layout = SCANNER_LAYOUT;
  return (
    <View
      style={{
        position: 'absolute',
        left: u(layout.backButtonLeft),
        top: topInset + u(layout.backButtonTop - 47),
        zIndex: 20,
      }}
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[
          styles.backButton,
          {
            width: u(layout.backButtonSize),
            height: u(layout.backButtonSize),
            borderRadius: u(10),
            marginBottom: u(12),
          },
        ]}
      >
        <BackArrowIcon width={u(layout.backArrowWidth)} height={u(layout.backArrowHeight)} />
      </Pressable>
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          lineHeight: u(35),
          color: '#ffffff',
          textTransform: 'capitalize',
        }}
      >
        {SCANNER_COPY.screenTitle}
      </Text>
    </View>
  );
}

/** Figma 517:3689 — orange corner brackets + connecting frame. */
function ScannerFrameOverlay({ u }: { u: ScaleFn }) {
  const layout = SCANNER_LAYOUT;
  const ScanFrame = SCANNER_ICONS.scanFrame;
  const frameLeft = u(layout.cornerTopLeft.left);
  const frameTop = u(layout.cornerTopLeft.top);
  const frameWidth = u(layout.cornerTopRight.left) + u(layout.cornerSize) - u(layout.cornerTopLeft.left);
  const frameHeight = u(layout.cornerBottomLeft.top) + u(layout.cornerSize) - u(layout.cornerTopLeft.top);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={{ position: 'absolute', left: frameLeft, top: frameTop }}>
        <ScanFrame width={frameWidth} height={frameHeight} />
      </View>
    </View>
  );
}

/** Right-side camera controls pill (flip + more). */
function ScannerCameraControls({
  u,
  topInset,
  onFlipCamera,
  onMoreOptions,
}: {
  u: ScaleFn;
  topInset: number;
  onFlipCamera?: () => void;
  onMoreOptions?: () => void;
}) {
  const layout = SCANNER_LAYOUT;
  const FlipIcon = SCANNER_ICONS.cameraFlip;
  const MoreIcon = SCANNER_ICONS.moreOptions;
  const iconSize = u(layout.cameraControlIconSize);

  return (
    <View
      style={{
        position: 'absolute',
        right: u(layout.cameraControlsRight),
        top: topInset + u(layout.cameraControlsTop - 47),
        width: u(layout.cameraControlsWidth),
        height: u(layout.cameraControlsHeight),
        borderRadius: u(layout.cameraControlsRadius),
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'space-evenly',
        zIndex: 18,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
      }}
    >
      <Pressable
        onPress={onFlipCamera}
        accessibilityRole="button"
        accessibilityLabel="Flip camera"
        hitSlop={8}
        style={styles.controlHit}
      >
        <FlipIcon width={iconSize} height={iconSize} />
      </Pressable>
      <View style={styles.controlDivider} />
      <Pressable
        onPress={onMoreOptions}
        accessibilityRole="button"
        accessibilityLabel="More options"
        hitSlop={8}
        style={styles.controlHit}
      >
        <MoreIcon width={iconSize} height={iconSize} />
      </Pressable>
    </View>
  );
}

function ScannerEnterUpcButton({
  u,
  screenWidth,
  bottomInset,
  onPress,
}: {
  u: ScaleFn;
  screenWidth: number;
  bottomInset: number;
  onPress: () => void;
}) {
  const layout = SCANNER_LAYOUT;
  const buttonWidth = u(layout.enterUpcButtonWidth);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={SCANNER_COPY.enterUpcManually}
      style={[
        styles.primaryButton,
        FIGMA_SHADOWS.primaryButtonGlow,
        {
          position: 'absolute',
          left: (screenWidth - buttonWidth) / 2,
          bottom: bottomInset + u(layout.enterUpcButtonBottom),
          width: buttonWidth,
          height: u(layout.enterUpcButtonHeight),
          borderRadius: u(layout.enterUpcButtonRadius),
          zIndex: 12,
          paddingHorizontal: u(10),
        },
      ]}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.82}
        style={[
          FIGMA_TYPOGRAPHY.primaryCta,
          {
            width: '100%',
            fontSize: u(16),
            lineHeight: u(layout.enterUpcLabelLineHeight),
            letterSpacing: u(layout.enterUpcLabelLetterSpacing),
            textAlign: 'center',
            textTransform: 'uppercase',
          },
        ]}
      >
        {SCANNER_COPY.enterUpcManually}
      </Text>
    </Pressable>
  );
}

/** Figma 517:3704 — manual UPC entry bottom sheet. */
function ScannerManualEntrySheet({
  u,
  screenWidth,
  bottomInset,
  value,
  onChangeText,
  onCancel,
  onSearch,
}: {
  u: ScaleFn;
  screenWidth: number;
  bottomInset: number;
  value: string;
  onChangeText: (text: string) => void;
  onCancel: () => void;
  onSearch: () => void;
}) {
  const layout = SCANNER_LAYOUT;
  const sheetWidth = u(layout.sheetWidth);
  const sheetLeft = (screenWidth - sheetWidth) / 2;

  return (
    // The sheet is wrapped by a KeyboardAvoidingView in the parent that
    // applies a translateY shift equal to the on-screen keyboard height, so
    // we no longer pin to a fixed `bottom` — we just sit at the bottom of
    // the parent flex column (above the home indicator via bottomInset).
    // This keeps the sheet above the keyboard on both iOS and Android.
    <View
      style={{
        position: 'absolute',
        left: sheetLeft,
        bottom: bottomInset + u(layout.sheetBottom),
        width: sheetWidth,
        height: u(layout.sheetHeight),
      }}
    >
      <View
        style={[
          styles.sheet,
          {
            width: sheetWidth,
            height: u(layout.sheetHeight),
            borderRadius: u(layout.sheetRadius),
            borderColor: layout.sheetBorder,
          },
        ]}
      >
        <Text
          style={[
            styles.sheetTitle,
            styles.sheetAbsolute,
            {
              top: u(layout.manualTitleTop),
              fontSize: u(24),
              lineHeight: u(30),
              width: u(layout.manualTitleWidth),
            },
          ]}
        >
          {SCANNER_COPY.manualTitle}
        </Text>
        <Text
          style={[
            styles.sheetBody,
            styles.sheetAbsolute,
            {
              top: u(layout.manualDescTop),
              fontSize: u(16),
              lineHeight: u(24),
              width: u(layout.manualDescWidth),
            },
          ]}
        >
          {SCANNER_COPY.manualDescription}
        </Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={SCANNER_COPY.manualPlaceholder}
          placeholderTextColor="#575757"
          keyboardType="number-pad"
          autoFocus
          accessibilityLabel="UPC or barcode number"
          style={[
            styles.manualInput,
            FIGMA_SHADOWS.field,
            styles.sheetAbsolute,
            {
              top: u(layout.manualInputTop),
              left: u(layout.sheetPadHorizontal),
              width: u(layout.manualInputWidth),
              height: u(layout.manualInputHeight),
              borderRadius: u(layout.enterUpcButtonRadius),
              fontSize: u(16),
            },
          ]}
        />
        <View
          style={[
            styles.manualActions,
            styles.sheetAbsolute,
            {
              top: u(layout.manualButtonsTop),
              left: u(layout.sheetPadHorizontal),
              gap: u(layout.manualButtonGap),
            },
          ]}
        >
          <Pressable
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel="Cancel manual entry"
            style={[
              styles.secondaryButton,
              {
                width: u(layout.manualButtonWidth),
                height: u(layout.manualButtonHeight),
                borderRadius: u(layout.enterUpcButtonRadius),
              },
            ]}
          >
            <Text style={[FIGMA_TYPOGRAPHY.primaryCta, { color: '#999999', fontSize: u(16) }]}>
              {SCANNER_COPY.cancel}
            </Text>
          </Pressable>
          <Pressable
            onPress={onSearch}
            accessibilityRole="button"
            accessibilityLabel="Search barcode"
            style={[
              styles.primaryButton,
              FIGMA_SHADOWS.primaryButtonGlow,
              {
                width: u(layout.manualButtonWidth),
                height: u(layout.manualButtonHeight),
                borderRadius: u(layout.enterUpcButtonRadius),
              },
            ]}
          >
            <Text style={[FIGMA_TYPOGRAPHY.primaryCta, { fontSize: u(16) }]}>{SCANNER_COPY.search}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}



/**
 * Reusable Fyngo product scanner chrome — Figma 517:3666 (scanning) + 517:3704 (manual).
 * Renders header, scan frame, camera controls, CTA, and optional manual-entry sheet.
 * Parent provides the camera `children` layer behind this overlay.
 */
export function FyngoProductScanner({
  u,
  screenWidth,
  topInset,
  bottomInset,
  phase,
  onBack,
  onEnterUpcManually,
  manualUpc,
  onManualUpcChange,
  onManualCancel,
  onManualSearch,
  onFlipCamera,
  onMoreOptions,
  style,
}: FyngoProductScannerProps) {
  const isManual = phase === 'manual';

  const translateY = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!isManual) {
      translateY.setValue(0);
      return;
    }

    const layout = SCANNER_LAYOUT;
    const sheetHeight = u(layout.sheetHeight);
    const sheetBottom = bottomInset + u(layout.sheetBottom);

    const animateTo = (lift: number) => {
      Animated.timing(translateY, {
        toValue: -lift,
        duration: Platform.OS === 'ios' ? 250 : 200,
        useNativeDriver: true,
      }).start();
    };

    const onShow = (e: KeyboardEvent) => {
      const windowHeight = Dimensions.get('window').height;
      const keyboardTop = e.endCoordinates.screenY;
      animateTo(
        manualSheetKeyboardLiftPx(keyboardTop, windowHeight, sheetHeight, sheetBottom),
      );
    };

    const onHide = () => animateTo(0);

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [isManual, bottomInset, translateY, u]);

  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="box-none">
      {isManual ? (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0,0,0,${SCANNER_LAYOUT.overlayOpacity})`, zIndex: 9 }]}
          pointerEvents="none"
        />
      ) : null}

      <ScannerFrameOverlay u={u} />
      <ScannerHeader u={u} topInset={topInset} onBack={onBack} />
      {/* Top-right camera pill removed (per latest request). */}

      {phase === 'scanning' ? (
        <ScannerEnterUpcButton
          u={u}
          screenWidth={screenWidth}
          bottomInset={bottomInset}
          onPress={onEnterUpcManually}
        />
      ) : null}

      {isManual ? (
        // Backdrop + sheet are SIBLINGS, not parent/child. The backdrop's
        // onPress dismisses the sheet, but the sheet itself is a sibling
        // (z=16, above the backdrop at z=14) so its own buttons handle
        // their own gestures. This avoids React Native's broken
        // stopPropagation pattern that was eating CANCEL/SEARCH taps.
        <View style={[StyleSheet.absoluteFill, { zIndex: 14 }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onManualCancel}
            accessibilityLabel="Dismiss manual entry"
          />
        </View>
      ) : null}

      {isManual ? (
        // Overlap-based translateY keeps the sheet above the keyboard on iOS
        // and Android (resize, pan, or fullscreen camera).
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { zIndex: 16, transform: [{ translateY }] },
          ]}
          pointerEvents="box-none"
        >
          <ScannerManualEntrySheet
            u={u}
            screenWidth={screenWidth}
            bottomInset={bottomInset}
            value={manualUpc}
            onChangeText={onManualUpcChange}
            onCancel={onManualCancel}
            onSearch={onManualSearch}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffe6d5',
  },
  controlHit: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  controlDivider: {
    width: 24,
    height: 1,
    backgroundColor: '#eeeeee',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    overflow: 'hidden',
  },
  sheetAbsolute: {
    position: 'absolute',
    alignSelf: 'center',
    textAlign: 'center',
  },
  sheetTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: FIGMA_COLORS.title,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  sheetBody: {
    fontFamily: FIGMA_FONT.regular,
    color: FIGMA_COLORS.subtitle,
    opacity: 0.7,
    textAlign: 'center',
  },
  manualInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
    fontFamily: FIGMA_FONT.semibold,
    color: '#575757',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  manualActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: FIGMA_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dbdbdb',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
