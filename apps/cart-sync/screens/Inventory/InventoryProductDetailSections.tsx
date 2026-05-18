import React from 'react';
import {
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
  ProductDetailPriceProfitIcon,
  ProductDetailStoreReadIcon,
  ProductDetailSpecialOfferIcon,
  FIGMA_PRODUCT_DETAIL_CONFIG_ICON_PT,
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
  sx: number;
  contentW: number;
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
  onSaveStoreProductConfig: () => void;
  setDetailProductPrice: (v: string) => void;
  setDetailCostPrice: (v: string) => void;
  setDetailProductDescription: (v: string) => void;
  setDetailDealEnabled: (v: boolean) => void;
  setDetailDealPrice: (v: string) => void;
  setDetailDealDescription: (v: string) => void;
};

export default function InventoryProductDetailSections({
  sx,
  contentW,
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
  onSaveStoreProductConfig,
  setDetailProductPrice,
  setDetailCostPrice,
  setDetailProductDescription,
  setDetailDealEnabled,
  setDetailDealPrice,
  setDetailDealDescription,
}: InventoryProductDetailSectionsProps) {
  const configWellSize = u(FIGMA_PRODUCT_DETAIL_CONFIG_ICON_PT, sx);
  const configIconInner = u(40, sx);

  return (
    <>
      <View style={{ marginTop: u(28, sx) }}>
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
                { width: configWellSize, height: configWellSize, borderRadius: u(10, sx) },
              ]}
            >
              <ProductDetailPriceProfitIcon width={configIconInner} height={configIconInner} />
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
                { width: configWellSize, height: configWellSize, borderRadius: u(10, sx) },
              ]}
            >
              <ProductDetailStoreReadIcon width={configIconInner} height={configIconInner} />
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
                { width: configWellSize, height: configWellSize, borderRadius: u(10, sx) },
              ]}
            >
              <ProductDetailSpecialOfferIcon width={configIconInner} height={configIconInner} />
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

      <View style={{ marginTop: u(24, sx) }}>
        <Text style={[figmaStyles.sectionTitle, { fontSize: u(18, sx), lineHeight: u(28, sx) }]}>
          Stock History
        </Text>
        <View
          style={[
            figmaStyles.graphWell,
            {
              width: contentW,
              minHeight: u(280, sx),
              borderRadius: u(10, sx),
              marginTop: u(16, sx),
            },
            cardShadow(),
          ]}
        >
          <ProductStockHistoryChart inventoryId={inventoryId} productId={productId} />
        </View>
      </View>
    </>
  );
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false } : {};

const figmaStyles = StyleSheet.create({
  graphWell: {
    backgroundColor: 'rgba(4,193,41,0.11)',
    borderWidth: 1,
    borderColor: '#efefef',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: 12,
    overflow: 'hidden',
  },
  storeListingEyebrow: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#083b30',
    textTransform: 'capitalize',
  },
  sectionTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#070606',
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
    backgroundColor: 'rgba(4,193,41,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.2)',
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
