import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import {
  SESSION_CONFLICT_SHEET_COPY,
  SESSION_CONFLICT_SHEET_ICONS,
  SESSION_CONFLICT_SHEET_LAYOUT,
} from './sessionConflictSheetAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

function SheetHandle({ u }: { u: (n: number) => number }) {
  const L = SESSION_CONFLICT_SHEET_LAYOUT;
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

function SessionConflictSheetPanel({
  u,
  screenWidth,
  bottomInset,
  onCancel,
  onConfirm,
  confirming,
}: {
  u: (n: number) => number;
  screenWidth: number;
  bottomInset: number;
  onCancel: () => void;
  onConfirm: () => void;
  confirming?: boolean;
}) {
  const L = SESSION_CONFLICT_SHEET_LAYOUT;
  const copy = SESSION_CONFLICT_SHEET_COPY;
  const Icon = SESSION_CONFLICT_SHEET_ICONS.device;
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

        <View
          style={{
            marginTop: u(20),
            alignSelf: 'center',
            width: u(L.heroOuterSize),
            height: u(L.heroOuterSize),
            borderRadius: u(L.heroOuterSize) / 2,
            backgroundColor: L.heroOuterBg,
            borderWidth: 1,
            borderColor: L.heroBorder,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: u(L.heroInnerSize),
              height: u(L.heroInnerSize),
              borderRadius: u(L.heroInnerSize) / 2,
              backgroundColor: L.heroInnerBg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon width={u(26)} height={u(30)} />
          </View>
        </View>

        <Text
          style={{
            marginTop: u(16),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.titleSize),
            lineHeight: u(33),
            color: '#070606',
            textAlign: 'center',
            paddingHorizontal: u(24),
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
            <Text style={{ fontFamily: FIGMA_FONT.medium, fontSize: u(15), color: '#070606' }}>
              {copy.cancel}
            </Text>
          </Pressable>

          <Pressable
            onPress={onConfirm}
            disabled={confirming}
            accessibilityRole="button"
            style={{
              width: u(L.buttonWidth),
              height: u(L.buttonHeight),
              borderRadius: u(L.primaryRadius),
              backgroundColor: L.primaryBg,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: confirming ? 0.7 : 1,
            }}
          >
            <Text style={{ fontFamily: FIGMA_FONT.semibold, fontSize: u(15), color: '#ffffff' }}>
              {confirming ? 'Signing in…' : copy.confirm}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function SessionConflictSheet({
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
      <Pressable
        style={styles.backdrop}
        onPress={onCancel}
        accessibilityLabel="Close session sheet"
      >
        <Pressable style={styles.sheetHost} onPress={(e) => e.stopPropagation()}>
          <SessionConflictSheetPanel
            u={u}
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
