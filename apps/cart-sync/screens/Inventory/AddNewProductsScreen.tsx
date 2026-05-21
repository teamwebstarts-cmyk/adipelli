import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import UploadProductImageIcon from '../../assets/images/add new product/upload podcut imge icons.svg';
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import { AppScreenStatusBar } from '../components/AppScreenHeader';
import {
  FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT,
  FIGMA_CART_HEADER_BOTTOM_PAD_PT,
  FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT,
  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT,
  HEADER_BACK_MARGIN_LEFT_PT,
} from '../constants/screenHeader';

const FIGMA_W = 428;
/** Figma add-product step 1 — upload drop zone */
const FIGMA_UPLOAD_W_PT = 385;
const FIGMA_UPLOAD_H_PT = 156.34;
const FIGMA_UPLOAD_LEFT_PT = 21.5;
const FIGMA_UPLOAD_TOP_AFTER_HEADER_PT = 40.76;
const FIGMA_UPLOAD_RADIUS_PT = 15;
const FIGMA_UPLOAD_BORDER_PT = 1.5;

type FlowStep = 1 | 2 | 3 | 4;

const C = {
  headerGreen: '#083b30',
  accentYellow: '#ffc508',
  placeholder: '#c7c7c7',
  label: '#282727',
  body: '#070606',
  numericPlaceholder: '#9f9e9e',
  hint: '#515151',
  tagHint: '#696969',
  fieldBorder: '#dddddd',
  uploadFill: 'rgba(4, 193, 41, 0.09)',
  uploadBorder: '#083b30',
  star: '#d32f2f',
  backBtnBorder: 'rgba(8, 59, 48, 0.17)',
};

const ASSETS = {
  headerBg: require('../../assets/images/dashboard/header-bg.png'),
  bodyGradientBg: require('../../assets/images/dashboard/body-gradient-bg.png'),
  backChevron: require('../../assets/images/dashboard/back-chevron-figma.png'),
};

type FormDataType = {
  name: string;
  description: string;
  category: string;
  brand: string;
  price: string;
  costPrice: string;
  stock: string;
  minStock: string;
  maxStock: string;
  sku: string;
  upc: string;
  barcode: string;
  variants: string;
  weight: string;
  dimensions: string;
  manufacturer: string;
  supplier: string;
  warranty: string;
  tags: string;
  notes: string;
  image: string;
};

type Props = {
  formData: FormDataType;
  selectedProduct: any;
  uploadedImageUrl: string | null;
  isUploadingImage: boolean;
  isSaving: boolean;
  availableCategoryOptions: string[];
  showCreateCategoryOption: boolean;
  onBackToList: () => void;
  onUploadImage: () => void;
  onRemoveImage: () => void;
  onSave: () => void;
  onUpdateField: (field: keyof FormDataType, value: string) => void;
  profitMargin: { profit: string; margin: string } | null;
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function fieldShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 5,
  };
}

function FieldLabel({ sx, text, required = true }: { sx: number; text: string; required?: boolean }) {
  return (
    <Text style={[styles.fieldLabelText, { fontSize: u(16, sx), letterSpacing: 0.16 }]}>
      {text}
      {required ? <Text style={{ color: C.star }}>*</Text> : null}
    </Text>
  );
}

type ProductImageUploadZoneProps = {
  sx: number;
  width: number;
  height: number;
  marginTop: number;
  marginLeft: number;
  uploadedImageUrl: string | null;
  isUploadingImage: boolean;
  onPress: () => void;
  onRemoveImage: () => void;
};

function ProductImageUploadZone({
  sx,
  width,
  height,
  marginTop,
  marginLeft,
  uploadedImageUrl,
  isUploadingImage,
  onPress,
  onRemoveImage,
}: ProductImageUploadZoneProps) {
  const iconSize = u(54, sx);
  const borderW = u(FIGMA_UPLOAD_BORDER_PT, sx);
  const radius = u(FIGMA_UPLOAD_RADIUS_PT, sx);

  return (
    <Pressable
      onPress={onPress}
      disabled={isUploadingImage}
      style={[
        styles.uploadZone,
        {
          width,
          height,
          marginTop,
          marginLeft,
          borderRadius: radius,
          borderWidth: borderW,
        },
      ]}
    >
      {uploadedImageUrl ? (
        <View style={styles.uploadPreviewWrap}>
          <Image
            source={{ uri: uploadedImageUrl }}
            style={{ width: width - borderW * 2, height: height - borderW * 2, borderRadius: radius - borderW }}
            resizeMode="cover"
          />
          <Pressable
            onPress={onRemoveImage}
            hitSlop={8}
            style={{
              position: 'absolute',
              bottom: u(8, sx),
              paddingHorizontal: u(10, sx),
              paddingVertical: u(4, sx),
              backgroundColor: 'rgba(255,255,255,0.92)',
              borderRadius: u(6, sx),
            }}
          >
            <Text style={[styles.uploadRemoveLabel, { fontSize: u(12, sx) }]}>Remove Image</Text>
          </Pressable>
        </View>
      ) : isUploadingImage ? (
        <ActivityIndicator size="large" color={C.uploadBorder} />
      ) : (
        <>
          <UploadProductImageIcon width={iconSize} height={iconSize} />
          <Text style={[styles.uploadTitle, { fontSize: u(16, sx), marginTop: u(8, sx), lineHeight: u(22, sx) }]}>
            Upload Product Image
          </Text>
          <Text style={[styles.uploadHint, { fontSize: u(12, sx), marginTop: u(4, sx), lineHeight: u(16, sx) }]}>
            JPG, PNG or WEBP (Max 5MB)
          </Text>
        </>
      )}
    </Pressable>
  );
}

export default function AddNewProductsScreen({
  formData,
  selectedProduct,
  uploadedImageUrl,
  isUploadingImage,
  isSaving,
  availableCategoryOptions,
  showCreateCategoryOption,
  onBackToList,
  onUploadImage,
  onRemoveImage,
  onSave,
  onUpdateField,
  profitMargin,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const HEADER_PX = u(174, sx);
  const contentW = u(FIGMA_UPLOAD_W_PT, sx);
  const contentInsetX = u(FIGMA_UPLOAD_LEFT_PT, sx);
  const uploadZoneH = u(FIGMA_UPLOAD_H_PT, sx);
  const uploadZoneTop = u(FIGMA_UPLOAD_TOP_AFTER_HEADER_PT, sx);
  const progressH = u(4, sx);
  const [flowStep, setFlowStep] = useState<FlowStep>(1);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const progressFillW =
    flowStep === 1 ? u(107, sx) : flowStep === 2 ? u(214, sx) : flowStep === 3 ? u(321, sx) : screenW;

  const bodyGradH = screenW * (1040 / 428);
  const scrollMinHeight = Math.max(
    screenH,
    insets.top +
    insets.bottom +
    (flowStep === 1 ? u(780, sx) : flowStep === 2 ? u(640, sx) : flowStep === 3 ? u(960, sx) : u(920, sx)),
  );

  const halfGutter = u(15, sx);
  const halfW = (contentW - halfGutter) / 2;
  const btnW = u(180, sx);
  const goToTop = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ x: 0, y: 0, animated: true });
    });
  };
  const goToStep = (step: FlowStep) => {
    setFlowStep(step);
    goToTop();
  };

  const handleHeaderBack = () => {
    if (flowStep === 1) onBackToList();
    else goToStep((flowStep - 1) as FlowStep);
  };

  const headerBlockH = insets.top + HEADER_PX;

  return (
    <View style={styles.root}>
      <AppScreenStatusBar />
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH }]}>
          <Image
            source={ASSETS.headerBg}
            style={{ position: 'absolute', top: 0, left: 0, width: screenW, height: headerBlockH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <View style={[styles.headerOverlay, { paddingTop: insets.top, paddingBottom: u(FIGMA_CART_HEADER_BOTTOM_PAD_PT, sx) }]} pointerEvents="box-none">
            <View style={[styles.headerInner, { paddingHorizontal: u(21.38, sx) }]}>
              <Pressable onPress={handleHeaderBack} style={[styles.backHit, { marginTop: u(FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT, sx), marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}>
                <Image source={ASSETS.backChevron} style={{ height: u(15, sx), aspectRatio: 23 / 18 }} resizeMode="contain" />
              </Pressable>
              <View style={[styles.headerTitleRow, { marginTop: u(FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT, sx) }]}>
                <Text style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}>Add New Product</Text>
                <View style={styles.headerTitleRowSpacer} />
                <Text style={[styles.stepNavText, { fontSize: u(16, sx), lineHeight: u(20, sx) }]}>Step {flowStep} of 4</Text>
              </View>
              <Text style={[styles.subtitleNeue, { marginTop: u(FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT, sx), fontSize: u(14, sx), lineHeight: u(25, sx), maxWidth: u(309, sx), color: '#ffffff' }]}>
                Set up your store in minutes.
              </Text>
            </View>
          </View>
        </View>
        <View style={[styles.progressTrack, { height: progressH, width: screenW }]}>
          <View style={[styles.progressFillBar, { width: progressFillW, height: progressH }]} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : u(12, sx)}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            {
              flexGrow: 1,
              minHeight: scrollMinHeight,
              paddingBottom: Math.max(insets.bottom, u(120, sx)),
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
        >
          <View style={[styles.decorAnchor, { height: Math.max(scrollMinHeight, bodyGradH), width: screenW }]} pointerEvents="none">
            <Image source={ASSETS.bodyGradientBg} style={{ width: screenW, height: Math.max(scrollMinHeight, bodyGradH) }} resizeMode="cover" />
          </View>
          <View style={{ width: screenW, zIndex: 1 }}>
            {flowStep === 1 && (
              <>
                <ProductImageUploadZone
                  sx={sx}
                  width={contentW}
                  height={uploadZoneH}
                  marginTop={uploadZoneTop}
                  marginLeft={contentInsetX}
                  uploadedImageUrl={uploadedImageUrl}
                  isUploadingImage={isUploadingImage}
                  onPress={onUploadImage}
                  onRemoveImage={onRemoveImage}
                />

                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(44, sx), marginHorizontal: contentInsetX }]}>
                  Basic Information
                </Text>
                <View style={{ marginTop: u(26, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Product Name" />
                  <TextInput value={formData.name} onChangeText={(v) => onUpdateField('name', v)} placeholder="enter product name" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} />
                </View>
                <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Description" />
                  <TextInput value={formData.description} onChangeText={(v) => onUpdateField('description', v)} placeholder="Enter product description" placeholderTextColor={C.placeholder} multiline textAlignVertical="top" style={[styles.inputShell, { width: contentW, minHeight: u(120, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), paddingTop: Platform.OS === 'ios' ? u(14, sx) : u(12, sx), paddingBottom: u(14, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} />
                </View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX, zIndex: 20 }}>
                  <FieldLabel sx={sx} text="Category" />
                  <View style={[styles.selectShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), borderRadius: u(10, sx) }, fieldShadow()]}>
                    <TextInput
                      value={formData.category}
                      onChangeText={(v) => {
                        onUpdateField('category', v);
                        if (!isCategoryDropdownOpen) setIsCategoryDropdownOpen(true);
                      }}
                      onFocus={() => setIsCategoryDropdownOpen(true)}
                      onBlur={() => setTimeout(() => setIsCategoryDropdownOpen(false), 200)}
                      placeholder="select category"
                      placeholderTextColor={C.placeholder}
                      style={[styles.selectInput, { fontSize: u(16, sx), flex: 1 }]}
                    />
                    <Ionicons name="chevron-down" size={Math.round(u(18, sx))} color="#8a8a8a" />
                  </View>
                  {isCategoryDropdownOpen && (availableCategoryOptions.length > 0 || showCreateCategoryOption) && (
                    <View style={styles.dropdownPanel}>
                      <ScrollView
                        style={{ maxHeight: 220 }}
                        nestedScrollEnabled
                        keyboardShouldPersistTaps="handled"
                      >
                        {availableCategoryOptions.map((cat) => (
                          <TouchableOpacity
                            key={cat}
                            style={styles.optionRow}
                            onPress={() => {
                              onUpdateField('category', cat);
                              setIsCategoryDropdownOpen(false);
                            }}
                          >
                            <Text style={styles.optionText}>{cat.replace(/_/g, ' ')}</Text>
                          </TouchableOpacity>
                        ))}
                        {showCreateCategoryOption ? (
                          <>
                            {availableCategoryOptions.length > 0 && <View style={styles.divider} />}
                            <TouchableOpacity
                              style={styles.optionRow}
                              onPress={() => {
                                onUpdateField('category', (formData.category || '').trim());
                                setIsCategoryDropdownOpen(false);
                              }}
                            >
                              <View>
                                <Text style={styles.optionText}>{(formData.category || '').trim()}</Text>
                                <Text style={styles.optionSubText}>Use this as a new category</Text>
                              </View>
                            </TouchableOpacity>
                          </>
                        ) : null}
                      </ScrollView>
                    </View>
                  )}
                </View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Brand" />
                  <TextInput value={formData.brand} onChangeText={(v) => onUpdateField('brand', v)} placeholder="enter brand name" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} />
                </View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Tags" required={false} />
                  <TextInput value={formData.tags} onChangeText={(v) => onUpdateField('tags', v)} placeholder="e.g., wireless, premium, bestseller" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} />
                  <Text style={[styles.tagsHelper, { fontSize: u(12, sx), marginTop: u(8, sx) }]}>Separate tags with commas</Text>
                </View>
                <View style={{ alignSelf: 'center', width: contentW, marginTop: u(32, sx) }}>
                  <View style={{ height: u(55, sx) }}>
                    <Pressable onPress={() => goToStep(2)} style={[styles.ctaGradient, { borderRadius: u(10, sx), overflow: 'hidden', width: '100%', height: '100%' }]}>
                      <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                      <Text style={[styles.ctaLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>CONTINUE</Text>
                    </Pressable>
                  </View>
                </View>
              </>
            )}

            {flowStep === 2 && (
              <>
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(28, sx), marginHorizontal: contentInsetX }]}>Pricing Information</Text>
                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(12, sx), justifyContent: 'space-between' }}>
                  <View style={{ width: halfW }}>
                    <FieldLabel sx={sx} text="Selling Price" />
                    <View style={[styles.moneyRow, { marginTop: u(10, sx), height: u(55, sx), borderRadius: u(10, sx), paddingLeft: u(18, sx), paddingRight: u(12, sx) }, fieldShadow()]}>
                      <Text style={[styles.dollarPrefix, { fontSize: u(16, sx) }]}>$</Text>
                      <TextInput value={formData.price} onChangeText={(v) => onUpdateField('price', v)} placeholder="0.00" placeholderTextColor={C.numericPlaceholder} keyboardType="decimal-pad" style={[styles.moneyInput, { fontSize: u(16, sx) }]} />
                    </View>
                  </View>
                  <View style={{ width: halfW }}>
                    <FieldLabel sx={sx} text="Cost Price" required={false} />
                    <View style={[styles.moneyRow, { marginTop: u(10, sx), height: u(55, sx), borderRadius: u(10, sx), paddingLeft: u(18, sx), paddingRight: u(12, sx) }, fieldShadow()]}>
                      <Text style={[styles.dollarPrefix, { fontSize: u(16, sx) }]}>$</Text>
                      <TextInput value={formData.costPrice} onChangeText={(v) => onUpdateField('costPrice', v)} placeholder="0.00" placeholderTextColor={C.numericPlaceholder} keyboardType="decimal-pad" style={[styles.moneyInput, { fontSize: u(16, sx) }]} />
                    </View>
                  </View>
                </View>
                {profitMargin ? (
                  <View style={[styles.marginCard, { width: contentW, alignSelf: 'center', marginTop: u(18, sx) }]}>
                    <Text style={styles.marginLabel}>Profit Margin</Text>
                    <Text style={styles.marginValue}>${profitMargin.profit} ({profitMargin.margin}%)</Text>
                  </View>
                ) : null}

                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(32, sx), marginHorizontal: contentInsetX }]}>Inventory Management</Text>
                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(12, sx), justifyContent: 'space-between' }}>
                  <View style={{ width: halfW }}>
                    <FieldLabel sx={sx} text="Current Stock" />
                    <TextInput value={formData.stock} onChangeText={(v) => onUpdateField('stock', v)} placeholder="0" placeholderTextColor={C.numericPlaceholder} keyboardType="number-pad" style={[styles.inputShell, { width: halfW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(18, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} />
                  </View>
                  <View style={{ width: halfW }}>
                    <FieldLabel sx={sx} text="Min Stock Alert" required={false} />
                    <TextInput value={formData.minStock} onChangeText={(v) => onUpdateField('minStock', v)} placeholder="0" placeholderTextColor={C.numericPlaceholder} keyboardType="number-pad" style={[styles.inputShell, { width: halfW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(18, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} />
                  </View>
                </View>

                <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Max Stock Capacity" required={false} />
                  <TextInput value={formData.maxStock} onChangeText={(v) => onUpdateField('maxStock', v)} placeholder="0" placeholderTextColor={C.placeholder} keyboardType="number-pad" style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} />
                </View>

                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(36, sx), justifyContent: 'space-between' }}>
                  <Pressable onPress={() => goToStep(1)} style={[styles.backStepBtn, { width: btnW, height: u(55, sx), borderRadius: u(10, sx) }]}><Text style={[styles.backStepBtnLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>BACK</Text></Pressable>
                  <Pressable onPress={() => goToStep(3)} style={[styles.ctaGradient, { width: btnW, height: u(55, sx), borderRadius: u(10, sx), overflow: 'hidden' }]}><FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} /><Text style={[styles.ctaLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>CONTINUE</Text></Pressable>
                </View>
              </>
            )}

            {flowStep === 3 && (
              <>
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(28, sx), marginHorizontal: contentInsetX }]}>Product Identification</Text>
                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(12, sx), justifyContent: 'space-between' }}>
                  <View style={{ width: halfW }}><FieldLabel sx={sx} text="SKU (Optional)" required={false} /><TextInput value={formData.sku} onChangeText={(v) => onUpdateField('sku', v)} placeholder="optional" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: halfW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(18, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                  <View style={{ width: halfW }}><FieldLabel sx={sx} text="UPC" /><TextInput value={formData.upc} onChangeText={(v) => onUpdateField('upc', v)} placeholder="enter UPC" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: halfW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(18, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                </View>
                <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Barcode/EAN" required={false} /><TextInput value={formData.barcode} onChangeText={(v) => onUpdateField('barcode', v)} placeholder="optional secondary barcode" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Variants" required={false} /><TextInput value={formData.variants} onChangeText={(v) => onUpdateField('variants', v)} placeholder="e.g., small, medium, large OR black, white, red" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /><Text style={[styles.tagsHelper, { fontSize: u(12, sx), marginTop: u(8, sx) }]}>Separate variants with commas</Text></View>
                <View style={{ width: screenW, height: 1, backgroundColor: '#e6e6e6', marginTop: u(22, sx) }} />
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(24, sx), marginHorizontal: contentInsetX }]}>Physical Properties</Text>
                <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Weight" required={false} /><TextInput value={formData.weight} onChangeText={(v) => onUpdateField('weight', v)} placeholder="e.g., 500g or .5kg" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Dimensions (L-W-H)" required={false} /><TextInput value={formData.dimensions} onChangeText={(v) => onUpdateField('dimensions', v)} placeholder="e.g., 20cm-5cm-10cm" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(36, sx), justifyContent: 'space-between' }}>
                  <Pressable onPress={() => goToStep(2)} style={[styles.backStepBtn, { width: btnW, height: u(55, sx), borderRadius: u(10, sx) }]}><Text style={[styles.backStepBtnLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>BACK</Text></Pressable>
                  <Pressable onPress={() => goToStep(4)} style={[styles.ctaGradient, { width: btnW, height: u(55, sx), borderRadius: u(10, sx), overflow: 'hidden' }]}><FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} /><Text style={[styles.ctaLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>CONTINUE</Text></Pressable>
                </View>
              </>
            )}

            {flowStep === 4 && (
              <>
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(28, sx), marginHorizontal: contentInsetX }]}>Supplier & Manufacture</Text>
                <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Manufacturer" required={false} /><TextInput value={formData.manufacturer} onChangeText={(v) => onUpdateField('manufacturer', v)} placeholder="enter manufacturer name" placeholderTextColor={C.numericPlaceholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Supplier" required={false} /><TextInput value={formData.supplier} onChangeText={(v) => onUpdateField('supplier', v)} placeholder="enter supplier name" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Warrant Period" required={false} /><TextInput value={formData.warranty} onChangeText={(v) => onUpdateField('warranty', v)} placeholder="e.g., 1 year, 6 months, No warranty" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ width: screenW, height: 1, backgroundColor: '#e6e6e6', marginTop: u(24, sx) }} />
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(24, sx), marginHorizontal: contentInsetX }]}>Additional Notes</Text>
                <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Internal Notes" required={false} /><TextInput value={formData.notes} onChangeText={(v) => onUpdateField('notes', v)} placeholder="add any internal notes or special instruction" placeholderTextColor={C.placeholder} multiline textAlignVertical="top" style={[styles.inputShell, { width: contentW, minHeight: u(120, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), paddingTop: Platform.OS === 'ios' ? u(14, sx) : u(12, sx), paddingBottom: u(14, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(36, sx), justifyContent: 'space-between' }}>
                  <Pressable onPress={onBackToList} style={[styles.backStepBtn, { width: btnW, height: u(55, sx), borderRadius: u(10, sx) }]}><Text style={[styles.backStepBtnLabel, { fontSize: u(15, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>CANCEL</Text></Pressable>
                  <Pressable disabled={isSaving} onPress={onSave} style={[styles.ctaGradient, { width: btnW, height: u(55, sx), borderRadius: u(10, sx), overflow: 'hidden', opacity: isSaving ? 0.7 : 1 }]}><FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />{isSaving ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={[styles.ctaLabel, { fontSize: u(14, sx), letterSpacing: u(0.5, sx), lineHeight: u(20, sx) }]}>{selectedProduct ? 'UPDATE PRODUCT' : 'SAVE PRODUCT'}</Text>}</Pressable>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', height: '100%', backgroundColor: '#ffffff' },
  keyboardAvoid: { flex: 1 },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: 'transparent' },
  scroll: { flex: 1, width: '100%' },
  scrollContent: { width: '100%' },
  decorAnchor: { position: 'absolute', left: 0, top: 0, zIndex: -1 },
  headerBlock: { width: '100%', zIndex: 1, overflow: 'hidden', backgroundColor: C.headerGreen },
  headerOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 2, flexDirection: 'column' },
  headerInner: { width: '100%' },
  backHit: { alignSelf: 'flex-start', paddingVertical: 2, paddingRight: 12 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'baseline', width: '100%' },
  headerTitleRowSpacer: { flex: 1, minWidth: 10 },
  heroTitle: { fontFamily: 'Parkinsans_700Bold', color: '#ffffff', flexShrink: 1 },
  stepNavText: { fontFamily: 'Parkinsans_400Regular', color: '#ffffff', flexShrink: 0, textAlign: 'right' },
  subtitleNeue: { fontFamily: 'Inter_400Regular' },
  progressTrack: { backgroundColor: '#ffffff', zIndex: 1 },
  progressFillBar: { backgroundColor: C.accentYellow },
  uploadZone: {
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    backgroundColor: C.uploadFill,
    borderColor: C.uploadBorder,
    overflow: 'hidden',
  },
  uploadPreviewWrap: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  uploadRemoveLabel: { color: C.headerGreen, fontFamily: 'Parkinsans_500Medium' },
  uploadTitle: { fontFamily: 'Parkinsans_600SemiBold', color: C.body, textAlign: 'center', textTransform: 'capitalize' },
  uploadHint: { fontFamily: 'Parkinsans_400Regular', color: C.hint, textAlign: 'center' },
  sectionHeading: { fontFamily: 'Parkinsans_600SemiBold', color: C.body, textTransform: 'capitalize' },
  fieldLabelText: { fontFamily: 'Parkinsans_400Regular', color: C.label },
  inputShell: { fontFamily: 'Parkinsans_400Regular', borderWidth: 1, borderColor: C.fieldBorder, backgroundColor: '#ffffff', color: C.body },
  selectShell: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.fieldBorder, backgroundColor: '#ffffff' },
  selectInput: { fontFamily: 'Parkinsans_400Regular', paddingVertical: 0, color: C.body },
  moneyRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.fieldBorder, backgroundColor: '#ffffff' },
  dollarPrefix: { fontFamily: 'Parkinsans_500Medium', color: C.body, marginRight: 4 },
  moneyInput: { flex: 1, fontFamily: 'Parkinsans_400Regular', color: C.body, paddingVertical: 0 },
  tagsHelper: { fontFamily: 'Parkinsans_400Regular', color: C.tagHint, textTransform: 'lowercase' },
  backStepBtn: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: C.backBtnBorder, alignItems: 'center', justifyContent: 'center' },
  backStepBtnLabel: { fontFamily: 'Parkinsans_500Medium', color: C.headerGreen, textTransform: 'uppercase' },
  ctaGradient: { alignItems: 'center', justifyContent: 'center' },
  ctaLabel: { fontFamily: 'Parkinsans_500Medium', color: '#ffffff', textTransform: 'uppercase', zIndex: 1 },
  dropdownPanel: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  optionRow: { paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionText: { fontFamily: 'Parkinsans_500Medium', fontSize: 14, color: '#111827' },
  optionSubText: { fontFamily: 'Parkinsans_400Regular', fontSize: 12, color: '#6B7280' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 12 },
  marginCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6EFEA',
    backgroundColor: '#F7FCF9',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  marginLabel: {
    fontFamily: 'Parkinsans_500Medium',
    fontSize: 13,
    color: '#166534',
  },
  marginValue: {
    marginTop: 2,
    fontFamily: 'Parkinsans_600SemiBold',
    fontSize: 15,
    color: '#14532d',
  },
});
