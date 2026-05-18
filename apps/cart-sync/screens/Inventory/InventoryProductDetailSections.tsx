import React from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ProductStockHistoryChart } from './ProductStockHistoryChart';
import {
  ProductDetailInStockIcon,
  ProductDetailLessStockIcon,
  ProductDetailIncreaseStockIcon,
  ProductDetailEditStockIcon,
  ProductDetailPriceProfitIcon,
  ProductDetailStoreReadIcon,
  ProductDetailSpecialOfferIcon,
  FIGMA_PRODUCT_DETAIL_CONFIG_ICON_PT,
  FIGMA_PRODUCT_DETAIL_STOCK_BTN_ICON_PT,
  FIGMA_PRODUCT_DETAIL_EDIT_STOCK_ICON_PT,
} from './productDetailsSvgAssets';

const CTA_BG = require('../../assets/images/cta-bg.png');

const FIGMA_W = 428;

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 6,
  };
}

export type InventoryProductDetailSectionsProps = {
  insetX: number;
  sx: number;
  contentW: number;
  stock: number;
  stockStatus: string;
  isLoading: boolean;
  inventoryId: string;
  productId: string;
  detailStoreConfigLoading: boolean;
  detailStoreConfigSaving: boolean;
  detailProductPrice: string;
  detailCostPrice: string;
  detailProductDescription: string;
  detailDealEnabled: boolean;
  detailDealPrice: string;
  detailDealDescription: string;
  detailProfitMargin: { profit: string; margin: string } | null;
  detailCustomerPricePreview: { list: string; deal: string } | null;
  onQuickStockDelta: (delta: number) => void;
  onEditStock: () => void;
  onSaveStoreProductConfig: () => void;
  setDetailProductPrice: (v: string) => void;
  setDetailCostPrice: (v: string) => void;
  setDetailProductDescription: (v: string) => void;
  setDetailDealEnabled: (v: boolean) => void;
  setDetailDealPrice: (v: string) => void;
  setDetailDealDescription: (v: string) => void;
  canEditStock: boolean;
};

export default function InventoryProductDetailSections({
  insetX,
  sx,
  contentW,
  stock,
  stockStatus,
  isLoading,
  inventoryId,
  productId,
  detailStoreConfigLoading,
  detailStoreConfigSaving,
  detailProductPrice,
  detailCostPrice,
  detailProductDescription,
  detailDealEnabled,
  detailDealPrice,
  detailDealDescription,
  detailProfitMargin,
  detailCustomerPricePreview,
  onQuickStockDelta,
  onEditStock,
  onSaveStoreProductConfig,
  setDetailProductPrice,
  setDetailCostPrice,
  setDetailProductDescription,
  setDetailDealEnabled,
  setDetailDealPrice,
  setDetailDealDescription,
  canEditStock,
}: InventoryProductDetailSectionsProps) {
  const stockCardH = u(192.011, sx);
  const stockWellH = u(121.562, sx);
  const stockWellW = u(365, sx);
  const stockIconSize = u(22, sx);
  const stockBtnW = u(90, sx);
  const stockBtnMidW = u(162, sx);
  const stockBtnH = u(35, sx);
  const configIconSize = u(FIGMA_PRODUCT_DETAIL_CONFIG_ICON_PT, sx);
  const stockBtnIcon = u(FIGMA_PRODUCT_DETAIL_STOCK_BTN_ICON_PT, sx);
  const editStockIcon = u(FIGMA_PRODUCT_DETAIL_EDIT_STOCK_ICON_PT, sx);

  const stockDisabled = isLoading || !canEditStock;

  return (
    <>
      <View style={{ marginTop: u(FIGMA_AFTER_HEADLINE_GAP, sx), paddingHorizontal: insetX }}>
        <View
          style={[
            figmaStyles.stockCard,
            {
              width: contentW,
              minHeight: stockCardH,
              borderRadius: u(10, sx),
              paddingBottom: u(14, sx),
            },
            cardShadow(),
          ]}
        >
          <View
            style={[
              figmaStyles.stockWell,
              {
                width: stockWellW,
                height: stockWellH,
                borderRadius: u(8, sx),
                marginTop: u(11, sx),
                alignSelf: 'center',
              },
            ]}
          >
            <ProductDetailInStockIcon width={stockIconSize} height={stockIconSize} style={{ marginTop: u(14, sx) }} />
            <Text
              style={[figmaStyles.stockCount, { fontSize: u(30, sx), lineHeight: u(33, sx), marginTop: u(8, sx) }]}
              {...androidNoFontPadding}
            >
              {stock}
            </Text>
            <Text
              style={[figmaStyles.stockWellLabel, { fontSize: u(16, sx), lineHeight: u(33, sx), marginTop: u(4, sx) }]}
              {...androidNoFontPadding}
            >
              {stockStatus}
            </Text>
          </View>

          <View
            style={[
              figmaStyles.stockBtnRow,
              {
                marginTop: u(12, sx),
                paddingHorizontal: u(12, sx),
                gap: u(8, sx),
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease stock by 5"
              disabled={stockDisabled}
              onPress={() => onQuickStockDelta(-5)}
              style={[
                figmaStyles.stockBtn,
                { width: stockBtnW, height: stockBtnH, borderRadius: u(6, sx), opacity: stockDisabled ? 0.5 : 1 },
              ]}
            >
              <ProductDetailLessStockIcon width={stockBtnIcon} height={stockBtnIcon} />
              <Text style={[figmaStyles.stockBtnText, { fontSize: u(12, sx), marginLeft: u(4, sx) }]}>-5</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit stock quantity"
              disabled={stockDisabled}
              onPress={onEditStock}
              style={[
                figmaStyles.stockBtn,
                {
                  width: stockBtnMidW,
                  height: stockBtnH,
                  borderRadius: u(6, sx),
                  opacity: stockDisabled ? 0.5 : 1,
                },
              ]}
            >
              <ProductDetailEditStockIcon width={editStockIcon} height={editStockIcon} />
              <Text style={[figmaStyles.stockBtnText, { fontSize: u(12, sx), marginLeft: u(6, sx) }]}>
                Edit Stock
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase stock by 5"
              disabled={stockDisabled}
              onPress={() => onQuickStockDelta(5)}
              style={[
                figmaStyles.stockBtn,
                { width: stockBtnW, height: stockBtnH, borderRadius: u(6, sx), opacity: stockDisabled ? 0.5 : 1 },
              ]}
            >
              <ProductDetailIncreaseStockIcon width={stockBtnIcon} height={stockBtnIcon} />
              <Text style={[figmaStyles.stockBtnText, { fontSize: u(12, sx), marginLeft: u(4, sx) }]}>+5</Text>
            </Pressable>
          </View>

          {detailStoreConfigLoading ? (
            <ActivityIndicator size="small" color="#083b30" style={{ marginTop: u(8, sx) }} />
          ) : null}
        </View>
      </View>

      <View style={{ marginTop: u(28, sx), paddingHorizontal: insetX }}>
        <Text style={[figmaStyles.storeListingEyebrow, { fontSize: u(12, sx), lineHeight: u(20, sx) }]}>
          Store Listing
        </Text>
        <Text style={[figmaStyles.pricingHeadline, { fontSize: u(18, sx), lineHeight: u(28, sx), marginTop: u(4, sx) }]}>
          Pricing & Offers
        </Text>
        <Text style={[figmaStyles.pricingSub, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(8, sx) }]}>
          Set your costs and shelf price, add how customers read about this item, then optionally turn on a special
          price.
        </Text>

        <View style={[figmaStyles.configCard, { width: contentW, borderRadius: u(10, sx), marginTop: u(24, sx) }, cardShadow()]}>
          <View style={figmaStyles.configCardHeader}>
            <View
              style={[
                figmaStyles.configIconWell,
                { width: configIconSize, height: configIconSize, borderRadius: u(10, sx) },
              ]}
            >
              <ProductDetailPriceProfitIcon width={configIconSize} height={configIconSize} />
            </View>
            <Text style={[figmaStyles.configCardTitle, { fontSize: u(18, sx), lineHeight: u(33, sx), marginLeft: u(12, sx) }]}>
              Price & Profit
            </Text>
          </View>
          <View style={figmaStyles.priceRow}>
            <View style={figmaStyles.priceField}>
              <Text style={[figmaStyles.fieldLabel, { fontSize: u(14, sx) }]}>Selling Price</Text>
              <View style={[figmaStyles.inputShell, { height: u(55, sx), borderRadius: u(10, sx), marginTop: u(8, sx) }]}>
                <Text style={figmaStyles.inputPrefix}>$</Text>
                <TextInput
                  value={detailProductPrice}
                  onChangeText={setDetailProductPrice}
                  placeholder="0.00"
                  placeholderTextColor="#9f9e9e"
                  style={figmaStyles.input}
                  keyboardType="decimal-pad"
                  editable={!detailStoreConfigLoading && !detailStoreConfigSaving}
                />
              </View>
            </View>
            <View style={[figmaStyles.priceField, { marginLeft: u(10, sx) }]}>
              <Text style={[figmaStyles.fieldLabel, { fontSize: u(14, sx) }]}>Cost Price</Text>
              <View style={[figmaStyles.inputShell, { height: u(55, sx), borderRadius: u(10, sx), marginTop: u(8, sx) }]}>
                <Text style={figmaStyles.inputPrefix}>$</Text>
                <TextInput
                  value={detailCostPrice}
                  onChangeText={setDetailCostPrice}
                  placeholder="0.00"
                  placeholderTextColor="#9f9e9e"
                  style={figmaStyles.input}
                  keyboardType="decimal-pad"
                  editable={!detailStoreConfigLoading && !detailStoreConfigSaving}
                />
              </View>
            </View>
          </View>
          {detailProfitMargin ? (
            <Text style={[figmaStyles.marginHint, { fontSize: u(13, sx), marginTop: u(10, sx) }]}>
              Est. margin ${detailProfitMargin.profit} · {detailProfitMargin.margin}%
            </Text>
          ) : null}
        </View>

        <View style={[figmaStyles.configCard, { width: contentW, borderRadius: u(10, sx), marginTop: u(16, sx) }, cardShadow()]}>
          <View style={figmaStyles.configCardHeader}>
            <View
              style={[
                figmaStyles.configIconWell,
                { width: configIconSize, height: configIconSize, borderRadius: u(10, sx) },
              ]}
            >
              <ProductDetailStoreReadIcon width={configIconSize} height={configIconSize} />
            </View>
            <Text style={[figmaStyles.configCardTitle, { fontSize: u(18, sx), lineHeight: u(33, sx), marginLeft: u(12, sx) }]}>
              How It Reads In Your Store
            </Text>
          </View>
          <Text style={[figmaStyles.fieldLabel, { fontSize: u(14, sx) }]}>Description</Text>
          <TextInput
            value={detailProductDescription}
            onChangeText={setDetailProductDescription}
            placeholder="Short, friendly description for this products"
            placeholderTextColor="#9f9e9e"
            style={[
              figmaStyles.textArea,
              { minHeight: u(100, sx), borderRadius: u(10, sx), marginTop: u(8, sx) },
            ]}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            editable={!detailStoreConfigLoading && !detailStoreConfigSaving}
          />
        </View>

        <View style={[figmaStyles.configCard, { width: contentW, borderRadius: u(10, sx), marginTop: u(16, sx) }, cardShadow()]}>
          <View style={figmaStyles.configCardHeader}>
            <View
              style={[
                figmaStyles.configIconWell,
                { width: configIconSize, height: configIconSize, borderRadius: u(10, sx) },
              ]}
            >
              <ProductDetailSpecialOfferIcon width={configIconSize} height={configIconSize} />
            </View>
            <Text style={[figmaStyles.configCardTitle, { fontSize: u(18, sx), lineHeight: u(33, sx), marginLeft: u(12, sx) }]}>
              Special Offer
            </Text>
          </View>
          <View style={figmaStyles.dealToggleRow}>
            <Text style={[figmaStyles.dealToggleLabel, { fontSize: u(14, sx), flex: 1 }]}>Turn on for this product</Text>
            <Switch
              value={detailDealEnabled}
              onValueChange={(v) => {
                setDetailDealEnabled(v);
                if (!v) {
                  setDetailDealPrice('');
                  setDetailDealDescription('');
                }
              }}
              disabled={detailStoreConfigLoading || detailStoreConfigSaving}
              trackColor={{ false: '#E5E7EB', true: '#86efac' }}
              thumbColor={detailDealEnabled ? '#083b30' : '#f4f4f5'}
            />
          </View>
          <Text style={[figmaStyles.fieldLabel, { fontSize: u(14, sx), marginTop: u(12, sx), opacity: detailDealEnabled ? 1 : 0.55 }]}>
            Deal Price
          </Text>
          <View
            style={[
              figmaStyles.inputShell,
              { height: u(55, sx), borderRadius: u(10, sx), marginTop: u(8, sx), opacity: detailDealEnabled ? 1 : 0.6 },
            ]}
          >
            <Text style={figmaStyles.inputPrefix}>$</Text>
            <TextInput
              value={detailDealPrice}
              onChangeText={setDetailDealPrice}
              placeholder="0.00"
              placeholderTextColor="#9f9e9e"
              style={figmaStyles.input}
              keyboardType="decimal-pad"
              editable={detailDealEnabled && !detailStoreConfigLoading && !detailStoreConfigSaving}
            />
          </View>
          <Text style={[figmaStyles.fieldLabel, { fontSize: u(14, sx), marginTop: u(12, sx), opacity: detailDealEnabled ? 1 : 0.55 }]}>
            Deal message
          </Text>
          <TextInput
            value={detailDealDescription}
            onChangeText={setDetailDealDescription}
            placeholder="e.g. limited time, Buy 2 get 1"
            placeholderTextColor="#9f9e9e"
            style={[
              figmaStyles.textArea,
              {
                minHeight: u(80, sx),
                borderRadius: u(10, sx),
                marginTop: u(8, sx),
                opacity: detailDealEnabled ? 1 : 0.6,
              },
            ]}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            editable={detailDealEnabled && !detailStoreConfigLoading && !detailStoreConfigSaving}
          />
          {detailCustomerPricePreview ? (
            <Text style={[figmaStyles.marginHint, { fontSize: u(13, sx), marginTop: u(10, sx) }]}>
              Customer view · List ${detailCustomerPricePreview.list} · Deal ${detailCustomerPricePreview.deal}
            </Text>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save pricing and offers"
          disabled={detailStoreConfigLoading || detailStoreConfigSaving}
          onPress={onSaveStoreProductConfig}
          style={[
            figmaStyles.saveBtn,
            {
              width: contentW,
              height: u(55, sx),
              borderRadius: u(10, sx),
              marginTop: u(20, sx),
            },
            (detailStoreConfigLoading || detailStoreConfigSaving) && { opacity: 0.55 },
          ]}
        >
          <Image
            source={CTA_BG}
            style={StyleSheet.absoluteFillObject}
            resizeMode="stretch"
            accessibilityIgnoresInvertColors
          />
          <View style={figmaStyles.saveBtnLabelWrap}>
            <Text
              style={[figmaStyles.saveBtnText, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}
              {...androidNoFontPadding}
            >
              {detailStoreConfigSaving ? 'Saving…' : 'SAVE PRICING & OFFERS'}
            </Text>
          </View>
        </Pressable>
      </View>

      <View style={{ marginTop: u(24, sx), paddingHorizontal: insetX }}>
        <ProductStockHistoryChart inventoryId={inventoryId} productId={productId} />
      </View>
    </>
  );
}

const FIGMA_AFTER_HEADLINE_GAP = 58;

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false } : {};

const figmaStyles = StyleSheet.create({
  stockCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#efefef',
    alignItems: 'center',
  },
  stockWell: {
    backgroundColor: 'rgba(4,193,41,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockCount: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#070606',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  stockWellLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#070606',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  stockBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  stockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e6e6',
  },
  stockBtnText: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#2a2929',
    textTransform: 'capitalize',
  },
  storeListingEyebrow: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#083b30',
    textTransform: 'capitalize',
  },
  pricingHeadline: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#0d0d0d',
    textTransform: 'capitalize',
  },
  pricingSub: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#323232',
  },
  configCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#efefef',
    padding: 16,
    overflow: 'hidden',
  },
  configCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  configIconWell: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  configCardTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#070606',
    flex: 1,
    textTransform: 'capitalize',
  },
  priceRow: {
    flexDirection: 'row',
  },
  priceField: {
    flex: 1,
  },
  fieldLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#282727',
    letterSpacing: 0.14,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 2,
  },
  inputPrefix: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: '#070606',
    marginRight: 4,
  },
  input: {
    flex: 1,
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: '#070606',
    paddingVertical: 0,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 14,
    color: '#070606',
  },
  marginHint: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#083b30',
  },
  dealToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dealToggleLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#070606',
  },
  saveBtn: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnLabelWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
});
