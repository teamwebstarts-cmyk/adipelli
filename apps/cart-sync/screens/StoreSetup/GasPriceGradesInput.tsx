import React from "react";
import { Text, TextInput, View } from "react-native";

import { GAS_FUEL_GRADES, type GasPriceField } from "./gasPriceGrades";
import { styles } from "./styles";

type GasPriceGradesInputProps = {
  getValue: (field: GasPriceField) => string;
  onChangeValue: (field: GasPriceField, text: string) => void;
  showSectionHeader?: boolean;
};

export function GasPriceGradesInput({
  getValue,
  onChangeValue,
  showSectionHeader = true,
}: GasPriceGradesInputProps) {
  return (
    <View style={styles.gasPriceSectionCard}>
      {showSectionHeader ? (
        <View style={styles.gasPriceSectionHeaderRow}>
          <View style={styles.gasPriceSectionIconBadge}>
            <Text style={styles.gasPriceSectionIconEmoji}>⛽</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.gasPriceSectionTitle}>
              Fuel Prices <Text style={styles.required}>*</Text>
            </Text>
            <Text style={styles.gasPriceSectionSubtitle}>Regular, Midgrade & Diesel — cash and credit (per gallon)</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.gasPriceGradesContainer}>
        {GAS_FUEL_GRADES.map(({ label, color, bg, cashField, creditField }) => (
          <View key={label} style={styles.gasPriceGradeCard}>
            <View style={styles.gasPriceGradeHeader}>
              <View style={[styles.gasPriceGradeLetterBadge, { backgroundColor: bg }]}>
                <Text style={[styles.gasPriceGradeLetterText, { color }]}>{label.slice(0, 1)}</Text>
              </View>
              <Text style={styles.gasPriceGradeLabel}>{label}</Text>
            </View>

            <View style={styles.gasPriceGradeInputRow}>
              <View style={styles.gasPriceGradeInputCell}>
                <Text style={styles.gasPriceGradeCellLabel}>Cash</Text>
                <View style={styles.gasPriceGradeInputWrapper}>
                  <Text style={styles.gasPriceGradeCurrency}>$</Text>
                  <TextInput
                    style={styles.gasPriceGradeInput}
                    placeholder="0.00"
                    placeholderTextColor="#D1D5DB"
                    keyboardType="number-pad"
                    value={getValue(cashField)}
                    onChangeText={(text) => onChangeValue(cashField, text)}
                    blurOnSubmit={false}
                    autoCorrect={false}
                    maxLength={4}
                  />
                  <Text style={styles.gasPriceGradeTrailingNine}>⁹</Text>
                </View>
              </View>

              <View style={styles.gasPriceGradeDivider} />

              <View style={styles.gasPriceGradeInputCell}>
                <Text style={styles.gasPriceGradeCellLabel}>Credit</Text>
                <View style={styles.gasPriceGradeInputWrapper}>
                  <Text style={styles.gasPriceGradeCurrency}>$</Text>
                  <TextInput
                    style={styles.gasPriceGradeInput}
                    placeholder="0.00"
                    placeholderTextColor="#D1D5DB"
                    keyboardType="number-pad"
                    value={getValue(creditField)}
                    onChangeText={(text) => onChangeValue(creditField, text)}
                    blurOnSubmit={false}
                    autoCorrect={false}
                    maxLength={4}
                  />
                  <Text style={styles.gasPriceGradeTrailingNine}>⁹</Text>
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
