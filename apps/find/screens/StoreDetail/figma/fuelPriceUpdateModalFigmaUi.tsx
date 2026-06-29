import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Flame } from 'lucide-react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { storeService } from '@/services';

import {
  formatFuelInputPrice,
  fuelUnitCaption,
  parseFuelPriceInput,
  restrictFuelPriceInput,
  type FuelGradeKey,
  type FuelGradePrices,
  type ShopDetailFuelData,
} from '../storeDetailFuelHelpers';
import {
  FUEL_GRADE_THEMES,
  FUEL_PRICE_MODAL_COPY,
  FUEL_PRICE_MODAL_LAYOUT,
  FUEL_PRICES_ICONS,
} from './fuelPricesScreenAssets';

type ScaleProps = { u: (n: number) => number };

const GRADE_ORDER: FuelGradeKey[] = ['regular', 'midgrade', 'diesel'];
const FuelIcon = FUEL_PRICES_ICONS.fuelPrices;

type GradeDraft = { cash: string; credit: string };

function buildDraft(prices: FuelGradePrices): Record<FuelGradeKey, GradeDraft> {
  return {
    regular: {
      cash: formatFuelInputPrice(prices.regularCash),
      credit: formatFuelInputPrice(prices.regularCredit),
    },
    midgrade: {
      cash: formatFuelInputPrice(prices.midgradeCash),
      credit: formatFuelInputPrice(prices.midgradeCredit),
    },
    diesel: {
      cash: formatFuelInputPrice(prices.dieselCash),
      credit: formatFuelInputPrice(prices.dieselCredit),
    },
  };
}

type FuelPriceUpdateModalProps = ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  storeId: string;
  fuel: ShopDetailFuelData;
  onClose: () => void;
  onUpdated: () => void;
};

export function FuelPriceUpdateModal({
  u,
  visible,
  screenWidth,
  bottomInset,
  storeId,
  fuel,
  onClose,
  onUpdated,
}: FuelPriceUpdateModalProps) {
  const L = FUEL_PRICE_MODAL_LAYOUT;
  const { height: windowHeight } = useWindowDimensions();
  const keyboardInset = useKeyboardInset();
  const scrollRef = useRef<ScrollView>(null);
  const blockOffsets = useRef<Partial<Record<FuelGradeKey, number>>>({});
  const [draft, setDraft] = useState<Record<FuelGradeKey, GradeDraft>>(() =>
    buildDraft(fuel.prices),
  );
  const [submitting, setSubmitting] = useState(false);
  const androidText = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};
  const keyboardOpen = visible && keyboardInset > 0;
  const sheetMaxHeight = keyboardOpen ? windowHeight - keyboardInset - u(8) : undefined;

  useEffect(() => {
    if (!visible) {
      Keyboard.dismiss();
      return;
    }
    setDraft(buildDraft(fuel.prices));
  }, [fuel.prices, visible]);

  const scrollToGrade = useCallback(
    (key: FuelGradeKey) => {
      if (!keyboardOpen) return;
      requestAnimationFrame(() => {
        const y = blockOffsets.current[key];
        if (y != null) {
          scrollRef.current?.scrollTo({ y: Math.max(0, y - u(8)), animated: true });
          return;
        }
        if (key === 'diesel') {
          scrollRef.current?.scrollToEnd({ animated: true });
        }
      });
    },
    [keyboardOpen, u],
  );

  const setField = useCallback((grade: FuelGradeKey, field: 'cash' | 'credit', value: string) => {
    setDraft((prev) => ({
      ...prev,
      [grade]: { ...prev[grade], [field]: restrictFuelPriceInput(value) },
    }));
  }, []);

  const handleSubmit = useCallback(async () => {
    const payload = {
      regularCash: parseFuelPriceInput(draft.regular.cash),
      regularCredit: parseFuelPriceInput(draft.regular.credit),
      midgradeCash: parseFuelPriceInput(draft.midgrade.cash),
      midgradeCredit: parseFuelPriceInput(draft.midgrade.credit),
      dieselCash: parseFuelPriceInput(draft.diesel.cash),
      dieselCredit: parseFuelPriceInput(draft.diesel.credit),
    };
    const hasAny = Object.values(payload).some((v) => v != null);
    if (!hasAny) {
      Alert.alert('Invalid price', 'Enter at least one price (cash or credit, e.g. 3.19).');
      return;
    }

    setSubmitting(true);
    try {
      await storeService.reportGasStationPrice(storeId, {
        ...(payload.regularCash != null && { regularCash: payload.regularCash }),
        ...(payload.regularCredit != null && { regularCredit: payload.regularCredit }),
        ...(payload.midgradeCash != null && { midgradeCash: payload.midgradeCash }),
        ...(payload.midgradeCredit != null && { midgradeCredit: payload.midgradeCredit }),
        ...(payload.dieselCash != null && { dieselCash: payload.dieselCash }),
        ...(payload.dieselCredit != null && { dieselCredit: payload.dieselCredit }),
      });
      onClose();
      onUpdated();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      const msg = e?.response?.data?.message || e?.message || 'Failed to update prices.';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  }, [draft, onClose, onUpdated, storeId]);

  const unitCaption = fuelUnitCaption(fuel.unitLabel);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Dismiss" />
        <View style={{ marginBottom: keyboardOpen ? keyboardInset : 0 }}>
          <View
            style={[
              styles.sheet,
              {
                width: screenWidth,
                maxHeight: sheetMaxHeight,
                borderTopLeftRadius: u(L.sheetRadius),
                borderTopRightRadius: u(L.sheetRadius),
                paddingBottom: keyboardOpen ? u(8) : bottomInset > 0 ? bottomInset : u(8),
              },
            ]}
          >
            <View style={[styles.grabber, { marginTop: u(L.headerPadTop) }]} />

            <View
              style={[
                styles.headerRow,
                {
                  paddingHorizontal: u(L.headerPadX),
                  paddingBottom: u(L.headerPadBottom),
                },
              ]}
            >
              <FuelIcon width={u(45)} height={u(45)} />
              <View style={{ marginLeft: u(12), flex: 1, justifyContent: 'center' }}>
                <Text
                  style={[
                    styles.headerTitle,
                    { fontSize: u(18), lineHeight: u(22), ...androidText },
                  ]}
                >
                  {FUEL_PRICE_MODAL_COPY.title}
                </Text>
                <Text
                  style={[
                    styles.headerMeta,
                    { fontSize: u(11), lineHeight: u(14), marginTop: u(4), ...androidText },
                  ]}
                >
                  {unitCaption}
                </Text>
              </View>
            </View>

            <ScrollView
              ref={scrollRef}
              scrollEnabled={keyboardOpen}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              showsVerticalScrollIndicator={false}
              bounces={keyboardOpen}
              contentContainerStyle={{
                paddingHorizontal: u(L.headerPadX),
                gap: u(L.gradeCardGap),
                paddingBottom: keyboardOpen ? u(8) : 0,
              }}
            >
              {GRADE_ORDER.map((key) => {
                const theme = FUEL_GRADE_THEMES[key];
                const label = key.charAt(0).toUpperCase() + key.slice(1);
                return (
                  <View
                    key={key}
                    onLayout={(event) => {
                      blockOffsets.current[key] = event.nativeEvent.layout.y;
                    }}
                    style={[
                      styles.gradeCard,
                      {
                        borderRadius: u(L.gradeCardRadius),
                        borderColor: theme.modalCardBorder,
                        backgroundColor: theme.modalCardBg,
                        padding: u(L.gradeCardPad),
                      },
                    ]}
                  >
                    <View style={styles.gradeHeader}>
                      <Text
                        style={[
                          styles.gradeTitle,
                          { fontSize: u(15), lineHeight: u(18), ...androidText },
                        ]}
                      >
                        {label}
                      </Text>
                      <View
                        style={[
                          styles.badge,
                          {
                            height: u(L.badgeHeight),
                            borderRadius: u(L.badgeRadius),
                            paddingHorizontal: u(L.badgePadX),
                            backgroundColor: theme.modalBadgeBg,
                          },
                        ]}
                      >
                        <Flame size={u(11)} color={theme.modalBadgeColor} strokeWidth={2} />
                        <Text
                          style={[
                            styles.badgeText,
                            {
                              fontSize: u(9),
                              color: theme.modalBadgeColor,
                              marginLeft: u(4),
                              ...androidText,
                            },
                          ]}
                        >
                          {FUEL_PRICE_MODAL_COPY.octaneBadge}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.inputRow, { marginTop: u(10), gap: u(8) }]}>
                      {(['cash', 'credit'] as const).map((field) => (
                        <View key={field} style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.fieldCaption,
                              {
                                fontSize: u(11),
                                marginBottom: u(4),
                                ...androidText,
                              },
                            ]}
                          >
                            {field === 'cash'
                              ? FUEL_PRICE_MODAL_COPY.cash
                              : FUEL_PRICE_MODAL_COPY.credit}
                          </Text>
                          <View
                            style={[
                              styles.inputWrap,
                              {
                                height: u(L.inputHeight),
                                borderRadius: u(L.inputRadius),
                                borderColor: L.inputBorderColor,
                              },
                            ]}
                          >
                            <Text style={[styles.currency, { fontSize: u(15), ...androidText }]}>
                              $
                            </Text>
                            <TextInput
                              style={[styles.input, { fontSize: u(16), ...androidText }]}
                              value={draft[key][field]}
                              onChangeText={(text) => setField(key, field, text)}
                              onFocus={() => scrollToGrade(key)}
                              keyboardType="decimal-pad"
                              placeholder="0.00"
                              placeholderTextColor="#b3b3b3"
                            />
                            <Text style={[styles.nine, { fontSize: u(11), ...androidText }]}>⁹</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}

              <Pressable
                onPress={handleSubmit}
                disabled={submitting}
                accessibilityRole="button"
                accessibilityLabel={FUEL_PRICE_MODAL_COPY.submit}
                style={[
                  styles.submitBtn,
                  {
                    height: u(L.submitHeight),
                    borderRadius: u(L.submitRadius),
                    backgroundColor: L.submitBg,
                    marginTop: u(2),
                    opacity: submitting ? 0.7 : 1,
                  },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text
                    style={[
                      styles.submitText,
                      { fontSize: u(15), lineHeight: u(18), ...androidText },
                    ]}
                  >
                    {FUEL_PRICE_MODAL_COPY.submit}
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: '#ffffff',
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 100,
    backgroundColor: '#d9d9d9',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
  },
  headerTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#141414',
  },
  headerMeta: {
    fontFamily: FIGMA_FONT.regular,
    color: '#808080',
  },
  gradeCard: {
    borderWidth: 1,
  },
  gradeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gradeTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#141414',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeText: {
    fontFamily: FIGMA_FONT.medium,
  },
  inputRow: {
    flexDirection: 'row',
  },
  fieldCaption: {
    fontFamily: FIGMA_FONT.regular,
    color: '#808080',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
  },
  currency: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#141414',
    marginRight: 2,
  },
  input: {
    flex: 1,
    fontFamily: FIGMA_FONT.semibold,
    color: '#141414',
    paddingVertical: 0,
  },
  nine: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#141414',
    marginLeft: 1,
  },
  submitBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
    textTransform: 'capitalize',
  },
});
