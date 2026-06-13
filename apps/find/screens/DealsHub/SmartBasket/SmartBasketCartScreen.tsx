/**
 * Smart Basket — Cart (Screen 2, Find app).
 *
 * Source of truth for visuals: Fyngo cart-row + totals block (Figma 850).
 * Source of truth for behavior: the comparison/price data from
 * `SmartBasketScreen` is passed in as route params so the checkout totals
 * always reflect the items the user actually accepted.
 */
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ListRenderItem,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Minus, Plus, Trash2, ShoppingBag, Tag } from 'lucide-react-native';

import BackArrowIcon from '../../../assets/icons/auth/sign-in/icon-back-arrow.svg';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_COLORS } from '../../../theme/figmaTheme';
import { FIGMA_FONT } from '../../../theme/fonts';
import { FyngoEmptyState } from '../../../components/common/FyngoEmptyState';
import { resolveImageUrl } from '../../../services/utils';

import {
  SMART_BASKET_CARD_SHADOW,
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  type CartLine,
  formatMoney,
} from './smartBasketAssets';

type CartRouteParams = {
  items: Array<Omit<CartLine, 'quantity'>>;
};

type Row = CartLine;

type Props = {
  onOpenStore?: (storeId: string) => void;
};

const REWARDS_RATE = 0.05; // 5% of subtotal as cashback
const DELIVERY_FEE = 0;

export default function SmartBasketCartScreen({ onOpenStore }: Props) {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, CartRouteParams>, string>>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const L = SMART_BASKET_LAYOUT;

  const initialItems: Row[] = useMemo(() => {
    const raw = (route.params as CartRouteParams | undefined)?.items ?? [];
    return raw.map((item) => ({ ...item, quantity: 1 }));
  }, [route.params]);

  const [items, setItems] = useState<Row[]>(initialItems);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );
  const rewards = useMemo(() => subtotal * REWARDS_RATE, [subtotal]);
  const total = useMemo(() => subtotal + DELIVERY_FEE - rewards, [subtotal, rewards]);

  const updateQty = useCallback((comparisonKey: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((row) =>
          row.comparisonKey === comparisonKey
            ? { ...row, quantity: Math.max(1, row.quantity + delta) }
            : row,
        ),
    );
  }, []);

  const removeItem = useCallback((comparisonKey: string) => {
    setItems((prev) => prev.filter((row) => row.comparisonKey !== comparisonKey));
  }, []);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const handleCheckout = useCallback(() => {
    if (items.length === 0) return;
    // Placeholder CTA — wire to the existing checkout route when one exists.
    console.log('[DealsHub] smart basket checkout', { count: items.length, total });
  }, [items.length, total]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        topToMiddleBg: { position: 'absolute', top: 0, left: 0 },
        headerBlock: {
          paddingHorizontal: u(L.contentPadX),
          paddingTop: insets.top + u(16),
        },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(20),
        },
        backButton: {
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: L.backButtonBorder,
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textTransform: 'capitalize',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          opacity: L.subtitleOpacity,
          marginTop: u(4),
          marginBottom: u(16),
        },
        listContent: {
          paddingHorizontal: u(L.contentPadX),
          paddingBottom: insets.bottom + u(180),
        },
        row: {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#FFFFFF',
          borderRadius: u(16),
          borderWidth: 1,
          borderColor: '#ffe6d5',
          padding: u(12),
          marginBottom: u(12),
          shadowColor: '#221B3F',
          shadowOffset: { width: 0, height: 10 } as const,
          shadowOpacity: 0.05,
          shadowRadius: 18,
          elevation: 3,
        },
        rowImage: {
          width: u(72),
          height: u(72),
          borderRadius: u(12),
          overflow: 'hidden',
          backgroundColor: '#F8FAFC',
          borderWidth: 1,
          borderColor: '#E2E8F0',
        },
        rowInfo: { flex: 1, minWidth: 0, marginLeft: u(12) },
        rowCategory: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(11),
          color: '#94A3B8',
          textTransform: 'uppercase',
          letterSpacing: 0.4,
        },
        rowName: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#070606',
          marginTop: u(2),
        },
        rowStore: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(12),
          color: '#64748B',
          marginTop: u(2),
        },
        rowPrice: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#fe5200',
          marginTop: u(4),
        },
        qtyControls: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(10),
          marginTop: u(8),
        },
        qtyBtn: {
          width: u(28),
          height: u(28),
          borderRadius: u(14),
          backgroundColor: '#fff5ee',
          alignItems: 'center',
          justifyContent: 'center',
        },
        qtyValue: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#0F172A',
          minWidth: u(20),
          textAlign: 'center',
        },
        removeBtn: {
          width: u(36),
          height: u(36),
          borderRadius: u(12),
          backgroundColor: '#FEF2F2',
          alignItems: 'center',
          justifyContent: 'center',
          marginLeft: u(8),
        },
        emptyWrap: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: u(L.contentPadX),
          paddingTop: u(80),
        },
        summaryCard: {
          backgroundColor: L.cartSummaryBg,
          borderTopLeftRadius: u(L.cartSummaryRadius),
          borderTopRightRadius: u(L.cartSummaryRadius),
          borderWidth: 1,
          borderColor: L.cartSummaryBorder,
          paddingHorizontal: u(L.contentPadX),
          paddingTop: u(16),
          paddingBottom: insets.bottom + u(16),
        },
        summaryRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(8),
        },
        summaryLabel: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: '#475569',
        },
        summaryValue: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          color: '#0F172A',
        },
        summaryDivider: {
          height: StyleSheet.hairlineWidth,
          backgroundColor: '#E2E8F0',
          marginVertical: u(8),
        },
        totalLabel: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.cartSummaryTotalLabel),
          color: '#0F172A',
          textTransform: 'uppercase',
          letterSpacing: 0.4,
        },
        totalValue: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.cartSummaryTotalValue),
          color: '#0F172A',
        },
        rewardsPill: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(4),
          backgroundColor: '#fff5ee',
          paddingHorizontal: u(8),
          paddingVertical: u(2),
          borderRadius: 999,
        },
        rewardsPillText: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(11),
          color: '#fe5200',
        },
        checkoutCta: {
          height: u(L.cartCtaHeight),
          backgroundColor: L.cartCtaBg,
          borderRadius: u(L.cartCtaRadius),
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: u(12),
        },
        checkoutCtaText: {
          color: '#ffffff',
          fontSize: u(16),
          fontFamily: FIGMA_FONT.semibold,
          letterSpacing: 0.4,
        },
      }),
    [insets.bottom, insets.top, sx, u],
  );

  const renderItem: ListRenderItem<Row> = useCallback(
    ({ item }) => (
      <View style={styles.row}>
        <View style={styles.rowImage}>
          {item.productImage ? (
            <Image
              source={{ uri: resolveImageUrl(item.productImage) }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ShoppingBag size={26} color="#fe5200" strokeWidth={1.8} />
            </View>
          )}
        </View>
        <View style={styles.rowInfo}>
          {item.category ? <Text style={styles.rowCategory}>{item.category}</Text> : null}
          <Text style={styles.rowName} numberOfLines={2}>
            {item.productName}
          </Text>
          <Text style={styles.rowStore} numberOfLines={1}>
            At {item.storeName}
          </Text>
          <Text style={styles.rowPrice}>{formatMoney(item.price * item.quantity)}</Text>
          <View style={styles.qtyControls}>
            <TouchableOpacity
              onPress={() => updateQty(item.comparisonKey, -1)}
              style={styles.qtyBtn}
              accessibilityRole="button"
              accessibilityLabel="Decrease quantity"
            >
              <Minus size={14} color="#fe5200" strokeWidth={2.4} />
            </TouchableOpacity>
            <Text style={styles.qtyValue}>{item.quantity}</Text>
            <TouchableOpacity
              onPress={() => updateQty(item.comparisonKey, 1)}
              style={styles.qtyBtn}
              accessibilityRole="button"
              accessibilityLabel="Increase quantity"
            >
              <Plus size={14} color="#fe5200" strokeWidth={2.4} />
            </TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => removeItem(item.comparisonKey)}
          style={styles.removeBtn}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${item.productName} from cart`}
        >
          <Trash2 size={16} color="#DC2626" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>
    ),
    [removeItem, styles, updateQty],
  );

  if (items.length === 0) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={[
                styles.backButton,
                { width: u(L.backButtonSize), height: u(L.backButtonSize), borderRadius: u(L.backButtonRadius) },
              ]}
            >
              <BackArrowIcon width={u(8)} height={u(13)} />
            </Pressable>
          </View>
          <Text style={styles.title}>{SMART_BASKET_COPY.cartTitle}</Text>
          <Text style={styles.subtitle}>{SMART_BASKET_COPY.cartSubtitle}</Text>
        </View>
        <View style={styles.emptyWrap}>
          <FyngoEmptyState
            u={u}
            title={SMART_BASKET_COPY.cartEmptyTitle}
            description={SMART_BASKET_COPY.cartEmptyBody}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        {React.createElement(
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          require('../../../assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg').default,
          {
            width: screenWidth,
            height: u(L.headerGradientHeight),
            preserveAspectRatio: 'none',
            style: styles.topToMiddleBg,
          },
        )}
      </View>

      <View style={styles.headerBlock}>
        <View style={styles.topRow}>
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={[
              styles.backButton,
              { width: u(L.backButtonSize), height: u(L.backButtonSize), borderRadius: u(L.backButtonRadius) },
            ]}
          >
            <BackArrowIcon width={u(8)} height={u(13)} />
          </Pressable>
        </View>
        <Text style={styles.title}>{SMART_BASKET_COPY.cartTitle}</Text>
        <Text style={styles.subtitle}>
          {items.length} {SMART_BASKET_COPY.cartItemCountLabel}
        </Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.comparisonKey}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.summaryValue}>{formatMoney(subtotal)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Delivery</Text>
          <Text style={styles.summaryValue}>{formatMoney(DELIVERY_FEE)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <View style={styles.rewardsPill}>
            <Tag size={11} color="#fe5200" strokeWidth={2.2} />
            <Text style={styles.rewardsPillText}>Rewards</Text>
          </View>
          <Text style={styles.summaryValue}>-{formatMoney(rewards)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatMoney(total)}</Text>
        </View>
        <Pressable
          onPress={handleCheckout}
          accessibilityRole="button"
          accessibilityLabel={SMART_BASKET_COPY.cartCtaLabel}
          style={({ pressed }) => [styles.checkoutCta, L.cartCtaShadow, { opacity: pressed ? 0.9 : 1 }]}
        >
          <LinearGradient
            colors={['#fe5200', '#e04900']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.checkoutCtaText}>{SMART_BASKET_COPY.cartCtaLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}
