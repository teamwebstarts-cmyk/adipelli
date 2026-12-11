import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BackArrowIcon from '@/assets/icons/auth/sign_in/icon_back_arrow.svg';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'SelectFilter'>;

/** Filter groups with a default selection, so the screen opens "used". */
const FILTER_GROUPS: { title: string; options: string[]; initial: string[] }[] = [
  {
    title: 'Category',
    options: ['Snacks', 'Drinks', 'Bakery', 'Frozen', 'Household', 'Personal Care'],
    initial: ['Snacks'],
  },
  {
    title: 'Discount',
    options: ['Any', '10% or more', '20% or more', '30% or more', '50% or more'],
    initial: ['10% or more'],
  },
  {
    title: 'Distance',
    options: ['Within 1 mile', 'Within 3 miles', 'Within 5 miles', 'Any distance'],
    initial: ['Within 3 miles'],
  },
  {
    title: 'Sort by',
    options: ['Best match', 'Biggest saving', 'Nearest first', 'Price: low to high'],
    initial: ['Best match'],
  },
  {
    title: 'Store type',
    options: ['Convenience Store', 'Grocery', 'Gas Station', 'Pharmacy', 'Coffee'],
    initial: [],
  },
];

export default function SelectFilterScreen() {
  const navigation = useNavigation<NavProp>();
  const { u } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const padX = u(24);

  const [selection, setSelection] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(FILTER_GROUPS.map((group) => [group.title, group.initial])),
  );

  const toggleOption = useCallback((groupTitle: string, option: string, exclusive: boolean) => {
    setSelection((previous) => {
      const current = previous[groupTitle] ?? [];
      const isSelected = current.includes(option);
      const next = exclusive
        ? [option]
        : isSelected
          ? current.filter((value) => value !== option)
          : [...current, option];
      return { ...previous, [groupTitle]: next };
    });
  }, []);

  const activeCount = useMemo(
    () =>
      Object.values(selection).reduce(
        (total, values) => total + values.length,
        0,
      ),
    [selection],
  );

  const clearAll = useCallback(() => {
    setSelection(Object.fromEntries(FILTER_GROUPS.map((group) => [group.title, []])));
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        header: { paddingTop: insets.top + u(16), paddingHorizontal: padX },
        backButton: {
          width: u(35),
          height: u(35),
          borderRadius: u(10),
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#ffe6d5',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: u(20),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          lineHeight: u(30),
          color: '#101010',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: '#888888',
          marginTop: u(4),
        },
        scroll: { paddingHorizontal: padX, paddingTop: u(20) },
        groupTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          color: '#101010',
          marginTop: u(20),
          marginBottom: u(12),
        },
        chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: u(8) },
        chip: {
          borderWidth: 1,
          borderRadius: u(10),
          paddingHorizontal: u(14),
          paddingVertical: u(8),
        },
        chipText: { fontSize: u(13) },
        footer: {
          paddingHorizontal: padX,
          paddingTop: u(16),
          paddingBottom: insets.bottom + u(16),
          flexDirection: 'row',
          gap: u(12),
          borderTopWidth: 1,
          borderTopColor: '#f0f0f0',
          backgroundColor: '#ffffff',
        },
        footerButton: {
          flex: 1,
          height: u(52),
          borderRadius: u(12),
          alignItems: 'center',
          justifyContent: 'center',
        },
        footerButtonText: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#ffffff',
        },
      }),
    [insets.bottom, insets.top, padX, u],
  );

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <BackArrowIcon width={u(8)} height={u(13)} />
        </Pressable>
        <Text style={styles.title}>Filters</Text>
        <Text style={styles.subtitle}>
          {activeCount === 0 ? 'No filters selected' : `${activeCount} filters selected`}
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: u(24) }]}
      >
        {FILTER_GROUPS.map((group) => {
          const exclusive = group.title === 'Sort by' || group.title === 'Distance' || group.title === 'Discount';
          const selectedValues = selection[group.title] ?? [];
          return (
            <View key={group.title}>
              <Text style={styles.groupTitle}>{group.title}</Text>
              <View style={styles.chipsRow}>
                {group.options.map((option) => {
                  const selected = selectedValues.includes(option);
                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      accessibilityLabel={`${group.title}: ${option}`}
                      onPress={() => toggleOption(group.title, option, exclusive)}
                      style={[
                        styles.chip,
                        {
                          borderColor: selected ? FIGMA_COLORS.primary : '#e5e5e5',
                          backgroundColor: selected ? FIGMA_COLORS.primary : '#ffffff',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            fontFamily: selected ? FIGMA_FONT.medium : FIGMA_FONT.regular,
                            color: selected ? '#ffffff' : '#666666',
                          },
                        ]}
                      >
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear all filters"
          onPress={clearAll}
          style={[styles.footerButton, { backgroundColor: '#f2f2f2' }]}
        >
          <Text style={[styles.footerButtonText, { color: '#666666' }]}>Clear all</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Apply filters"
          onPress={() => navigation.goBack()}
          style={[styles.footerButton, { backgroundColor: FIGMA_COLORS.primary }]}
        >
          <Text style={styles.footerButtonText}>Apply</Text>
        </Pressable>
      </View>
    </View>
  );
}
