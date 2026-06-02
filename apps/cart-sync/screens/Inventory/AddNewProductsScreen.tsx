import React, { useCallback, useRef, useState } from 'react';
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
import { X } from 'lucide-react-native';

import UploadProductImageIcon from '../../assets/images/add new product/upload podcut imge icons.svg';
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import { useFeedback } from '../../components/FeedbackSystem';
import { AppScreenHeader, useAppScreenHeaderMetrics } from '../components/AppScreenHeader';
import {
  addProductStepForField,
  type AddProductFieldErrors,
  type AddProductFieldKey,
  type AddProductFormData,
  validateAddProductForm,
  validateAddProductStep,
} from './addProductFormValidation';

const FIGMA_W = 428;
/** Figma add-product step 1 — upload drop zone */
const FIGMA_UPLOAD_W_PT = 385;
const FIGMA_UPLOAD_H_PT = 156.34;
const FIGMA_UPLOAD_LEFT_PT = 21.5;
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
  bodyGradientBg: require('../../assets/images/store-setup/body-gradient-bg.png'),
  backChevron: require('../../assets/images/dashboard/back-chevron-figma.png'),
};

type FormDataType = AddProductFormData;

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

function sanitizeDecimalInput(text: string): string {
  if (!text) return '';
  // Keep only digits and a single dot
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

function sanitizeIntegerInput(text: string): string {
  if (!text) return '';
  const clean = text.replace(/[^0-9]/g, '');
  return clean.slice(0, 6);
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

function FieldErrorMessage({ sx, message }: { sx: number; message?: string }) {
  if (!message) return null;
  return (
    <Text style={[styles.fieldErrorText, { fontSize: u(12, sx), marginTop: u(6, sx) }]}>
      {message}
    </Text>
  );
}

function fieldBorderColor(hasError: boolean) {
  return hasError ? C.star : C.fieldBorder;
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
        <View style={[styles.uploadPreviewWrap, { borderRadius: radius - borderW }]}>
          <Image
            source={{ uri: uploadedImageUrl }}
            style={{ width: width - borderW * 2, height: height - borderW * 2, borderRadius: radius - borderW }}
            resizeMode="cover"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove image"
            onPress={onRemoveImage}
            hitSlop={8}
            style={{
              position: 'absolute',
              top: u(4, sx),
              right: u(4, sx),
              width: u(22, sx),
              height: u(22, sx),
              borderRadius: u(11, sx),
              backgroundColor: 'rgba(0,0,0,0.55)',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 2,
            }}
          >
            <X size={u(13, sx)} color="#ffffff" />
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
  const { headerBlockH } = useAppScreenHeaderMetrics(screenW, insets.top);
  const sx = screenW / FIGMA_W;
  const contentW = u(FIGMA_UPLOAD_W_PT, sx);
  const contentInsetX = u(FIGMA_UPLOAD_LEFT_PT, sx);
  const uploadZoneH = u(FIGMA_UPLOAD_H_PT, sx);
  const scrollLeadAfterChrome = u(14, sx);
  const uploadZoneTop = u(26, sx);
  const progressH = u(4, sx);
  const fixedHeaderH = headerBlockH + progressH;
  const feedback = useFeedback();
  const [flowStep, setFlowStep] = useState<FlowStep>(1);
  const [fieldErrors, setFieldErrors] = useState<AddProductFieldErrors>({});
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const categoryInputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);

  const openCategoryDropdown = useCallback(() => {
    setIsCategoryDropdownOpen(true);
    categoryInputRef.current?.focus();
  }, []);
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

  const handleFieldUpdate = useCallback(
    (field: keyof FormDataType, value: string) => {
      let sanitizedValue = value;
      if (field === 'price' || field === 'costPrice') {
        sanitizedValue = sanitizeDecimalInput(value);
      } else if (field === 'stock' || field === 'minStock' || field === 'maxStock') {
        sanitizedValue = sanitizeIntegerInput(value);
      }
      onUpdateField(field, sanitizedValue);
      setFieldErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    [onUpdateField],
  );

  const attemptContinue = useCallback(
    (nextStep: FlowStep) => {
      const result = validateAddProductStep(flowStep, formData);
      if (!result.valid) {
        setFieldErrors(result.errors);
        feedback.error(result.message);
        return;
      }
      setFieldErrors({});
      goToStep(nextStep);
    },
    [flowStep, formData, feedback],
  );

  const handleSavePress = useCallback(() => {
    const result = validateAddProductForm(formData);
    if (!result.valid) {
      setFieldErrors(result.errors);
      feedback.error(result.message);
      const firstKey = Object.keys(result.errors)[0] as AddProductFieldKey | undefined;
      if (firstKey) {
        goToStep(addProductStepForField(firstKey));
      }
      return;
    }
    setFieldErrors({});
    onSave();
  }, [formData, feedback, onSave]);

  const handleHeaderBack = () => {
    if (flowStep === 1) onBackToList();
    else goToStep((flowStep - 1) as FlowStep);
  };

  const stepCounter = (
    <Text style={[styles.stepNavText, { fontSize: u(16, sx), lineHeight: u(20, sx) }]}>
      Step {flowStep} of 4
    </Text>
  );

  return (
    <View style={styles.root}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <AppScreenHeader
          title="Add New Product"
          subtitle="Set up your store in minutes."
          onBack={handleHeaderBack}
          titleRowRight={stepCounter}
          hideAccentStrip
          headerBgSource={ASSETS.headerBg}
          backChevronSource={ASSETS.backChevron}
        />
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
              paddingTop: fixedHeaderH + scrollLeadAfterChrome,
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
                  <TextInput maxLength={80} value={formData.name} onChangeText={(v) => handleFieldUpdate('name', v)} placeholder="enter product name" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.name)) }, fieldShadow()]} />
                  <FieldErrorMessage sx={sx} message={fieldErrors.name} />
                </View>
                 <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Description" />
                  <TextInput maxLength={500} value={formData.description} onChangeText={(v) => handleFieldUpdate('description', v)} placeholder="Enter product description" placeholderTextColor={C.placeholder} multiline textAlignVertical="top" style={[styles.inputShell, { width: contentW, minHeight: u(120, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), paddingTop: Platform.OS === 'ios' ? u(14, sx) : u(12, sx), paddingBottom: u(14, sx), fontSize: u(16, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.description)) }, fieldShadow()]} />
                  <FieldErrorMessage sx={sx} message={fieldErrors.description} />
                </View>
                <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Ingredients (Optional)" required={false} />
                  <TextInput maxLength={500} value={formData.ingredients} onChangeText={(v) => handleFieldUpdate('ingredients', v)} placeholder="Enter product ingredients" placeholderTextColor={C.placeholder} multiline textAlignVertical="top" style={[styles.inputShell, { width: contentW, minHeight: u(120, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), paddingTop: Platform.OS === 'ios' ? u(14, sx) : u(12, sx), paddingBottom: u(14, sx), fontSize: u(16, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.ingredients)) }, fieldShadow()]} />
                  <FieldErrorMessage sx={sx} message={fieldErrors.ingredients} />
                </View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX, zIndex: 20 }}>
                  <FieldLabel sx={sx} text="Category" />
                  <Pressable
                    onPress={openCategoryDropdown}
                    style={[styles.selectShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.category)) }, fieldShadow()]}
                    accessibilityRole="button"
                    accessibilityLabel="Select category"
                  >
                    <TextInput
                      ref={categoryInputRef}
                      value={formData.category}
                      maxLength={50}
                      onChangeText={(v) => {
                        handleFieldUpdate('category', v);
                        if (!isCategoryDropdownOpen) setIsCategoryDropdownOpen(true);
                      }}
                      onFocus={() => setIsCategoryDropdownOpen(true)}
                      onPressIn={() => {
                        if (!isCategoryDropdownOpen) setIsCategoryDropdownOpen(true);
                      }}
                      onBlur={() => setTimeout(() => setIsCategoryDropdownOpen(false), 200)}
                      placeholder="select category"
                      placeholderTextColor={C.placeholder}
                      style={[styles.selectInput, { fontSize: u(16, sx), flex: 1, height: '100%' }]}
                    />
                    <Ionicons name="chevron-down" size={Math.round(u(18, sx))} color="#8a8a8a" pointerEvents="none" />
                  </Pressable>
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
                              handleFieldUpdate('category', cat);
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
                                handleFieldUpdate('category', (formData.category || '').trim());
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
                  <FieldErrorMessage sx={sx} message={fieldErrors.category} />
                </View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Brand" />
                  <TextInput maxLength={50} value={formData.brand} onChangeText={(v) => handleFieldUpdate('brand', v)} placeholder="enter brand name" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.brand)) }, fieldShadow()]} />
                  <FieldErrorMessage sx={sx} message={fieldErrors.brand} />
                </View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Tags" required={false} />
                  <TextInput maxLength={100} value={formData.tags} onChangeText={(v) => handleFieldUpdate('tags', v)} placeholder="e.g., wireless, premium, bestseller" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} />
                  <Text style={[styles.tagsHelper, { fontSize: u(12, sx), marginTop: u(8, sx) }]}>Separate tags with commas</Text>
                </View>
                <View style={{ alignSelf: 'center', width: contentW, marginTop: u(32, sx) }}>
                  <View style={{ height: u(55, sx) }}>
                    <Pressable onPress={() => attemptContinue(2)} style={[styles.ctaGradient, { borderRadius: u(10, sx), overflow: 'hidden', width: '100%', height: '100%' }]}>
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
                    <View style={[styles.moneyRow, { marginTop: u(10, sx), height: u(55, sx), borderRadius: u(10, sx), paddingLeft: u(18, sx), paddingRight: u(12, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.price)) }, fieldShadow()]}>
                      <Text style={[styles.dollarPrefix, { fontSize: u(16, sx) }]}>$</Text>
                      <TextInput maxLength={9} value={formData.price} onChangeText={(v) => handleFieldUpdate('price', v)} placeholder="0.00" placeholderTextColor={C.numericPlaceholder} keyboardType="decimal-pad" style={[styles.moneyInput, { fontSize: u(16, sx) }]} />
                    </View>
                    <FieldErrorMessage sx={sx} message={fieldErrors.price} />
                  </View>
                  <View style={{ width: halfW }}>
                    <FieldLabel sx={sx} text="Cost Price" required={false} />
                    <View style={[styles.moneyRow, { marginTop: u(10, sx), height: u(55, sx), borderRadius: u(10, sx), paddingLeft: u(18, sx), paddingRight: u(12, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.costPrice)) }, fieldShadow()]}>
                      <Text style={[styles.dollarPrefix, { fontSize: u(16, sx) }]}>$</Text>
                      <TextInput maxLength={9} value={formData.costPrice} onChangeText={(v) => handleFieldUpdate('costPrice', v)} placeholder="0.00" placeholderTextColor={C.numericPlaceholder} keyboardType="decimal-pad" style={[styles.moneyInput, { fontSize: u(16, sx) }]} />
                    </View>
                    <FieldErrorMessage sx={sx} message={fieldErrors.costPrice} />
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
                    <TextInput maxLength={6} value={formData.stock} onChangeText={(v) => handleFieldUpdate('stock', v)} placeholder="0" placeholderTextColor={C.numericPlaceholder} keyboardType="number-pad" style={[styles.inputShell, { width: halfW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(18, sx), fontSize: u(16, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.stock)) }, fieldShadow()]} />
                    <FieldErrorMessage sx={sx} message={fieldErrors.stock} />
                  </View>
                  <View style={{ width: halfW }}>
                    <FieldLabel sx={sx} text="Min Stock Alert" required={false} />
                    <TextInput maxLength={6} value={formData.minStock} onChangeText={(v) => handleFieldUpdate('minStock', v)} placeholder="0" placeholderTextColor={C.numericPlaceholder} keyboardType="number-pad" style={[styles.inputShell, { width: halfW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(18, sx), fontSize: u(16, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.minStock)) }, fieldShadow()]} />
                    <FieldErrorMessage sx={sx} message={fieldErrors.minStock} />
                  </View>
                </View>

                <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                  <FieldLabel sx={sx} text="Max Stock Capacity" required={false} />
                  <TextInput maxLength={6} value={formData.maxStock} onChangeText={(v) => handleFieldUpdate('maxStock', v)} placeholder="0" placeholderTextColor={C.placeholder} keyboardType="number-pad" style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.maxStock)) }, fieldShadow()]} />
                  <FieldErrorMessage sx={sx} message={fieldErrors.maxStock} />
                </View>

                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(36, sx), justifyContent: 'space-between' }}>
                  <Pressable onPress={() => goToStep(1)} style={[styles.backStepBtn, { width: btnW, height: u(55, sx), borderRadius: u(10, sx) }]}><Text style={[styles.backStepBtnLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>BACK</Text></Pressable>
                  <Pressable onPress={() => attemptContinue(3)} style={[styles.ctaGradient, { width: btnW, height: u(55, sx), borderRadius: u(10, sx), overflow: 'hidden' }]}><FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} /><Text style={[styles.ctaLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>CONTINUE</Text></Pressable>
                </View>
              </>
            )}

            {flowStep === 3 && (
              <>
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(28, sx), marginHorizontal: contentInsetX }]}>Product Identification</Text>
                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(12, sx), justifyContent: 'space-between' }}>
                  <View style={{ width: halfW }}><FieldLabel sx={sx} text="SKU (Optional)" required={false} /><TextInput maxLength={30} value={formData.sku} onChangeText={(v) => handleFieldUpdate('sku', v)} placeholder="optional" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: halfW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(18, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                  <View style={{ width: halfW }}>
                    <FieldLabel sx={sx} text="UPC" />
                    <TextInput maxLength={30} value={formData.upc} onChangeText={(v) => handleFieldUpdate('upc', v)} placeholder="enter UPC" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: halfW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(18, sx), fontSize: u(16, sx), borderRadius: u(10, sx), borderColor: fieldBorderColor(Boolean(fieldErrors.upc)) }, fieldShadow()]} />
                    <FieldErrorMessage sx={sx} message={fieldErrors.upc} />
                  </View>
                </View>
                <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Barcode/EAN" required={false} /><TextInput maxLength={30} value={formData.barcode} onChangeText={(v) => handleFieldUpdate('barcode', v)} placeholder="optional secondary barcode" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Variants" required={false} /><TextInput maxLength={100} value={formData.variants} onChangeText={(v) => handleFieldUpdate('variants', v)} placeholder="e.g., small, medium, large OR black, white, red" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /><Text style={[styles.tagsHelper, { fontSize: u(12, sx), marginTop: u(8, sx) }]}>Separate variants with commas</Text></View>
                <View style={{ width: screenW, height: 1, backgroundColor: '#e6e6e6', marginTop: u(22, sx) }} />
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(24, sx), marginHorizontal: contentInsetX }]}>Physical Properties</Text>
                <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Weight" required={false} /><TextInput maxLength={30} value={formData.weight} onChangeText={(v) => handleFieldUpdate('weight', v)} placeholder="e.g., 500g or .5kg" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Dimensions (L-W-H)" required={false} /><TextInput maxLength={30} value={formData.dimensions} onChangeText={(v) => handleFieldUpdate('dimensions', v)} placeholder="e.g., 20cm-5cm-10cm" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(36, sx), justifyContent: 'space-between' }}>
                  <Pressable onPress={() => goToStep(2)} style={[styles.backStepBtn, { width: btnW, height: u(55, sx), borderRadius: u(10, sx) }]}><Text style={[styles.backStepBtnLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>BACK</Text></Pressable>
                  <Pressable onPress={() => attemptContinue(4)} style={[styles.ctaGradient, { width: btnW, height: u(55, sx), borderRadius: u(10, sx), overflow: 'hidden' }]}><FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} /><Text style={[styles.ctaLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>CONTINUE</Text></Pressable>
                </View>
              </>
            )}

            {flowStep === 4 && (
              <>
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(28, sx), marginHorizontal: contentInsetX }]}>Supplier & Manufacture</Text>
                <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Manufacturer" required={false} /><TextInput maxLength={80} value={formData.manufacturer} onChangeText={(v) => handleFieldUpdate('manufacturer', v)} placeholder="enter manufacturer name" placeholderTextColor={C.numericPlaceholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Supplier" required={false} /><TextInput maxLength={80} value={formData.supplier} onChangeText={(v) => handleFieldUpdate('supplier', v)} placeholder="enter supplier name" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ marginTop: u(18, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Warrant Period" required={false} /><TextInput maxLength={50} value={formData.warranty} onChangeText={(v) => handleFieldUpdate('warranty', v)} placeholder="e.g., 1 year, 6 months, No warranty" placeholderTextColor={C.placeholder} style={[styles.inputShell, { width: contentW, height: u(55, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ width: screenW, height: 1, backgroundColor: '#e6e6e6', marginTop: u(24, sx) }} />
                <Text style={[styles.sectionHeading, { fontSize: u(20, sx), marginTop: u(24, sx), marginHorizontal: contentInsetX }]}>Additional Notes</Text>
                <View style={{ marginTop: u(12, sx), paddingHorizontal: contentInsetX }}><FieldLabel sx={sx} text="Internal Notes" required={false} /><TextInput maxLength={500} value={formData.notes} onChangeText={(v) => handleFieldUpdate('notes', v)} placeholder="add any internal notes or special instruction" placeholderTextColor={C.placeholder} multiline textAlignVertical="top" style={[styles.inputShell, { width: contentW, minHeight: u(120, sx), marginTop: u(10, sx), paddingHorizontal: u(22, sx), paddingTop: Platform.OS === 'ios' ? u(14, sx) : u(12, sx), paddingBottom: u(14, sx), fontSize: u(16, sx), borderRadius: u(10, sx) }, fieldShadow()]} /></View>
                <View style={{ flexDirection: 'row', width: contentW, alignSelf: 'center', marginTop: u(36, sx), justifyContent: 'space-between' }}>
                  <Pressable onPress={onBackToList} style={[styles.backStepBtn, { width: btnW, height: u(55, sx), borderRadius: u(10, sx) }]}><Text style={[styles.backStepBtnLabel, { fontSize: u(15, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) }]}>CANCEL</Text></Pressable>
                  <Pressable disabled={isSaving} onPress={handleSavePress} style={[styles.ctaGradient, { width: btnW, height: u(55, sx), borderRadius: u(10, sx), overflow: 'hidden', opacity: isSaving ? 0.7 : 1 }]}><FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />{isSaving ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={[styles.ctaLabel, { fontSize: u(14, sx), letterSpacing: u(0.5, sx), lineHeight: u(20, sx) }]}>{selectedProduct ? 'UPDATE PRODUCT' : 'SAVE PRODUCT'}</Text>}</Pressable>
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
  stickyHeaderWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 10,
    elevation: 10,
    backgroundColor: C.headerGreen,
  },
  scroll: { flex: 1, width: '100%' },
  scrollContent: { width: '100%' },
  decorAnchor: { position: 'absolute', left: 0, top: 0, zIndex: -1 },
  stepNavText: { fontFamily: 'Parkinsans_400Regular', color: '#ffffff', flexShrink: 0, textAlign: 'right' },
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
  uploadPreviewWrap: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  uploadTitle: { fontFamily: 'Parkinsans_600SemiBold', color: C.body, textAlign: 'center', textTransform: 'capitalize' },
  uploadHint: { fontFamily: 'Parkinsans_400Regular', color: C.hint, textAlign: 'center' },
  sectionHeading: { fontFamily: 'Parkinsans_600SemiBold', color: C.body, textTransform: 'capitalize' },
  fieldLabelText: { fontFamily: 'Parkinsans_400Regular', color: C.label },
  fieldErrorText: { fontFamily: 'Parkinsans_400Regular', color: C.star },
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
