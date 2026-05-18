import React, { memo } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import type { InventoryUiProduct } from '../utils/inventoryUiProduct';
import { formatInventoryProductName } from '../utils/inventoryUiProduct';
import { InvDotInStockIcon, InvDotLowStockIcon } from '../screens/Inventory/inventorySvgAssets';
import { InventoryProductCardActionRow } from '../screens/Inventory/InventoryProductCardActionRow';

const INV = {
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#9f9e9e',
  inStock: '#04c129',
  accentYellow: '#ffc508',
  cardBorder: '#f3f3f3',
  thumbBorder: '#f8f8f8',
  actionBorder: '#e6e6e6',
} as const;

const INV_ASSETS = {
  productThumb: require('../assets/images/inventory/product-thumb.png'),
};

function invU(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

function invCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 4,
  };
}

export type InventoryListProductCardProps = {
  product: InventoryUiProduct;
  sx: number;
  disabled?: boolean;
  onPressCard: () => void;
  onMinus5: () => void;
  onPlus5: () => void;
  onQuickAdd: () => void;
  onAddToCart: () => void;
};

function InventoryListProductCardInner({
  product,
  sx,
  disabled = false,
  onPressCard,
  onMinus5,
  onPlus5,
  onQuickAdd,
  onAddToCart,
}: InventoryListProductCardProps) {
  const canAdjust =
    !disabled && Boolean(product.inventoryId && (product.productInventoryId || product.productId));

  return (
    <View
      style={{
        borderColor: INV.cardBorder,
        borderWidth: 1,
        borderRadius: invU(10, sx),
        marginBottom: invU(10.7, sx),
        backgroundColor: '#ffffff',
        overflow: 'hidden',
        ...invCardShadow(),
      }}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPressCard}
        style={{ paddingHorizontal: invU(12, sx), paddingTop: invU(12, sx), paddingBottom: invU(10, sx) }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View
            style={{
              width: invU(60, sx),
              height: invU(60, sx),
              borderRadius: invU(10, sx),
              borderWidth: 1,
              borderColor: INV.thumbBorder,
              backgroundColor: '#ffffff',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {product.images?.length > 0 && product.images[0] ? (
              <Image
                source={{ uri: product.images[0] }}
                style={{
                  width: invU(46.685, sx),
                  height: invU(46.685, sx),
                  borderRadius: invU(6, sx),
                }}
                resizeMode="cover"
              />
            ) : (
              <Image
                source={INV_ASSETS.productThumb}
                style={{
                  width: invU(46.685, sx),
                  height: invU(46.685, sx),
                  borderRadius: invU(6, sx),
                }}
                resizeMode="cover"
              />
            )}
          </View>
          <View style={{ flex: 1, marginLeft: invU(10, sx), justifyContent: 'center', minWidth: 0 }}>
            <Text
              style={{
                fontFamily: 'Parkinsans_500Medium',
                fontSize: invU(14, sx),
                lineHeight: invU(20, sx),
                color: INV.primaryText,
                textTransform: 'capitalize',
              }}
              numberOfLines={2}
            >
              {formatInventoryProductName(product)}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: invU(4, sx) }}>
              <Text
                style={{
                  fontFamily: 'Parkinsans_400Regular',
                  fontSize: invU(12, sx),
                  lineHeight: invU(20, sx),
                  color: INV.bodyText,
                  textTransform: 'capitalize',
                }}
              >
                {product.category.replace(/_/g, ' ')}
                {product.sizeOrVariant
                  ? ` • ${Array.isArray(product.sizeOrVariant) ? product.sizeOrVariant.join(', ') : product.sizeOrVariant}`
                  : ''}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: invU(6, sx) }}>
                {product.status === 'Out of Stock' ? (
                  <View
                    style={{
                      width: invU(7.084, sx),
                      height: invU(7.084, sx),
                      borderRadius: invU(4, sx),
                      backgroundColor: INV.muted,
                      marginRight: invU(6, sx),
                    }}
                  />
                ) : product.status === 'Low Stock' ? (
                  <View style={{ marginRight: invU(6, sx) }}>
                    <InvDotLowStockIcon width={invU(7.084, sx)} height={invU(7.084, sx)} />
                  </View>
                ) : (
                  <View style={{ marginRight: invU(6, sx) }}>
                    <InvDotInStockIcon width={invU(7.084, sx)} height={invU(7.084, sx)} />
                  </View>
                )}
                <Text
                  style={{
                    fontFamily: 'Parkinsans_400Regular',
                    fontSize: invU(12, sx),
                    lineHeight: invU(20, sx),
                    textTransform: 'capitalize',
                    color:
                      product.status === 'Out of Stock'
                        ? INV.muted
                        : product.status === 'Low Stock'
                          ? INV.accentYellow
                          : INV.inStock,
                  }}
                >
                  {product.status}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      <InventoryProductCardActionRow
        sx={sx}
        stock={product.stock}
        canAdjust={canAdjust}
        canAddToCart={product.status !== 'Out of Stock'}
        onMinus5={onMinus5}
        onPlus5={onPlus5}
        onQuickAdd={onQuickAdd}
        onAddToCart={onAddToCart}
      />
    </View>
  );
}

export const InventoryListProductCard = memo(InventoryListProductCardInner);
