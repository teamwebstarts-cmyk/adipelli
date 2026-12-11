import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import BackArrowIcon from '@/assets/icons/auth/sign_in/icon_back_arrow.svg';
import { FIGMA_COLORS, FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FIGMA_FONT, FIGMA_TYPOGRAPHY } from '@/theme/fonts';

import { SCAN_ASSETS, SCAN_COPY, SCAN_ICONS, SCAN_LAYOUT } from './scanScreenAssets';

type ScaleFn = (n: number) => number;

export function ScanScreenHeader({
  u,
  onBack,
  topInset,
}: {
  u: ScaleFn;
  onBack: () => void;
  topInset: number;
}) {
  const layout = SCAN_LAYOUT;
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
        {SCAN_COPY.screenTitle}
      </Text>
    </View>
  );
}

export function ScanFrameCorners({ u }: { u: ScaleFn }) {
  const size = u(SCAN_LAYOUT.cornerSize);
  const CornerTL = SCAN_ICONS.cornerTopLeft;
  const CornerTR = SCAN_ICONS.cornerTopRight;
  const CornerBL = SCAN_ICONS.cornerBottomLeft;
  const CornerBR = SCAN_ICONS.cornerBottomRight;

  // Compute the full scan-rectangle bounds from corner positions
  const frameLeft = u(SCAN_LAYOUT.cornerTopLeft.left) + u(1.5);
  const frameTop = u(SCAN_LAYOUT.cornerTopLeft.top) + u(1.5);
  const frameRight = u(SCAN_LAYOUT.cornerTopRight.left) + size - u(1.5);
  const frameBottom = u(SCAN_LAYOUT.cornerBottomLeft.top) + size - u(1.5);
  const frameWidth = frameRight - frameLeft;
  const frameHeight = frameBottom - frameTop;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Scan frame rectangle connecting corners */}
      <View
        style={{
          position: 'absolute',
          left: frameLeft,
          top: frameTop,
          width: frameWidth,
          height: frameHeight,
          borderWidth: 1.5,
          borderColor: 'rgba(254, 82, 0, 0.35)',
          borderRadius: 4,
        }}
      />
      {/* Corner brackets */}
      <View
        style={{
          position: 'absolute',
          left: u(SCAN_LAYOUT.cornerTopLeft.left),
          top: u(SCAN_LAYOUT.cornerTopLeft.top),
        }}
      >
        <CornerTL width={size} height={size} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: u(SCAN_LAYOUT.cornerTopRight.left),
          top: u(SCAN_LAYOUT.cornerTopRight.top),
        }}
      >
        <CornerTR width={size} height={size} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: u(SCAN_LAYOUT.cornerBottomLeft.left),
          top: u(SCAN_LAYOUT.cornerBottomLeft.top),
        }}
      >
        <CornerBL width={size} height={size} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: u(SCAN_LAYOUT.cornerBottomRight.left),
          top: u(SCAN_LAYOUT.cornerBottomRight.top),
        }}
      >
        <CornerBR width={size} height={size} />
      </View>
    </View>
  );
}




function ScanBottomSheetCard({
  u,
  screenWidth,
  bottomInset,
  children,
  style,
  contentTopPadding,
}: {
  u: ScaleFn;
  screenWidth: number;
  bottomInset: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentTopPadding?: number;
}) {
  const sheetWidth = u(SCAN_LAYOUT.sheetWidth);
  return (
    <View
      style={[
        styles.sheet,
        {
          position: 'absolute',
          left: (screenWidth - sheetWidth) / 2,
          bottom: bottomInset + u(SCAN_LAYOUT.sheetBottom),
          width: sheetWidth,
          minHeight: u(SCAN_LAYOUT.sheetHeight),
          borderRadius: u(SCAN_LAYOUT.sheetRadius),
          borderColor: SCAN_LAYOUT.sheetBorder,
          paddingHorizontal: u(SCAN_LAYOUT.sheetPadHorizontal),
          paddingTop: contentTopPadding ?? u(72),
          paddingBottom: u(24),
          zIndex: 15,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Figma 517:3638 — badge centered on top edge of permission sheet. */
function ScanPermissionIconBadge({ u, size }: { u: ScaleFn; size: number }) {
  const Badge = SCAN_ICONS.permissionCameraBadge;
  const Scanner = SCAN_ICONS.permissionScannerGraphic;
  const artboard = 108;
  const orangeInset = (SCAN_LAYOUT.permissionOrangeInset / artboard) * size;
  const orangeSize = (SCAN_LAYOUT.permissionOrangeSize / artboard) * size;
  const scannerW = u(SCAN_LAYOUT.permissionScannerWidth);
  const scannerH = u(SCAN_LAYOUT.permissionScannerHeight);
  const glowSize = orangeSize * 2.5;

  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Badge width={size} height={size} />
      <View
        style={{
          position: 'absolute',
          left: orangeInset,
          top: orangeInset,
          width: orangeSize,
          height: orangeSize,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'visible',
        }}
      >
        <Image
          source={SCAN_ASSETS.permissionIconGlow}
          style={{
            position: 'absolute',
            width: glowSize,
            height: glowSize,
          }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
        <Scanner width={scannerW} height={scannerH} />
      </View>
    </View>
  );
}

export type ScanPermissionVariant = 'ask' | 'blocked';

export function ScanPermissionSheet({
  u,
  screenWidth,
  bottomInset,
  variant = 'ask',
  onGrant,
  onOpenSettings,
  onEnterUpcManually,
}: {
  u: ScaleFn;
  screenWidth: number;
  bottomInset: number;
  variant?: ScanPermissionVariant;
  onGrant: () => void;
  onOpenSettings?: () => void;
  onEnterUpcManually?: () => void;
}) {
  const sheetWidth = u(SCAN_LAYOUT.sheetWidth);
  const iconSize = u(SCAN_LAYOUT.permissionIconSize);
  const sheetLeft = (screenWidth - sheetWidth) / 2;

  const isBlocked = variant === 'blocked';
  const title = isBlocked ? SCAN_COPY.permissionBlockedTitle : SCAN_COPY.permissionTitle;
  const description = isBlocked
    ? SCAN_COPY.permissionBlockedDescription
    : SCAN_COPY.permissionDescription;
  const primaryLabel = isBlocked ? SCAN_COPY.openSettings : SCAN_COPY.grantPermission;
  const onPrimary = isBlocked
    ? () => {
        if (onOpenSettings) onOpenSettings();
      }
    : onGrant;

  return (
    <View
      style={{
        position: 'absolute',
        bottom: bottomInset + u(SCAN_LAYOUT.sheetBottom),
        left: sheetLeft,
        width: sheetWidth,
        zIndex: 15,
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: -iconSize / 2,
          left: (sheetWidth - iconSize) / 2,
          width: iconSize,
          height: iconSize,
          zIndex: 2,
        }}
        pointerEvents="none"
      >
        <ScanPermissionIconBadge u={u} size={iconSize} />
      </View>

      <View
        style={[
          styles.sheet,
          {
            width: sheetWidth,
            minHeight: u(SCAN_LAYOUT.sheetHeight),
            borderRadius: u(SCAN_LAYOUT.sheetRadius),
            borderColor: SCAN_LAYOUT.sheetBorder,
            paddingHorizontal: u(SCAN_LAYOUT.sheetPadHorizontal),
            paddingTop: iconSize / 2 + u(16),
            paddingBottom: u(24),
          },
        ]}
      >
        <Text style={[styles.sheetTitle, { fontSize: u(24), lineHeight: u(30), marginBottom: u(12) }]}>
          {title}
        </Text>
        <Text
          style={[
            styles.sheetBody,
            {
              fontSize: u(16),
              lineHeight: u(24),
              marginBottom: u(28),
              maxWidth: u(SCAN_LAYOUT.permissionDescWidth),
            },
          ]}
        >
          {description}
        </Text>
        <ScanOrangeButton
          u={u}
          label={primaryLabel}
          onPress={onPrimary}
          width={u(SCAN_LAYOUT.enterUpcButtonWidth)}
          height={u(SCAN_LAYOUT.enterUpcButtonHeight)}
          style={{ alignSelf: 'center' }}
        />
        {onEnterUpcManually ? (
          <Pressable
            onPress={onEnterUpcManually}
            accessibilityRole="button"
            accessibilityLabel={SCAN_COPY.enterUpcManually}
            hitSlop={12}
            style={({ pressed }) => ({
              marginTop: u(16),
              paddingVertical: u(8),
              paddingHorizontal: u(12),
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Text
              style={{
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(14),
                lineHeight: u(20),
                color: FIGMA_COLORS.primary,
                textAlign: 'center',
                textTransform: 'uppercase',
                letterSpacing: u(1),
              }}
            >
              {SCAN_COPY.enterUpcManually}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function ScanManualEntrySheet({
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
  return (
    <ScanBottomSheetCard
      u={u}
      screenWidth={screenWidth}
      bottomInset={bottomInset}
      style={{ paddingTop: u(40) }}
    >
      <Text style={[styles.sheetTitle, { fontSize: u(24), lineHeight: u(30), marginBottom: u(10) }]}>
        {SCAN_COPY.manualTitle}
      </Text>
      <Text
        style={[
          styles.sheetBody,
          {
            fontSize: u(16),
            lineHeight: u(24),
            marginBottom: u(20),
            maxWidth: u(SCAN_LAYOUT.manualDescWidth),
          },
        ]}
      >
        {SCAN_COPY.manualDescription}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={SCAN_COPY.manualPlaceholder}
        placeholderTextColor="#575757"
        keyboardType="number-pad"
        accessibilityLabel="UPC or barcode number"
        style={[
          styles.manualInput,
          FIGMA_SHADOWS.field,
          {
            width: u(SCAN_LAYOUT.manualInputWidth),
            height: u(SCAN_LAYOUT.manualInputHeight),
            borderRadius: u(SCAN_LAYOUT.primaryButtonRadius),
            fontSize: u(16),
            marginBottom: u(20),
          },
        ]}
      />
      <View style={[styles.manualActions, { gap: u(SCAN_LAYOUT.manualButtonGap) }]}>
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel manual entry"
          style={[
            styles.secondaryButton,
            {
              width: u(SCAN_LAYOUT.manualButtonWidth),
              height: u(SCAN_LAYOUT.manualButtonHeight),
              borderRadius: u(SCAN_LAYOUT.primaryButtonRadius),
            },
          ]}
        >
          <Text style={[FIGMA_TYPOGRAPHY.primaryCta, { color: '#999999', fontSize: u(16) }]}>
            {SCAN_COPY.cancel}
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
              width: u(SCAN_LAYOUT.manualButtonWidth),
              height: u(SCAN_LAYOUT.manualButtonHeight),
              borderRadius: u(SCAN_LAYOUT.primaryButtonRadius),
            },
          ]}
        >
          <Text style={[FIGMA_TYPOGRAPHY.primaryCta, { fontSize: u(16) }]}>{SCAN_COPY.search}</Text>
        </Pressable>
      </View>
    </ScanBottomSheetCard>
  );
}

export function ScanOrangeButton({
  u,
  label,
  onPress,
  style,
  textStyle,
  width,
  height,
}: {
  u: ScaleFn;
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  width?: number;
  height?: number;
}) {
  const buttonWidth = width ?? u(SCAN_LAYOUT.primaryButtonWidth);
  const buttonHeight = height ?? u(SCAN_LAYOUT.primaryButtonHeight);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.primaryButton,
        FIGMA_SHADOWS.primaryButtonGlow,
        {
          width: buttonWidth,
          height: buttonHeight,
          borderRadius: u(SCAN_LAYOUT.primaryButtonRadius),
        },
        style,
      ]}
    >
      <Text
        style={[
          FIGMA_TYPOGRAPHY.primaryCta,
          {
            fontSize: u(16),
            lineHeight: u(23),
            letterSpacing: u(1),
            textAlign: 'center',
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ScanEnterUpcButton({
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
  const layout = SCAN_LAYOUT;
  const buttonWidth = u(layout.enterUpcButtonWidth);
  const buttonLeft = (screenWidth - buttonWidth) / 2;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={SCAN_COPY.enterUpcManually}
      style={[
        styles.primaryButton,
        FIGMA_SHADOWS.primaryButtonGlow,
        {
          position: 'absolute',
          left: buttonLeft,
          bottom: bottomInset + u(layout.enterUpcButtonBottom),
          width: buttonWidth,
          height: u(layout.enterUpcButtonHeight),
          borderRadius: u(layout.primaryButtonRadius),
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
        {SCAN_COPY.enterUpcManually}
      </Text>
    </Pressable>
  );
}

/** Step 4 — success thumbs badge (mirrors permission icon styling). */
export function ScanSuccessThumbBadge({ u }: { u: ScaleFn }) {
  const size = u(SCAN_LAYOUT.permissionIconSize);
  const inner = u(SCAN_LAYOUT.permissionOrangeSize);

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: u(24),
      }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: SCAN_LAYOUT.sheetBorder,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: inner,
            height: inner,
            borderRadius: inner / 2,
            backgroundColor: FIGMA_COLORS.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: u(36), lineHeight: u(40) }}>👍</Text>
        </View>
      </View>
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
  sheet: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    alignSelf: 'stretch',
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
    alignSelf: 'center',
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
