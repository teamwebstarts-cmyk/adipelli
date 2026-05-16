import React, { memo } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image } from 'react-native';
import { Check } from 'lucide-react-native';
import { IProduct } from '@adipeli/shared-types/src/product';
import { styles } from './styles';

const PRODUCT_THUMB = require('../../assets/images/inventory/product-thumb.png');

function formatProductName(product: IProduct): string {
  const brand = product.brand || '';
  const name = product.name || 'Unknown Product';
  return brand ? `${brand} ${name}` : name;
}

export type ProductStockInputProps = {
  product: IProduct;
  productId: string;
  stockValue: string;
  isLoading: boolean;
  isSelected: boolean;
  onStockChange: (value: string) => void;
  onToggleSelect: () => void;
};

function ProductStockInputComponent({
  product,
  stockValue,
  isLoading,
  isSelected,
  onStockChange,
  onToggleSelect,
}: ProductStockInputProps) {
  const sanitized = stockValue.replace(/[^0-9]/g, '');

  return (
    <View style={[styles.productCard, isSelected && styles.productCardSelected]}>
      <TouchableOpacity
        style={[styles.selectCheckbox, isSelected && styles.selectCheckboxSelected]}
        onPress={onToggleSelect}
        disabled={isLoading}
        activeOpacity={0.7}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isSelected }}
      >
        {isSelected ? <Check color="#FFFFFF" size={14} strokeWidth={3} /> : null}
      </TouchableOpacity>

      <View style={styles.productCardLeft}>
        <View style={[styles.productCardImage, isSelected && styles.productCardImageSelected]}>
          {product.images && Array.isArray(product.images) && product.images[0] ? (
            <Image
              source={{ uri: product.images[0] }}
              style={{ width: 40, height: 40, borderRadius: 8 }}
              resizeMode="cover"
            />
          ) : (
            <Image source={PRODUCT_THUMB} style={{ width: 36, height: 36 }} resizeMode="contain" />
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={[styles.productCardTitle, isSelected && styles.productCardTitleSelected]}
            numberOfLines={2}
          >
            {formatProductName(product)}
          </Text>
          {product.sizeOrVariant ? (
            <Text
              style={[styles.productCardBrand, isSelected && styles.productCardBrandSelected]}
              numberOfLines={1}
            >
              {String(product.sizeOrVariant)}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.productStockInput}>
        <TextInput
          style={[styles.stockInput, isSelected && styles.stockInputSelected]}
          value={sanitized}
          onChangeText={(text) => {
            const digits = text.replace(/[^0-9]/g, '');
            onStockChange(digits === '' ? '' : String(Math.min(999, parseInt(digits, 10) || 0)));
          }}
          keyboardType="number-pad"
          editable={isSelected && !isLoading}
          placeholder="0"
          placeholderTextColor={isSelected ? 'rgba(255,255,255,0.6)' : '#9CA3AF'}
          maxLength={3}
          selectTextOnFocus
        />
      </View>
    </View>
  );
}

export const ProductStockInput = memo(ProductStockInputComponent);
