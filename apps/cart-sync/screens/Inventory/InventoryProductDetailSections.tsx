import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import { ProductStockHistoryChart } from './ProductStockHistoryChart';
import {
  ProductDetailPriceProfitIcon,
  ProductDetailStoreReadIcon,
  ProductDetailSpecialOfferIcon,
  FIGMA_PRODUCT_DETAIL_CONFIG_ICON_PT,
} from './productDetailsSvgAssets';
import { ProductDetailInfoSection } from './ProductDetailInfoSection';
import { ProductDetailShadowCard } from './ProductDetailShadowCard';
import {
  productDetailFieldShadow,
  productDetailU as u,
} from './productDetailsShared';

const CONFIG_CARD_COPY = {
  priceProfit: {
    title: 'Price & Profit',
    subtitle: 'Regular selling price and what you pay per unit',
  },
  storeRead: {
    title: 'How It Reads In Your Store',
    subtitle: 'Shown to customers alongside the product',
  },
  specialOffer: {
    title: 'Special Offer',
    subtitle: 'Optional — highlights a lower price and a short line of copy',
  },
} as const;

type IconVariant = 'price' | 'store' | 'offer';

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
  brand: string;
  category: string;
  upc: string;
  ingredients?: string;
  onSaveStoreProductConfig: () => void;
  setDetailProductPrice: (v: string) => void;
  setDetailCostPrice: (v: string) => void;
  setDetailProductDescription: (v: string) => void;
  setDetailDealEnabled: (v: boolean) => void;
  setDetailDealPrice: (v: string) => void;
  setDetailDealDescription: (v: string) => void;
};

function sanitizeDecimalInput(text: string): string {
  if (!text) return '';
  let clean = text.replace(/[^0-9.]/g, '');
  const parts = clean.split('.');
  if (parts.length > 2) {
    clean = parts[0] + '.' + parts.slice(1).join('');
  }
  const parts2 = clean.split('.');
  const integerPart = parts2[0] || '';
  let decimalPart = parts2[1];
  const limitedInteger = integerPart.slice(0, 6);
  if (decimalPart !== undefined) {
    decimalPart = decimalPart.slice(0, 2);
    return `${limitedInteger}.${decimalPart}`;
  }
  return limitedInteger;
}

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
  brand,
  category,
  upc,
  ingredients,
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
  const configCardPad = u(16, sx);

  const handlePriceChange = (v: string) => {
    setDetailProductPrice(sanitizeDecimalInput(v));
  };
  const handleCostPriceChange = (v: string) => {
    setDetailCostPrice(sanitizeDecimalInput(v));
  };
  const handleDealPriceChange = (v: string) => {
    setDetailDealPrice(sanitizeDecimalInput(v));
  };

  const renderConfigCardHeader = (
    variant: IconVariant,
    Icon: React.ComponentType<{ width: number; height: number }>,
    title: string,
    subtitle: string,
  ) => {
    const wellStyle =
      variant === 'offer'
        ? figmaStyles.configIconWellOffer
        : variant === 'store'
          ? figmaStyles.configIconWellGreen
          : null;

    return (
      <View style={[figmaStyles.configCardHeader, { marginBottom: u(16, sx) }]}>
        {variant === 'price' ? (
          <View style={{ width: configWellSize, height: configWellSize }}>
            <Icon width={configWellSize} height={configWellSize} />
          </View>
        ) : (
          <View
            style={[
              figmaStyles.configIconWell,
              wellStyle,
              {
                width: configWellSize,
                height: configWellSize,
                borderRadius: u(13, sx),
              },
            ]}
          >
            <Icon width={configIconInner} height={configIconInner} />
          </View>
        )}
        <View style={{ flex: 1, marginLeft: u(12, sx), minWidth: 0 }}>
          <Text
            style={[
              figmaStyles.configCardTitle,
              { fontSize: u(18, sx), lineHeight: u(33, sx) },
            ]}
          >
            {title}
          </Text>
          <Text
            style={[
              figmaStyles.configCardSubtitle,
              { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(4, sx) },
            ]}
          >
            {subtitle}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View>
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

        {/* Figma 335:1391 — Price & Profit */}
        <ProductDetailShadowCard
          shadow="block"
          sx={sx}
          style={{ width: contentW, marginTop: u(24, sx) }}
          surfaceStyle={{ padding: configCardPad }}
        >
          {renderConfigCardHeader(
            'price',
            ProductDetailPriceProfitIcon,
            CONFIG_CARD_COPY.priceProfit.title,
            CONFIG_CARD_COPY.priceProfit.subtitle,
          )}
          <View style={figmaStyles.priceRow}>
            <View style={figmaStyles.priceField}>
              <Text style={[figmaStyles.fieldLabel, { fontSize: u(14, sx) }]}>Selling Price</Text>
              <View style={[figmaStyles.inputShell, { height: u(55, sx), borderRadius: u(10, sx), marginTop: u(8, sx) }]}>
                <Text style={figmaStyles.inputPrefix}>$</Text>
                <TextInput
                  value={detailProductPrice}
                  onChangeText={handlePriceChange}
                  maxLength={9}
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
                  onChangeText={handleCostPriceChange}
                  maxLength={9}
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
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: u(10, sx), gap: 2 }}>
              <Text style={[figmaStyles.marginHint, { fontSize: u(13, sx) }]}>
                Est. margin
              </Text>
              <Text
                style={[figmaStyles.marginHint, { fontSize: u(13, sx) }]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                ${detailProfitMargin.profit} · {detailProfitMargin.margin}%
              </Text>
            </View>
          ) : null}
        </ProductDetailShadowCard>

        {/* Figma 336:1416 — How It Reads In Your Store */}
        <ProductDetailShadowCard
          shadow="block"
          sx={sx}
          style={{ width: contentW, marginTop: u(16, sx) }}
          surfaceStyle={{ padding: configCardPad }}
        >
          {renderConfigCardHeader(
            'store',
            ProductDetailStoreReadIcon,
            CONFIG_CARD_COPY.storeRead.title,
            CONFIG_CARD_COPY.storeRead.subtitle,
          )}
          <Text style={[figmaStyles.fieldLabel, { fontSize: u(14, sx) }]}>Description</Text>
          <TextInput
            value={detailProductDescription}
            onChangeText={setDetailProductDescription}
            maxLength={500}
            placeholder="Short, friendly description for this products"
            placeholderTextColor="#9f9e9e"
            style={[
              figmaStyles.textArea,
              { minHeight: u(114, sx), borderRadius: u(10, sx), marginTop: u(8, sx) },
            ]}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            editable={!detailStoreConfigLoading && !detailStoreConfigSaving}
          />
        </ProductDetailShadowCard>

        {/* Figma 336:1421 — Special Offer */}
        <ProductDetailShadowCard
          shadow="block"
          sx={sx}
          style={{ width: contentW, marginTop: u(16, sx) }}
          surfaceStyle={{ padding: configCardPad }}
        >
          {renderConfigCardHeader(
            'offer',
            ProductDetailSpecialOfferIcon,
            CONFIG_CARD_COPY.specialOffer.title,
            CONFIG_CARD_COPY.specialOffer.subtitle,
          )}

          <View
            style={[
              figmaStyles.dealToggleBox,
              {
                borderRadius: u(10, sx),
                paddingHorizontal: u(14, sx),
                paddingVertical: u(14, sx),
                marginBottom: u(16, sx),
              },
            ]}
          >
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
              style={{ marginRight: u(12, sx) }}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[figmaStyles.dealToggleTitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>
                Turn on for this product
              </Text>
              <Text
                style={[
                  figmaStyles.dealToggleDescription,
                  { fontSize: u(12, sx), lineHeight: u(17, sx), marginTop: u(4, sx) },
                ]}
              >
                When on, shoppers can see your deal price and message in the customer app.
              </Text>
            </View>
          </View>

          <Text
            style={[
              figmaStyles.fieldLabel,
              { fontSize: u(14, sx), opacity: detailDealEnabled ? 1 : 0.55 },
            ]}
          >
            Deal Price
          </Text>
          <View
            style={[
              figmaStyles.inputShell,
              {
                height: u(55, sx),
                borderRadius: u(10, sx),
                marginTop: u(8, sx),
                opacity: detailDealEnabled ? 1 : 0.6,
              },
            ]}
          >
            <Text style={figmaStyles.inputPrefix}>$</Text>
            <TextInput
              value={detailDealPrice}
              onChangeText={handleDealPriceChange}
              maxLength={9}
              placeholder="0.00"
              placeholderTextColor="#9f9e9e"
              style={figmaStyles.input}
              keyboardType="decimal-pad"
              editable={detailDealEnabled && !detailStoreConfigLoading && !detailStoreConfigSaving}
            />
          </View>
          <Text
            style={[
              figmaStyles.fieldLabel,
              { fontSize: u(14, sx), marginTop: u(12, sx), opacity: detailDealEnabled ? 1 : 0.55 },
            ]}
          >
            Deal message
          </Text>
          <TextInput
            value={detailDealDescription}
            onChangeText={setDetailDealDescription}
            maxLength={100}
            placeholder="e.g. limited time, Buy 2 get 1"
            placeholderTextColor="#9f9e9e"
            style={[
              figmaStyles.textArea,
              {
                minHeight: u(114, sx),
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
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: u(10, sx), gap: 2 }}>
              <Text style={[figmaStyles.marginHint, { fontSize: u(13, sx) }]}>
                Customer view
              </Text>
              <Text
                style={[figmaStyles.marginHint, { fontSize: u(13, sx) }]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                · List ${detailCustomerPricePreview.list} · Deal ${detailCustomerPricePreview.deal}
              </Text>
            </View>
          ) : null}
        </ProductDetailShadowCard>

        <View
          style={[
            figmaStyles.saveBtnShadow,
            {
              width: contentW,
              marginTop: u(20, sx),
              borderRadius: u(10, sx),
            },
            (detailStoreConfigLoading || detailStoreConfigSaving) && { opacity: 0.55 },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save pricing and offers"
            disabled={detailStoreConfigLoading || detailStoreConfigSaving}
            onPress={onSaveStoreProductConfig}
            style={[
              figmaStyles.saveBtn,
              {
                width: '100%',
                height: u(55, sx),
                borderRadius: u(10, sx),
              },
            ]}
          >
            <FigmaPrimaryButtonFill fromLeft style={StyleSheet.absoluteFillObject} />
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

        <ProductDetailInfoSection sx={sx} brand={brand} category={category} upc={upc} ingredients={ingredients} />
      </View>

      <View style={{ marginTop: u(24, sx) }}>
        <Text style={[figmaStyles.sectionTitle, { fontSize: u(18, sx), lineHeight: u(28, sx) }]}>
          Stock History
        </Text>
        <ProductDetailShadowCard
          sx={sx}
          style={{ width: contentW, marginTop: u(16, sx) }}
          surfaceStyle={[
            figmaStyles.graphWell,
            {
              minHeight: u(280, sx),
              borderRadius: u(10, sx),
            },
          ]}
        >
          <ProductStockHistoryChart inventoryId={inventoryId} productId={productId} />
        </ProductDetailShadowCard>
      </View>
    </View>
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
  configCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  configIconWell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  configIconWellGreen: {
    backgroundColor: 'rgba(4,193,41,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(4,193,41,0.15)',
  },
  configIconWellOffer: {
    backgroundColor: 'rgba(255,197,8,0.14)',
    borderWidth: 1,
    borderColor: '#ffc508',
  },
  configCardTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#070606',
    textTransform: 'capitalize',
  },
  configCardSubtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#515151',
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
    ...productDetailFieldShadow(),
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
    fontSize: 16,
    color: '#070606',
    ...productDetailFieldShadow(),
  },
  marginHint: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#083b30',
  },
  dealToggleBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#ffffff',
    ...productDetailFieldShadow(),
  },
  dealToggleTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#282727',
    letterSpacing: 0.14,
  },
  dealToggleDescription: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#9f9e9e',
    letterSpacing: 0.12,
  },
  saveBtnShadow: {
    shadowColor: 'rgba(8,59,48,0.35)',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 6,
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
