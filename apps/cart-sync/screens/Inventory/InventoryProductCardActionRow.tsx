import React from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  FIGMA_INV_CARD_ACTION_ICON_H_PT,
  FIGMA_INV_CARD_ACTION_ICON_W_PT,
  InvAddBoxIcon,
  InvCartEndIcon,
  InvMinusBoxIcon,
  InvPlusBoxIcon,
} from './inventorySvgAssets';

const INV = {
  bodyText: '#2a2929',
  actionBorder: '#e6e6e6',
} as const;

/** Figma 101:2527 — full-width list card footer */
const FIGMA_QTY_BTN_W_PT = 75;
const FIGMA_QTY_BTN_H_PT = 35;
const FIGMA_QTY_BTN_RADIUS_PT = 6;
const FIGMA_QTY_BOX_ICON_PT = 14.648;
const FIGMA_FOOTER_ROW_H_PT = 56.231;
const FIGMA_ICON_CELL_W_PT = 63;
const FIGMA_FOOTER_PAD_X_PT = 10.5;

function invU(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

function FooterVerticalRule() {
  return (
    <View
      style={{
        width: 1,
        alignSelf: 'stretch',
        backgroundColor: INV.actionBorder,
      }}
    />
  );
}

function QtyStepButton({
  label,
  onPress,
  disabled,
  sx,
  btnW,
  btnH,
  btnRadius,
  qtyIcon,
  icon,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
  sx: number;
  btnW: number;
  btnH: number;
  btnRadius: number;
  qtyIcon: number;
  icon: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: btnW,
        height: btnH,
        borderRadius: btnRadius,
        borderWidth: 1,
        borderColor: INV.actionBorder,
        backgroundColor: pressed ? '#fafafa' : '#ffffff',
        opacity: disabled ? 0.45 : 1,
      })}
    >
      <View style={{ width: qtyIcon, height: qtyIcon, marginRight: invU(4, sx) }}>{icon}</View>
      <Text
        style={{
          fontFamily: 'Parkinsans_400Regular',
          fontSize: invU(12, sx),
          lineHeight: invU(20, sx),
          color: INV.bodyText,
          textTransform: 'capitalize',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export type InventoryProductCardActionRowProps = {
  sx: number;
  stock: number;
  canAdjust: boolean;
  canAddToCart: boolean;
  onMinus5: () => void;
  onPlus5: () => void;
  onQuickAdd: () => void;
  onAddToCart: () => void;
};

/**
 * Full-width inventory list card footer — flush to card bottom border (Figma 101:2527).
 */
export function InventoryProductCardActionRow({
  sx,
  stock,
  canAdjust,
  canAddToCart,
  onMinus5,
  onPlus5,
  onQuickAdd,
  onAddToCart,
}: InventoryProductCardActionRowProps) {
  const iconW = invU(FIGMA_INV_CARD_ACTION_ICON_W_PT, sx);
  const iconH = invU(FIGMA_INV_CARD_ACTION_ICON_H_PT, sx);
  const qtyIcon = invU(FIGMA_QTY_BOX_ICON_PT, sx);
  const btnW = invU(FIGMA_QTY_BTN_W_PT, sx);
  const btnH = invU(FIGMA_QTY_BTN_H_PT, sx);
  const btnRadius = invU(FIGMA_QTY_BTN_RADIUS_PT, sx);
  const rowH = invU(FIGMA_FOOTER_ROW_H_PT, sx);
  const iconCellW = invU(FIGMA_ICON_CELL_W_PT, sx);
  const padX = invU(FIGMA_FOOTER_PAD_X_PT, sx);

  return (
    <View
      style={{
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'stretch',
        height: rowH,
        backgroundColor: '#ffffff',
        borderTopWidth: 1,
        borderTopColor: INV.actionBorder,
      }}
    >
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'stretch',
          justifyContent: 'space-between',
          paddingLeft: padX,
          paddingRight: padX,
          minWidth: 0,
        }}
      >
        <QtyStepButton
          label="-5"
          onPress={onMinus5}
          disabled={!canAdjust}
          sx={sx}
          btnW={btnW}
          btnH={btnH}
          btnRadius={btnRadius}
          qtyIcon={qtyIcon}
          icon={<InvMinusBoxIcon width={qtyIcon} height={qtyIcon} />}
        />

        <Text
          style={{
            flexShrink: 1,
            fontFamily: 'Parkinsans_400Regular',
            fontSize: invU(12, sx),
            lineHeight: invU(20, sx),
            color: INV.bodyText,
            textAlign: 'center',
            textTransform: 'capitalize',
            paddingHorizontal: invU(4, sx),
            minWidth: invU(72, sx),
          }}
          numberOfLines={1}
        >
          {stock > 999999 ? 999999 : stock} units
        </Text>

        <QtyStepButton
          label="+5"
          onPress={onPlus5}
          disabled={!canAdjust}
          sx={sx}
          btnW={btnW}
          btnH={btnH}
          btnRadius={btnRadius}
          qtyIcon={qtyIcon}
          icon={<InvPlusBoxIcon width={qtyIcon} height={qtyIcon} />}
        />
      </View>

      <FooterVerticalRule />

      <Pressable
        onPress={onQuickAdd}
        accessibilityLabel="Quick stock update"
        style={({ pressed }) => ({
          width: iconCellW,
          alignSelf: 'stretch',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? '#fafafa' : 'transparent',
        })}
      >
        <InvAddBoxIcon width={iconW} height={iconH} />
      </Pressable>

      <FooterVerticalRule />

      <Pressable
        onPress={onAddToCart}
        disabled={!canAddToCart}
        accessibilityLabel="Add to cart"
        style={({ pressed }) => ({
          width: iconCellW,
          alignSelf: 'stretch',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: !canAddToCart ? 0.45 : 1,
          backgroundColor: pressed ? '#fafafa' : 'transparent',
        })}
      >
        <InvCartEndIcon width={iconW} height={iconH} />
      </Pressable>
    </View>
  );
}
