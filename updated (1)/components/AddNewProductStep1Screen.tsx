import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { HEADER_BAND_PT, HEADER_BACK_MARGIN_LEFT_PT } from '../constants/screenHeader';

/** Figma: Add New Product — steps 1 `101:10026`, 2 `101:10289`, 3 `101:10543`, 4 `101:10801`. */
const FIGMA_W = 428;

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
  uploadIconCircleFill: 'rgba(4, 193, 41, 0.26)',
  uploadIconCircleRing: 'rgba(8, 59, 48, 0.18)',
  star: '#d32f2f',
  backBtnBorder: 'rgba(8, 59, 48, 0.17)',
};

const ASSETS = {
  headerBg: require('../assets/images/header-bg.png'),
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  ctaBg: require('../assets/images/cta-bg.png'),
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

function FieldLabel({
  sx,
  text,
  required = true,
}: {
  sx: number;
  text: string;
  required?: boolean;
}) {
  return (
    <Text style={[styles.fieldLabelText, { fontSize: u(16, sx), letterSpacing: 0.16 }]}>
      {text}
      {required ? <Text style={{ color: C.star }}>*</Text> : null}
    </Text>
  );
}

type Props = { onBack: () => void };

export default function AddNewProductStep1Screen({ onBack }: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const HEADER_PX = HEADER_BAND_PT;
  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const progressH = u(4, sx);
  /** Figma: step 1 → 107, 2 → 214, 3 → 321, 4 → full (428). */
  const [flowStep, setFlowStep] = useState<FlowStep>(1);
  const progressFillW =
    flowStep === 1
      ? u(107, sx)
      : flowStep === 2
        ? u(214, sx)
        : flowStep === 3
          ? u(321, sx)
          : screenW;
  const backIconH = u(15, sx);

  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [tags, setTags] = useState('');

  const [sellingPrice, setSellingPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [currentStock, setCurrentStock] = useState('');
  const [minStockAlert, setMinStockAlert] = useState('');
  const [maxStockCapacity, setMaxStockCapacity] = useState('');

  const [skuOptional, setSkuOptional] = useState('');
  const [upc, setUpc] = useState('');
  const [barcodeEan, setBarcodeEan] = useState('');
  const [variants, setVariants] = useState('');
  const [weight, setWeight] = useState('');
  const [dimensionsLwh, setDimensionsLwh] = useState('');

  const [manufacturer, setManufacturer] = useState('');
  const [supplier, setSupplier] = useState('');
  const [warrantPeriod, setWarrantPeriod] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const bodyGradH = screenW * (1040 / 428);
  const scrollMinHeight = Math.max(
    screenH,
    insets.top +
      insets.bottom +
      (flowStep === 1
        ? u(780, sx)
        : flowStep === 2
          ? u(640, sx)
          : flowStep === 3
            ? u(960, sx)
            : u(920, sx)),
  );

  const halfGutter = u(15, sx);
  const halfW = (contentW - halfGutter) / 2;
  const btnW = u(180, sx);

  const handleHeaderBack = () => {
    if (flowStep === 1) onBack();
    else setFlowStep((flowStep - 1) as FlowStep);
  };

  return (
    <View style={styles.root}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: insets.top + HEADER_PX }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: HEADER_PX }]}>
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: HEADER_PX }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: u(18, sx),
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: u(21.38, sx) }]}>
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel={flowStep === 1 ? 'Go back' : 'Back to previous step'}
                onPress={handleHeaderBack}
                style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={ASSETS.backChevron}
                  style={{ height: backIconH, aspectRatio: 23 / 18 }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>

              <View style={[styles.headerTitleRow, { marginTop: u(18, sx) }]}>
                <Text
                  style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  Add New Product
                </Text>
                <View style={styles.headerTitleRowSpacer} />
                <Text
                  style={[styles.stepNavText, { fontSize: u(16, sx), lineHeight: u(20, sx) }]}
                  numberOfLines={1}
                >
                  Step {flowStep} of 4
                </Text>
              </View>

              <Text
                style={[
                  styles.subtitleNeue,
                  {
                    marginTop: u(4, sx),
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    letterSpacing: 0.32,
                    maxWidth: u(309, sx),
                    color: '#ffffff',
                  },
                ]}
              >
                Set up your store in minutes.
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.progressTrack, { height: progressH, width: screenW }]}>
          <View style={[styles.progressFillBar, { width: progressFillW, height: progressH }]} />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            flexGrow: 1,
            minHeight: scrollMinHeight,
            paddingBottom: Math.max(insets.bottom, u(28, sx)),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.decorAnchor,
            {
              height: Math.max(scrollMinHeight, bodyGradH),
              width: screenW,
            },
          ]}
          pointerEvents="none"
        >
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: Math.max(scrollMinHeight, bodyGradH) }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ width: screenW, zIndex: 1 }}>
          {flowStep === 1 && (
            <>
              <Pressable
                style={[
                  styles.uploadZone,
                  {
                    width: contentW,
                    marginTop: u(22, sx),
                    alignSelf: 'center',
                    minHeight: u(156.344, sx),
                    paddingVertical: u(24, sx),
                    borderRadius: u(15, sx),
                    borderWidth: Platform.OS === 'ios' ? 1.5 : 2,
                  },
                  fieldShadow(),
                ]}
              >
                <View
                  style={[
                    styles.uploadIconBadge,
                    {
                      width: u(88, sx),
                      height: u(88, sx),
                      borderRadius: u(44, sx),
                      borderWidth: 1,
                      marginBottom: u(2, sx),
                    },
                  ]}
                >
                  <Ionicons name="camera-outline" size={Math.round(u(48, sx))} color={C.uploadBorder} />
                </View>
                <Text
                  style={[
                    styles.uploadTitle,
                    { fontSize: u(16, sx), marginTop: u(14, sx) },
                  ]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  Upload Product Image
                </Text>
                <Text style={[styles.uploadHint, { fontSize: u(12, sx), marginTop: u(4, sx) }]}>
                  JPG, PNG or WEBP (Max 5MB)
                </Text>
              </Pressable>

              <Text
                style={[
                  styles.sectionHeading,
                  { fontSize: u(20, sx), marginTop: u(44, sx), marginHorizontal: contentInsetX },
                ]}
              >
                Basic Information
              </Text>

              <View style={{ marginTop: u(26, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Product Name" />
                <TextInput
                  value={productName}
                  onChangeText={setProductName}
                  placeholder="enter product name"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Description" />
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter product description"
                  placeholderTextColor={C.placeholder}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      minHeight: u(120, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      paddingTop: Platform.OS === 'ios' ? u(14, sx) : u(12, sx),
                      paddingBottom: u(14, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Category" />
                <View
                  style={[
                    styles.selectShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                >
                  <TextInput
                    value={category}
                    onChangeText={setCategory}
                    placeholder="select category"
                    placeholderTextColor={C.placeholder}
                    editable={false}
                    style={[styles.selectInput, { fontSize: u(16, sx), flex: 1 }]}
                  />
                  <Ionicons name="chevron-down" size={Math.round(u(18, sx))} color="#8a8a8a" />
                </View>
              </View>

              <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Brand" />
                <TextInput
                  value={brand}
                  onChangeText={setBrand}
                  placeholder="enter brand name"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Tags" />
                <TextInput
                  value={tags}
                  onChangeText={setTags}
                  placeholder="e.g., wireless, premium, bestseller"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
                <Text style={[styles.tagsHelper, { fontSize: u(12, sx), marginTop: u(8, sx) }]}>
                  Separate tags with commas
                </Text>
              </View>

              <View style={{ alignSelf: 'center', width: contentW, marginTop: u(32, sx) }}>
                <View style={{ height: u(55, sx) }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Continue to next step"
                    onPress={() => setFlowStep(2)}
                    style={[
                      styles.ctaGradient,
                      { borderRadius: u(10, sx), overflow: 'hidden', width: '100%', height: '100%' },
                    ]}
                  >
                    <Image
                      source={ASSETS.ctaBg}
                      style={StyleSheet.absoluteFillObject}
                      resizeMode="stretch"
                      accessibilityIgnoresInvertColors
                    />
                    <Text
                      style={[
                        styles.ctaLabel,
                        { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) },
                      ]}
                    >
                      CONTINUE
                    </Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}
          {flowStep === 2 && (
            <>
              <Text
                style={[
                  styles.sectionHeading,
                  { fontSize: u(20, sx), marginTop: u(28, sx), marginHorizontal: contentInsetX },
                ]}
              >
                Pricing Information
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  width: contentW,
                  alignSelf: 'center',
                  marginTop: u(12, sx),
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ width: halfW }}>
                  <FieldLabel sx={sx} text="Selling Price" />
                  <View
                    style={[
                      styles.moneyRow,
                      {
                        marginTop: u(10, sx),
                        height: u(55, sx),
                        borderRadius: u(10, sx),
                        paddingLeft: u(18, sx),
                        paddingRight: u(12, sx),
                      },
                      fieldShadow(),
                    ]}
                  >
                    <Text style={[styles.dollarPrefix, { fontSize: u(16, sx) }]}>$</Text>
                    <TextInput
                      value={sellingPrice}
                      onChangeText={setSellingPrice}
                      placeholder="0.00"
                      placeholderTextColor={C.numericPlaceholder}
                      keyboardType="decimal-pad"
                      style={[styles.moneyInput, { fontSize: u(16, sx) }]}
                    />
                  </View>
                </View>
                <View style={{ width: halfW }}>
                  <FieldLabel sx={sx} text="Cost Price" />
                  <View
                    style={[
                      styles.moneyRow,
                      {
                        marginTop: u(10, sx),
                        height: u(55, sx),
                        borderRadius: u(10, sx),
                        paddingLeft: u(18, sx),
                        paddingRight: u(12, sx),
                      },
                      fieldShadow(),
                    ]}
                  >
                    <Text style={[styles.dollarPrefix, { fontSize: u(16, sx) }]}>$</Text>
                    <TextInput
                      value={costPrice}
                      onChangeText={setCostPrice}
                      placeholder="0.00"
                      placeholderTextColor={C.numericPlaceholder}
                      keyboardType="decimal-pad"
                      style={[styles.moneyInput, { fontSize: u(16, sx) }]}
                    />
                  </View>
                </View>
              </View>

              <Text
                style={[
                  styles.sectionHeading,
                  { fontSize: u(20, sx), marginTop: u(32, sx), marginHorizontal: contentInsetX },
                ]}
              >
                Inventory Management
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  width: contentW,
                  alignSelf: 'center',
                  marginTop: u(12, sx),
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ width: halfW }}>
                  <FieldLabel sx={sx} text="Current Stock" />
                  <TextInput
                    value={currentStock}
                    onChangeText={setCurrentStock}
                    placeholder="0"
                    placeholderTextColor={C.numericPlaceholder}
                    keyboardType="number-pad"
                    style={[
                      styles.inputShell,
                      {
                        width: halfW,
                        height: u(55, sx),
                        marginTop: u(10, sx),
                        paddingHorizontal: u(18, sx),
                        fontSize: u(16, sx),
                        borderRadius: u(10, sx),
                      },
                      fieldShadow(),
                    ]}
                  />
                </View>
                <View style={{ width: halfW }}>
                  <FieldLabel sx={sx} text="Min Stock Alert" />
                  <TextInput
                    value={minStockAlert}
                    onChangeText={setMinStockAlert}
                    placeholder="0"
                    placeholderTextColor={C.numericPlaceholder}
                    keyboardType="number-pad"
                    style={[
                      styles.inputShell,
                      {
                        width: halfW,
                        height: u(55, sx),
                        marginTop: u(10, sx),
                        paddingHorizontal: u(18, sx),
                        fontSize: u(16, sx),
                        borderRadius: u(10, sx),
                      },
                      fieldShadow(),
                    ]}
                  />
                </View>
              </View>

              <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Max Stock Capacity" required={false} />
                <TextInput
                  value={maxStockCapacity}
                  onChangeText={setMaxStockCapacity}
                  placeholder="0"
                  placeholderTextColor={C.placeholder}
                  keyboardType="number-pad"
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  width: contentW,
                  alignSelf: 'center',
                  marginTop: u(36, sx),
                  justifyContent: 'space-between',
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back to previous step"
                  onPress={() => setFlowStep(1)}
                  style={[
                    styles.backStepBtn,
                    {
                      width: btnW,
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.backStepBtnLabel,
                      { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) },
                    ]}
                  >
                    BACK
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Continue to next step"
                  onPress={() => setFlowStep(3)}
                  style={[
                    styles.ctaGradient,
                    {
                      width: btnW,
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.ctaBg}
                    style={StyleSheet.absoluteFillObject}
                    resizeMode="stretch"
                    accessibilityIgnoresInvertColors
                  />
                  <Text
                    style={[
                      styles.ctaLabel,
                      { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) },
                    ]}
                  >
                    CONTINUE
                  </Text>
                </Pressable>
              </View>
            </>
          )}
          {flowStep === 3 && (
            <>
              <Text
                style={[
                  styles.sectionHeading,
                  { fontSize: u(20, sx), marginTop: u(28, sx), marginHorizontal: contentInsetX },
                ]}
              >
                Product Identification
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  width: contentW,
                  alignSelf: 'center',
                  marginTop: u(12, sx),
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ width: halfW }}>
                  <FieldLabel sx={sx} text="SKU (Optional)" required={false} />
                  <TextInput
                    value={skuOptional}
                    onChangeText={setSkuOptional}
                    placeholder="optional"
                    placeholderTextColor={C.placeholder}
                    style={[
                      styles.inputShell,
                      {
                        width: halfW,
                        height: u(55, sx),
                        marginTop: u(10, sx),
                        paddingHorizontal: u(18, sx),
                        fontSize: u(16, sx),
                        borderRadius: u(10, sx),
                      },
                      fieldShadow(),
                    ]}
                  />
                </View>
                <View style={{ width: halfW }}>
                  <FieldLabel sx={sx} text="UPC" />
                  <TextInput
                    value={upc}
                    onChangeText={setUpc}
                    placeholder="enter UPC"
                    placeholderTextColor={C.placeholder}
                    style={[
                      styles.inputShell,
                      {
                        width: halfW,
                        height: u(55, sx),
                        marginTop: u(10, sx),
                        paddingHorizontal: u(18, sx),
                        fontSize: u(16, sx),
                        borderRadius: u(10, sx),
                      },
                      fieldShadow(),
                    ]}
                  />
                </View>
              </View>

              <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Barcode/EAN" required={false} />
                <TextInput
                  value={barcodeEan}
                  onChangeText={setBarcodeEan}
                  placeholder="optional secondary barcode"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Variants" required={false} />
                <TextInput
                  value={variants}
                  onChangeText={setVariants}
                  placeholder="e.g., small, medium, large OR black, white, red"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
                <Text style={[styles.tagsHelper, { fontSize: u(12, sx), marginTop: u(8, sx) }]}>
                  Separate variants with commas
                </Text>
              </View>

              <View
                style={{
                  width: screenW,
                  height: 1,
                  backgroundColor: '#e6e6e6',
                  marginTop: u(22, sx),
                }}
              />

              <Text
                style={[
                  styles.sectionHeading,
                  { fontSize: u(20, sx), marginTop: u(24, sx), marginHorizontal: contentInsetX },
                ]}
              >
                Physical Properties
              </Text>

              <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Weight" required={false} />
                <TextInput
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="e.g., 500g or .5kg"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Dimensions (L-W-H)" required={false} />
                <TextInput
                  value={dimensionsLwh}
                  onChangeText={setDimensionsLwh}
                  placeholder="e.g., 20cm-5cm-10cm"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  width: contentW,
                  alignSelf: 'center',
                  marginTop: u(36, sx),
                  justifyContent: 'space-between',
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back to previous step"
                  onPress={() => setFlowStep(2)}
                  style={[
                    styles.backStepBtn,
                    {
                      width: btnW,
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.backStepBtnLabel,
                      { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) },
                    ]}
                  >
                    BACK
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Continue to next step"
                  onPress={() => setFlowStep(4)}
                  style={[
                    styles.ctaGradient,
                    {
                      width: btnW,
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.ctaBg}
                    style={StyleSheet.absoluteFillObject}
                    resizeMode="stretch"
                    accessibilityIgnoresInvertColors
                  />
                  <Text
                    style={[
                      styles.ctaLabel,
                      { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) },
                    ]}
                  >
                    CONTINUE
                  </Text>
                </Pressable>
              </View>
            </>
          )}
          {flowStep === 4 && (
            <>
              <Text
                style={[
                  styles.sectionHeading,
                  { fontSize: u(20, sx), marginTop: u(28, sx), marginHorizontal: contentInsetX },
                ]}
              >
                Supplier & Manufacture
              </Text>

              <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Manufacturer" required={false} />
                <TextInput
                  value={manufacturer}
                  onChangeText={setManufacturer}
                  placeholder="enter manufacturer name"
                  placeholderTextColor={C.numericPlaceholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Supplier" required={false} />
                <TextInput
                  value={supplier}
                  onChangeText={setSupplier}
                  placeholder="enter supplier name"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Warrant Period" required={false} />
                <TextInput
                  value={warrantPeriod}
                  onChangeText={setWarrantPeriod}
                  placeholder="e.g., 1 year, 6 months, No warranty"
                  placeholderTextColor={C.placeholder}
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View
                style={{
                  width: screenW,
                  height: 1,
                  backgroundColor: '#e6e6e6',
                  marginTop: u(24, sx),
                }}
              />

              <Text
                style={[
                  styles.sectionHeading,
                  { fontSize: u(20, sx), marginTop: u(24, sx), marginHorizontal: contentInsetX },
                ]}
              >
                Additional Notes
              </Text>

              <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}>
                <FieldLabel sx={sx} text="Internal Notes" required={false} />
                <TextInput
                  value={internalNotes}
                  onChangeText={setInternalNotes}
                  placeholder="add any internal notes or special instruction"
                  placeholderTextColor={C.placeholder}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.inputShell,
                    {
                      width: contentW,
                      minHeight: u(120, sx),
                      marginTop: u(10, sx),
                      paddingHorizontal: u(22, sx),
                      paddingTop: Platform.OS === 'ios' ? u(14, sx) : u(12, sx),
                      paddingBottom: u(14, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                    fieldShadow(),
                  ]}
                />
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  width: contentW,
                  alignSelf: 'center',
                  marginTop: u(36, sx),
                  justifyContent: 'space-between',
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cancel and go back"
                  onPress={() => setFlowStep(3)}
                  style={[
                    styles.backStepBtn,
                    {
                      width: btnW,
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.backStepBtnLabel,
                      { fontSize: u(15, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    CANCEL
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save product"
                  onPress={onBack}
                  style={[
                    styles.ctaGradient,
                    {
                      width: btnW,
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.ctaBg}
                    style={StyleSheet.absoluteFillObject}
                    resizeMode="stretch"
                    accessibilityIgnoresInvertColors
                  />
                  <Text
                    style={[
                      styles.ctaLabel,
                      {
                        fontSize: u(14, sx),
                        letterSpacing: u(0.5, sx),
                        lineHeight: u(20, sx),
                      },
                    ]}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                  >
                    SAVE PRODUCT
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#ffffff',
  },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: '#ffffff',
  },
  scroll: { flex: 1, width: '100%' },
  scrollContent: { width: '100%' },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: undefined,
    zIndex: -1,
  },
  headerBlock: {
    width: '100%',
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerImageWell: { overflow: 'hidden', backgroundColor: C.headerGreen },
  headerStatusFill: { backgroundColor: '#083b30' },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  backHit: { alignSelf: 'flex-start', paddingVertical: 2, paddingRight: 12 },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    width: '100%',
  },
  headerTitleRowSpacer: { flex: 1, minWidth: 10 },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    flexShrink: 1,
  },
  stepNavText: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#ffffff',
    flexShrink: 0,
    textAlign: 'right',
  },
  subtitleNeue: {
    fontFamily: 'Inter_400Regular',
  },
  progressTrack: {
    backgroundColor: '#ffffff',
    zIndex: 1,
  },
  progressFillBar: {
    backgroundColor: C.accentYellow,
  },
  uploadZone: {
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    backgroundColor: C.uploadFill,
    borderColor: C.uploadBorder,
  },
  uploadIconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.uploadIconCircleFill,
    borderColor: C.uploadIconCircleRing,
  },
  uploadTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.body,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  uploadHint: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.hint,
    textAlign: 'center',
  },
  sectionHeading: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.body,
    textTransform: 'capitalize',
  },
  fieldLabelText: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.label,
  },
  inputShell: {
    fontFamily: 'Parkinsans_400Regular',
    borderWidth: 1,
    borderColor: C.fieldBorder,
    backgroundColor: '#ffffff',
    color: C.body,
  },
  selectShell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.fieldBorder,
    backgroundColor: '#ffffff',
  },
  selectInput: {
    fontFamily: 'Parkinsans_400Regular',
    paddingVertical: 0,
    color: C.body,
  },
  moneyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.fieldBorder,
    backgroundColor: '#ffffff',
  },
  dollarPrefix: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.body,
    marginRight: 4,
  },
  moneyInput: {
    flex: 1,
    fontFamily: 'Parkinsans_400Regular',
    color: C.body,
    paddingVertical: 0,
  },
  tagsHelper: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.tagHint,
    textTransform: 'lowercase',
  },
  backStepBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.backBtnBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backStepBtnLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.headerGreen,
    textTransform: 'uppercase',
  },
  ctaGradient: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
    zIndex: 1,
  },
});
