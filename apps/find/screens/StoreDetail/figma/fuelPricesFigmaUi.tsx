import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  formatFuelDisplayPrice,
  fuelUnitCaption,
  type FuelGradeKey,
  type ShopDetailFuelData,
} from '../storeDetailFuelHelpers';
import {
  FUEL_GRADE_THEMES,
  FUEL_PRICES_ICONS,
  FUEL_PRICES_LAYOUT,
} from './fuelPricesScreenAssets';

type ScaleProps = { u: (n: number) => number };

const GRADE_ORDER: FuelGradeKey[] = ['regular', 'midgrade', 'diesel'];
const FuelIcon = FUEL_PRICES_ICONS.fuelPrices;
const ChevronIcon = FUEL_PRICES_ICONS.chevron;
const UpdateIcon = FUEL_PRICES_ICONS.update;

export function ShopDetailFuelPricesPanel({
  u,
  fuel,
  onUpdatePress,
}: ScaleProps & {
  fuel: ShopDetailFuelData;
  onUpdatePress: () => void;
}) {
  const L = FUEL_PRICES_LAYOUT;
  const [expanded, setExpanded] = useState(false);
  const androidText = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};
  const unitCaption = fuelUnitCaption(fuel.unitLabel);
  const iconSize = u(L.headerIconSize);

  return (
    <View
      style={{
        marginTop: u(L.sectionMarginTop),
        marginHorizontal: u(21.35),
      }}
    >
      <LinearGradient
        colors={['#fffaf7', '#ffffff']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          {
            borderRadius: u(L.cardRadius),
            borderWidth: L.cardBorderWidth,
            borderColor: L.cardBorderColor,
            paddingHorizontal: u(L.cardPadX),
            paddingTop: u(L.cardPadTop),
            paddingBottom: u(L.cardPadBottom),
          },
        ]}
      >
        <View style={styles.headerRow}>
          <FuelIcon width={iconSize} height={iconSize} />

          <View style={styles.headerTextCol}>
            <Text
              style={[
                styles.title,
                {
                  fontSize: u(L.titleSize),
                  lineHeight: u(L.titleLineHeight),
                  ...androidText,
                },
              ]}
            >
              Fuel Prices
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  fontSize: u(L.subtitleSize),
                  lineHeight: u(L.subtitleLineHeight),
                  ...androidText,
                },
              ]}
            >
              {unitCaption}
            </Text>
          </View>

          <Pressable
            onPress={onUpdatePress}
            accessibilityRole="button"
            accessibilityLabel="Update fuel prices"
            style={[
              styles.updateBtn,
              {
                height: u(L.updateBtnHeight),
                borderRadius: u(L.updateBtnRadius),
                paddingHorizontal: u(L.updateBtnPadX),
                backgroundColor: L.updateBtnBg,
              },
            ]}
          >
            <UpdateIcon width={u(L.updateBtnIconSize)} height={u(L.updateBtnIconSize)} />
            <Text
              style={[
                styles.updateBtnText,
                {
                  fontSize: u(L.updateBtnSize),
                  color: L.updateBtnColor,
                  marginLeft: u(5),
                  ...androidText,
                },
              ]}
            >
              UPDATE
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setExpanded((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={expanded ? 'Collapse fuel prices' : 'Expand fuel prices'}
            hitSlop={8}
            style={styles.chevronBtn}
          >
            <View style={expanded ? undefined : { transform: [{ rotate: '180deg' }] }}>
              <ChevronIcon width={u(L.chevronWidth)} height={u(L.chevronHeight)} />
            </View>
          </Pressable>
        </View>

        {expanded ? (
          <View style={[styles.grid, { marginTop: u(14), gap: u(L.gridGap) }]}>
            {GRADE_ORDER.map((key) => {
              const theme = FUEL_GRADE_THEMES[key];
              const cash = fuel.displayCash[key];
              return (
                <Pressable
                  key={key}
                  onPress={onUpdatePress}
                  accessibilityRole="button"
                  accessibilityLabel={`${theme.label} fuel price`}
                  style={[
                    styles.gradeCard,
                    {
                      flex: 1,
                      borderRadius: u(L.gradeCardRadius),
                      borderWidth: L.gradeCardBorderWidth,
                      borderColor: theme.borderColor,
                      backgroundColor: theme.cardBg,
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.gradeBody,
                      {
                        minHeight: u(L.gradeBodyMinHeight),
                        justifyContent: 'center',
                        alignItems: 'center',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.gradePrice,
                        {
                          fontSize: u(L.gradePriceSize),
                          lineHeight: u(L.gradePriceLineHeight),
                          color: theme.priceColor,
                          ...androidText,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {formatFuelDisplayPrice(cash)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.gradeLabelBand,
                      {
                        backgroundColor: theme.labelBg,
                        paddingVertical: u(L.gradeLabelPadY),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.gradeLabel,
                        {
                          fontSize: u(L.gradeLabelSize),
                          lineHeight: u(L.gradeLabelLineHeight),
                          color: theme.labelColor,
                          ...androidText,
                        },
                      ]}
                    >
                      {theme.label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTextCol: {
    marginLeft: 10,
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#141414',
  },
  subtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#808080',
    marginTop: 2,
  },
  updateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginLeft: 6,
  },
  updateBtnText: {
    fontFamily: FIGMA_FONT.semibold,
    textTransform: 'uppercase',
  },
  chevronBtn: {
    marginLeft: 8,
    alignSelf: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
  },
  gradeCard: {},
  gradeBody: {},
  gradePrice: {
    fontFamily: FIGMA_FONT.semibold,
  },
  gradeLabelBand: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeLabel: {
    fontFamily: FIGMA_FONT.semibold,
    letterSpacing: 0.4,
  },
});
