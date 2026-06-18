import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import {
  LOGOUT_SHEET_COPY,
  LOGOUT_SHEET_ICONS,
  LOGOUT_SHEET_LAYOUT,
} from './logoutSheetAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

function SheetHandle({ u }: { u: (n: number) => number }) {
  const L = LOGOUT_SHEET_LAYOUT;
  return (
    <View
      style={{
        alignSelf: 'center',
        width: u(L.handleWidth),
        height: u(L.handleHeight),
        borderRadius: u(100),
        backgroundColor: L.handleColor,
        marginTop: u(12),
      }}
    />
  );
}

function HeroIconBadge({
  u,
  Icon,
  iconWidth,
  iconHeight,
}: {
  u: (n: number) => number;
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  iconWidth: number;
  iconHeight: number;
}) {
  const L = LOGOUT_SHEET_LAYOUT;
  const outer = u(L.heroOuterSize);
  const inner = u(L.heroInnerSize);

  return (
    <View
      style={{
        width: outer,
        height: outer,
        borderRadius: outer / 2,
        backgroundColor: L.heroOuterBg,
        borderWidth: 1,
        borderColor: L.heroBorder,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
      }}
    >
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          backgroundColor: L.heroInnerBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon width={u(iconWidth)} height={u(iconHeight)} />
      </View>
    </View>
  );
}

function SheetDualButtons({
  u,
  primaryLabel,
  onCancel,
  onPrimary,
  primaryDisabled,
}: {
  u: (n: number) => number;
  primaryLabel: string;
  onCancel: () => void;
  onPrimary: () => void;
  primaryDisabled?: boolean;
}) {
  const L = LOGOUT_SHEET_LAYOUT;
  const copy = LOGOUT_SHEET_COPY;

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: u(L.contentWidth),
        alignSelf: 'center',
        marginTop: u(24),
      }}
    >
      <Pressable
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel={copy.cancel}
        style={{
          width: u(L.buttonWidth),
          height: u(L.buttonHeight),
          borderRadius: u(L.cancelRadius),
          borderWidth: 1,
          borderColor: L.cancelBorder,
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(15),
            color: '#2a2929',
          }}
        >
          {copy.cancel}
        </Text>
      </Pressable>

      <Pressable
        onPress={onPrimary}
        disabled={primaryDisabled}
        accessibilityRole="button"
        accessibilityLabel={copy.confirm}
        style={({ pressed }) => ({
          width: u(L.buttonWidth),
          height: u(L.buttonHeight),
          borderRadius: u(L.primaryRadius),
          backgroundColor: L.primaryBg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: primaryDisabled ? 0.55 : pressed ? 0.85 : 1,
        })}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(15),
            color: '#ffffff',
          }}
        >
          {primaryLabel}
        </Text>
      </Pressable>
    </View>
  );
}

function LogoutSheetPanel({
  u,
  sx,
  screenWidth,
  bottomInset,
  onCancel,
  onConfirm,
  confirming,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  onCancel: () => void;
  onConfirm: () => void;
  confirming?: boolean;
}) {
  const L = LOGOUT_SHEET_LAYOUT;
  const copy = LOGOUT_SHEET_COPY;
  const LogoutIcon = LOGOUT_SHEET_ICONS.logout;
  const sheetWidth = u(L.sheetWidth);

  return (
    <View
      style={{
        position: 'absolute',
        left: (screenWidth - sheetWidth) / 2,
        bottom: bottomInset + u(L.sheetBottom),
        width: sheetWidth,
      }}
    >
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: u(L.sheetRadius),
          minHeight: u(L.sheetHeight),
          paddingBottom: u(20),
        }}
      >
        <SheetHandle u={u} />

        <View style={{ marginTop: u(20) }}>
          <HeroIconBadge
            u={u}
            Icon={LogoutIcon}
            iconWidth={28}
            iconHeight={28}
          />
        </View>

        <Text
          style={{
            marginTop: u(16),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.titleSize),
            lineHeight: u(33),
            color: '#070606',
            textAlign: 'center',
            textTransform: 'capitalize',
          }}
        >
          {copy.title}
        </Text>

        <Text
          style={{
            marginTop: u(8),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.subtitleSize),
            lineHeight: u(22),
            color: '#2a2929',
            textAlign: 'center',
            paddingHorizontal: u(28),
          }}
        >
          {copy.subtitle}
        </Text>

        <SheetDualButtons
          u={u}
          primaryLabel={confirming ? 'Logging out…' : copy.confirm}
          onCancel={onCancel}
          onPrimary={onConfirm}
          primaryDisabled={confirming}
        />
      </View>
    </View>
  );
}

export function LogoutSheet({
  u,
  sx,
  screenWidth,
  bottomInset,
  visible,
  onCancel,
  onConfirm,
  confirming,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  confirming?: boolean;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="Close logout sheet">
        <Pressable style={styles.sheetHost} onPress={(e) => e.stopPropagation()}>
          <LogoutSheetPanel
            u={u}
            sx={sx}
            screenWidth={screenWidth}
            bottomInset={bottomInset}
            onCancel={onCancel}
            onConfirm={onConfirm}
            confirming={confirming}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheetHost: {
    flex: 1,
    justifyContent: 'flex-end',
  },
});