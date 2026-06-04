import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import { FIGMA_COLORS, FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FIGMA_FONT, FIGMA_TYPOGRAPHY } from '@/theme/fonts';

import { SCAN_COPY, SCAN_ICONS, SCAN_LAYOUT } from './scanScreenAssets';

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

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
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

export function ScanHomeIndicator({ u, bottomInset }: { u: ScaleFn; bottomInset: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        alignSelf: 'center',
        bottom: bottomInset + u(8),
        width: u(SCAN_LAYOUT.homeIndicatorWidth),
        height: u(SCAN_LAYOUT.homeIndicatorHeight),
        borderRadius: u(SCAN_LAYOUT.homeIndicatorHeight),
        backgroundColor: FIGMA_COLORS.homeIndicator,
      }}
      pointerEvents="none"
    />
  );
}

function ScanBottomSheetCard({
  u,
  bottomInset,
  children,
  style,
  contentTopPadding,
}: {
  u: ScaleFn;
  bottomInset: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentTopPadding?: number;
}) {
  return (
    <View
      style={[
        styles.sheet,
        {
          width: u(SCAN_LAYOUT.sheetWidth),
          minHeight: u(SCAN_LAYOUT.sheetHeight),
          borderRadius: u(SCAN_LAYOUT.sheetRadius),
          borderColor: SCAN_LAYOUT.sheetBorder,
          bottom: bottomInset + u(SCAN_LAYOUT.sheetBottom),
          paddingHorizontal: u(SCAN_LAYOUT.sheetPadHorizontal),
          paddingTop: contentTopPadding ?? u(72),
          paddingBottom: u(24),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ScanPermissionIcon({ u }: { u: ScaleFn }) {
  const size = u(SCAN_LAYOUT.permissionIconSize);
  const Badge = SCAN_ICONS.permissionCameraBadge;
  const Scanner = SCAN_ICONS.permissionScannerGraphic;
  const artboard = 108;
  const orangeInset = (SCAN_LAYOUT.permissionOrangeInset / artboard) * size;
  const orangeSize = (SCAN_LAYOUT.permissionOrangeSize / artboard) * size;
  const scannerW = u(SCAN_LAYOUT.permissionScannerWidth);
  const scannerH = u(SCAN_LAYOUT.permissionScannerHeight);

  return (
    <View
      style={{
        position: 'absolute',
        left: u(SCAN_LAYOUT.permissionIconLeft),
        top: u(SCAN_LAYOUT.permissionIconTop),
        width: size,
        height: size,
        zIndex: 16,
      }}
      pointerEvents="none"
    >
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
        }}
      >
        <Scanner width={scannerW} height={scannerH} />
      </View>
    </View>
  );
}

export function ScanPermissionSheet({
  u,
  bottomInset,
  onGrant,
}: {
  u: ScaleFn;
  bottomInset: number;
  onGrant: () => void;
}) {
  return (
    <ScanBottomSheetCard u={u} bottomInset={bottomInset} contentTopPadding={u(118)}>
      <Text style={[styles.sheetTitle, { fontSize: u(24), lineHeight: u(30), marginBottom: u(12) }]}>
        {SCAN_COPY.permissionTitle}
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
        {SCAN_COPY.permissionDescription}
      </Text>
      <ScanOrangeButton
        u={u}
        label={SCAN_COPY.grantPermission}
        onPress={onGrant}
        width={u(SCAN_LAYOUT.enterUpcButtonWidth)}
        height={u(SCAN_LAYOUT.enterUpcButtonHeight)}
        style={{ alignSelf: 'center' }}
      />
    </ScanBottomSheetCard>
  );
}

export function ScanManualEntrySheet({
  u,
  bottomInset,
  value,
  onChangeText,
  onCancel,
  onSearch,
}: {
  u: ScaleFn;
  bottomInset: number;
  value: string;
  onChangeText: (text: string) => void;
  onCancel: () => void;
  onSearch: () => void;
}) {
  return (
    <ScanBottomSheetCard u={u} bottomInset={bottomInset} style={{ paddingTop: u(40) }}>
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
  onPress,
}: {
  u: ScaleFn;
  onPress: () => void;
}) {
  const layout = SCAN_LAYOUT;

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
          left: u(layout.enterUpcButtonLeft),
          top: u(layout.enterUpcButtonTop),
          width: u(layout.enterUpcButtonWidth),
          height: u(layout.enterUpcButtonHeight),
          borderRadius: u(layout.primaryButtonRadius),
          zIndex: 12,
        },
      ]}
    >
      <Text
        style={[
          FIGMA_TYPOGRAPHY.primaryCta,
          {
            width: u(layout.enterUpcLabelWidth),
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

const styles = StyleSheet.create({
  backButton: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffe6d5',
  },
  sheet: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    zIndex: 15,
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
