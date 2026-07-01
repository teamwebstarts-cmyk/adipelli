import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';

import { REWARDS_ICONS, type SavedReceiptItem } from './rewardsSharedAssets';

type ScaleProps = { u: (n: number) => number };

export function RewardsReceiptRow({
  u,
  item,
  onViewDetails,
}: ScaleProps & {
  item: SavedReceiptItem;
  onViewDetails: (item: SavedReceiptItem) => void;
}) {
  const DividerIcon = REWARDS_ICONS.receiptDivider;

  return (
    <LinearGradient
      colors={['#ffffff', '#fff7f2']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[
        styles.card,
        {
          borderRadius: u(10),
          paddingHorizontal: u(16),
          paddingVertical: u(item.compact ? 8 : 10),
          marginBottom: u(10),
          minHeight: u(item.compact ? 72 : 88),
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          { fontSize: u(12), lineHeight: u(16) },
        ]}
        numberOfLines={1}
      >
        {item.label}
      </Text>

      <View style={[styles.metaRow, { marginTop: u(4) }]}>
        <Text
          style={[styles.metaText, { fontSize: u(12), lineHeight: u(16) }]}
          numberOfLines={1}
        >
          {item.lines}
        </Text>
        <DividerIcon width={u(1)} height={u(9)} />
        <Text
          style={[styles.metaText, { fontSize: u(12), lineHeight: u(16), marginLeft: u(8) }]}
          numberOfLines={1}
        >
          {item.date}
        </Text>
      </View>

      <View style={[styles.bodyRow, { marginTop: u(6) }]}>
        <View style={[styles.titleCol, { flex: 1, marginRight: u(8) }]}>
          <Text
            style={[
              styles.title,
              { fontSize: u(14), lineHeight: u(18) },
            ]}
            numberOfLines={item.compact ? 1 : undefined}
          >
            {item.title}
          </Text>
          {item.subtitle && !item.compact ? (
            <Text
              style={[
                styles.subtitle,
                { fontSize: u(12), lineHeight: u(16), marginTop: u(2) },
              ]}
            >
              {item.subtitle}
            </Text>
          ) : null}
        </View>
        <Text
          style={[
            styles.amount,
            { fontSize: u(14), lineHeight: u(18) },
          ]}
        >
          {item.amount}
        </Text>
      </View>

      <Pressable
        onPress={() => onViewDetails(item)}
        accessibilityRole="button"
        accessibilityLabel="View receipt details"
        style={[styles.viewDetailsWrap, { marginTop: 2 }]}
      >
        <Text style={[styles.viewDetails, { fontSize: u(12), lineHeight: u(16) }]}>
          View Details
        </Text>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#ffecdf',
  },
  label: {
    fontFamily: FIGMA_FONT.medium,
    color: '#63270b',
    textTransform: 'uppercase',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontFamily: FIGMA_FONT.regular,
    color: '#2a2a2a',
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  titleCol: {
    flexShrink: 1,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000e12',
  },
  subtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#2a2a2a',
  },
  amount: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#04c129',
    flexShrink: 0,
  },
  viewDetailsWrap: {
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  viewDetails: {
    fontFamily: FIGMA_FONT.medium,
    color: '#fe5200',
    textDecorationLine: 'underline',
  },
});
