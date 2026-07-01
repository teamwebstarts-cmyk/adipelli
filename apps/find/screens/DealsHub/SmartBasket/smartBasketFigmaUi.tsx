/**
 * Smart Basket — Fyngo UI shared components (Find app).
 *
 * Source of truth for visuals: Fyngo `smartBasketFigmaUi.tsx`
 * (`apps/fingo-ui/screens/Deals/smartBasketFigmaUi.tsx`).
 *
 * Contains the sub-category pill row, the category chip row, the dedicated
 * search field with scanner, the two header-actions widgets (cart-with-badge
 * for Screen 1, help-icon for Screen 2), the compare modal, and the two
 * product card variants. The two product cards are exported here (not in
 * `SmartBasketProductCard.tsx`) so the import sites in the screens match the
 * fyngo-ui reference exactly.
 *
 * The product cards are *also* re-exported from `SmartBasketProductCard.tsx`
 * for backwards compatibility with the previous Find-app barrel.
 */
import React, { useCallback } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useEditableSearchFocus } from '@/components/search/useEditableSearchFocus';
import { FyngoCoinImage } from '@/components/common/FyngoCoinImage';
import ScannerIcon from '@/assets/icons/common/search-scanner-icon.svg';
import { FIGMA_FONT } from '../../../theme/fonts';
import { PRODUCT_CARD_SHADOW } from '../../../components/product/productCardAssets';

import {
  SMART_BASKET_CARD_SHADOW,
  SMART_BASKET_COPY,
  SMART_BASKET_ICONS,
  SMART_BASKET_IMAGES,
  SMART_BASKET_LAYOUT,
  getBestPriceCardTextWidth,
  getExclusiveCardTextWidth,
  type SmartBasketCategory,
  type SmartBasketStorePrice,
  type SmartBasketSubCategory,
} from './smartBasketAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export function SmartBasketSubCategoryRow({
  u,
  items,
  active,
  onChange,
}: ScaleProps & {
  items: readonly SmartBasketSubCategory[];
  active: SmartBasketSubCategory;
  onChange: (value: SmartBasketSubCategory) => void;
}) {
  const L = SMART_BASKET_LAYOUT;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: u(L.subCategoryPillGap) }}
    >
      {items.map((label) => {
        const selected = label === active;
        return (
          <Pressable
            key={label}
            onPress={() => onChange(label)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={{
              width: u(L.subCategoryPillWidth),
              height: u(L.subCategoryPillHeight),
              borderRadius: u(L.subCategoryPillRadius),
              borderWidth: 1,
              borderColor: selected ? L.subCategoryActiveBorder : L.subCategoryInactiveBorder,
              backgroundColor: selected ? L.subCategoryActiveBg : L.subCategoryInactiveBg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                fontFamily: selected ? FIGMA_FONT.medium : FIGMA_FONT.regular,
                fontSize: u(L.subCategoryTextSize),
                color: selected ? L.subCategoryActiveText : L.subCategoryInactiveText,
                textTransform: 'capitalize',
                ...androidFont,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SmartBasketCategoryRow({
  u,
  items,
  active,
  onChange,
}: ScaleProps & {
  items: readonly SmartBasketCategory[];
  active: SmartBasketCategory;
  onChange: (value: SmartBasketCategory) => void;
}) {
  const L = SMART_BASKET_LAYOUT;
  const figmaChipWidths: Partial<Record<string, number>> = {
    All: 65.285,
    'Limited Deal': 123.999,
    Cigar: 79.779,
    Bakery: 82.282,
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: u(L.categoryChipGap) }}
    >
      {items.map((label) => {
        const selected = label === active;
        const minWidth = figmaChipWidths[label] ?? Math.min(160, 65 + label.length * 6);
        return (
          <Pressable
            key={label}
            onPress={() => onChange(label)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={{
              minWidth: u(minWidth),
              height: u(L.categoryChipHeight),
              borderRadius: u(L.categoryChipRadius),
              borderWidth: selected ? 1 : 1,
              borderColor: selected ? L.categoryChipActiveBg : L.categoryChipInactiveBorder,
              backgroundColor: selected ? L.categoryChipActiveBg : L.categoryChipInactiveBg,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: u(12),
            }}
          >
            <Text
              style={{
                fontFamily: selected ? FIGMA_FONT.semibold : FIGMA_FONT.regular,
                fontSize: u(L.categoryChipTextSize),
                lineHeight: u(20),
                color: selected ? '#ffffff' : L.categoryChipText,
                textTransform: 'capitalize',
                ...androidFont,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SmartBasketSearchField({
  u,
  value,
  onChangeText,
  width,
  onScannerPress,
}: ScaleProps & {
  value: string;
  onChangeText: (text: string) => void;
  width: number;
  onScannerPress?: () => void;
}) {
  const L = SMART_BASKET_LAYOUT;
  const { inputRef, onFocus, onBlur, onPressIn, focusInput } = useEditableSearchFocus();
  const SearchIcon = SMART_BASKET_ICONS.search;
  const showClearButton = value.length > 0;

  return (
    <View
      style={{
        width: u(width),
        height: u(L.searchHeight),
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <View
        style={[
          styles.shadowLayer,
          SMART_BASKET_CARD_SHADOW,
          {
            borderRadius: u(L.searchRadius),
            top: u(10),
            left: u(10),
            right: u(10),
            bottom: u(10),
          },
        ]}
      />
      <View
        style={[
          styles.searchShell,
          {
            height: u(L.searchHeight),
            borderRadius: u(L.searchRadius),
            borderColor: L.searchBorder,
          },
        ]}
      >
        <View
          style={{
            position: 'absolute',
            left: u(16),
            top: 0,
            bottom: 0,
            justifyContent: 'center',
          }}
        >
          <SearchIcon width={u(L.searchIconSize)} height={u(L.searchIconSize)} />
        </View>
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => onFocus()}
          onBlur={() => onBlur()}
          onPressIn={onPressIn}
          placeholder={SMART_BASKET_COPY.searchPlaceholder}
          placeholderTextColor="#c7c7c7"
          autoCapitalize="none"
          autoCorrect={false}
          showSoftInputOnFocus
          blurOnSubmit={false}
          returnKeyType="search"
          underlineColorAndroid="transparent"
          style={{
            flex: 1,
            marginLeft: u(40),
            marginRight: u(40),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(16),
            lineHeight: u(20),
            color: '#282727',
            paddingVertical: 0,
            ...androidFont,
          }}
        />
        {showClearButton ? (
          <Pressable
            onPress={() => {
              onChangeText('');
              focusInput();
            }}
            accessibilityRole="button"
            accessibilityLabel="Clear search text"
            hitSlop={8}
            style={{
              position: 'absolute',
              right: u(16),
              top: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Svg width={u(20)} height={u(20)} viewBox="0 0 24 24" fill="none">
              <Path
                d="M18 6L6 18M6 6L18 18"
                stroke="#888888"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => onScannerPress?.()}
            disabled={!onScannerPress}
            accessibilityRole="button"
            accessibilityLabel="Scan barcode"
            hitSlop={8}
            style={{
              position: 'absolute',
              right: u(16),
              top: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <ScannerIcon width={u(31)} height={u(23)} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

type SmartBasketProductCardProps = ScaleProps & {
  item: SmartBasketProduct;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleFavorite: () => void;
};

/** Figma 850:3037 — cross-store price-compare card (Screen 2). */
export function SmartBasketProductCard({
  u,
  item,
  expanded,
  onToggleExpand,
  onToggleFavorite,
}: SmartBasketProductCardProps) {
  const L = SMART_BASKET_LAYOUT;
  const textWidth = getBestPriceCardTextWidth(L);
  const HeartIcon = item.favorited
    ? SMART_BASKET_ICONS.heartFilled
    : SMART_BASKET_ICONS.heartOutline;
  const ExpandIcon = expanded
    ? SMART_BASKET_ICONS.expandUp
    : SMART_BASKET_ICONS.expandDown;
  const hasCompare = Boolean(item.otherStores?.length);
  const featuredStore = {
    storeName: item.lowestPriceStore,
    price: item.lowestPrice,
  };
  const alternateStores = item.otherStores ?? [];
  const isExpandedCompare = expanded && hasCompare;
  const cardHeight = isExpandedCompare
    ? L.cardExpandedHeight
    : L.cardCollapsedHeight;

  return (
    <View
      style={{
        width: u(L.cardWidth),
        minHeight: u(cardHeight),
        marginBottom: u(L.cardGap),
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <View
        style={[
          styles.shadowLayer,
          PRODUCT_CARD_SHADOW,
          {
            borderRadius: u(L.cardRadius),
            top: u(10),
            left: u(10),
            right: u(10),
            bottom: u(10),
          },
        ]}
      />
      <View
        style={[
          styles.productCard,
          {
            borderRadius: u(L.cardRadius),
            borderColor: L.cardBorder,
            flex: 1,
            position: 'relative',
          },
        ]}
      >
        <View
          style={{
            paddingTop: u(L.cardImageTop),
            paddingHorizontal: u(L.cardImageLeft),
            overflow: 'hidden',
          }}
        >
          <View style={{ flexDirection: 'row' }}>
            <View
              style={{
                width: u(L.cardImageWidth),
                height: u(L.cardImageHeight),
                borderRadius: u(L.cardImageRadius),
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              <Image
                source={item.image}
                style={{
                  width: u(L.cardImageWidth),
                  height: u(L.cardImageHeight),
                }}
                resizeMode="cover"
                accessibilityLabel={item.title}
              />
              {item.discountBadge ? (
                <View
                  style={{
                    position: 'absolute',
                    left: u(6.33),
                    top: u(7.14),
                    width: u(L.badgeWidth),
                    height: u(L.badgeHeight),
                    borderRadius: u(L.badgeRadius),
                    backgroundColor: L.badgeBg,
                    borderWidth: 0.5,
                    borderColor: L.badgeBorder,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: FIGMA_FONT.medium,
                      fontSize: u(L.badgeTextSize),
                      color: '#ffffff',
                      textTransform: 'capitalize',
                      ...androidFont,
                    }}
                  >
                    {item.discountBadge}
                  </Text>
                </View>
              ) : null}
            </View>

            <View
              style={{
                width: u(textWidth),
                marginLeft: u(L.exclusiveContentGap),
                gap: u(L.exclusiveTextGap),
              }}
            >
              <Text
                style={{
                  width: u(textWidth),
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(L.storeNameSize),
                  lineHeight: u(L.storeNameLineHeight),
                  color: L.storeNameColor,
                  textTransform: 'capitalize',
                  ...androidFont,
                }}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {item.storeName}
              </Text>

              <Text
                style={{
                  width: u(textWidth),
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(L.titleTextSize),
                  lineHeight: u(L.titleTextLineHeight),
                  color: L.titleTextColor,
                  textTransform: 'capitalize',
                  ...androidFont,
                }}
                numberOfLines={1}
                ellipsizeMode="clip"
              >
                {item.title}
              </Text>

              <Text
                style={{
                  width: u(textWidth),
                  fontFamily: FIGMA_FONT.regular,
                  fontSize: u(L.descTextSize),
                  lineHeight: u(L.descDisplayLineHeight),
                  color: L.descTextColor,
                  ...androidFont,
                }}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {item.description}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              onToggleFavorite();
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Toggle favorite"
            style={{
              position: 'absolute',
              right: u(L.cardImageLeft),
              top: u(L.cardImageTop) + u(16) / 2 - u(L.heartHeight) / 2,
              width: u(L.exclusiveContentPadRight),
              alignItems: 'center',
            }}
          >
            <HeartIcon width={u(L.heartWidth)} height={u(L.heartHeight)} />
          </Pressable>
        </View>

        <View
          style={{
            height: StyleSheet.hairlineWidth,
            backgroundColor: L.dividerColor,
            marginTop: u(14),
          }}
        />

        <View style={{ paddingHorizontal: u(14), paddingTop: u(12), paddingBottom: u(12) }}>
          <View style={styles.compareRow}>
            <Text
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(L.lowestLabelSize),
                color: L.lowestLabelColor,
                textTransform: 'uppercase',
                ...androidFont,
              }}
            >
              {SMART_BASKET_COPY.lowestPriceLabel}
            </Text>
            {hasCompare ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation?.();
                  onToggleExpand();
                }}
                accessibilityRole="button"
                accessibilityLabel={expanded ? 'Collapse prices' : 'Expand prices'}
                hitSlop={8}
              >
                <ExpandIcon width={u(L.expandButtonSize)} height={u(L.expandButtonSize)} />
              </Pressable>
            ) : (
              <View style={{ width: u(L.expandButtonSize) }} />
            )}
          </View>

          <View style={[styles.compareRow, { marginTop: u(8), alignItems: 'center' }]}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: u(8),
                flexShrink: 0,
              }}
            >
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(L.priceSize),
                  lineHeight: u(20),
                  color: L.priceColor,
                  ...androidFont,
                }}
              >
                {featuredStore.price}
              </Text>
              {item.originalPrice ? (
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.regular,
                    fontSize: u(L.exclusivePriceStrikeSize),
                    lineHeight: u(20),
                    color: L.exclusivePriceStrikeColor,
                    textDecorationLine: 'line-through',
                    ...androidFont,
                  }}
                >
                  {item.originalPrice}
                </Text>
              ) : null}
            </View>

            <Text
              style={{
                flex: 1,
                flexShrink: 1,
                minWidth: 0,
                marginLeft: u(16),
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(L.storeAtSize),
                lineHeight: u(L.compareStoreLineHeight),
                color: L.storeAtColor,
                ...androidFont,
              }}
              numberOfLines={1}
              ellipsizeMode="clip"
            >
              {`${SMART_BASKET_COPY.atStorePrefix}${featuredStore.storeName}`}
            </Text>
          </View>

          {isExpandedCompare
            ? alternateStores.map((store: SmartBasketStorePrice) => (
              <View
                key={store.storeId}
                style={[styles.compareRow, { marginTop: u(10) }]}
              >
                <Text
                  style={{
                    flex: 1,
                    fontFamily: FIGMA_FONT.medium,
                    fontSize: u(L.compareStoreSize),
                    lineHeight: u(L.compareStoreLineHeight),
                    color: L.storeAtColor,
                    ...androidFont,
                  }}
                  numberOfLines={1}
                  ellipsizeMode="clip"
                >
                  {store.storeName}
                </Text>
                <View style={{ alignItems: 'flex-end', minWidth: u(72) }}>
                  {store.originalPrice ? (
                    <Text
                      style={{
                        fontFamily: FIGMA_FONT.regular,
                        fontSize: u(L.exclusivePriceStrikeSize),
                        lineHeight: u(16),
                        color: L.exclusivePriceStrikeColor,
                        textDecorationLine: 'line-through',
                        textAlign: 'right',
                        ...androidFont,
                      }}
                    >
                      {store.originalPrice}
                    </Text>
                  ) : null}
                  <Text
                    style={{
                      fontFamily: FIGMA_FONT.semibold,
                      fontSize: u(L.comparePriceSize),
                      lineHeight: u(20),
                      color: L.priceColor,
                      textAlign: 'right',
                      ...androidFont,
                    }}
                  >
                    {store.price}
                  </Text>
                </View>
              </View>
            ))
            : null}
        </View>
      </View>
    </View>
  );
}

type SmartBasketCompareModalProps = ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
};

export function SmartBasketCompareModal({
  u,
  screenWidth,
  bottomInset,
  visible,
  onClose,
}: SmartBasketCompareModalProps) {
  const L = {
    sheetWidth: 410,
    sheetRadius: 20,
    handleWidth: 60,
    handleHeight: 5,
    handleColor: '#d9d9d9',
    headerIconSize: 50,
    headerIconBg: '#fff3ee',
    contentWidth: 385,
    emptyCardHeight: 221.698,
    emptyCardRadius: 20,
    emptyCardBorder: '#ffecdf',
    discoveryOuter: 70.747,
    discoveryInner: 57.542,
  };
  const copy = SMART_BASKET_COPY;
  const BasketIcon = SMART_BASKET_ICONS.basketModal;
  const DiscoveryIcon = SMART_BASKET_ICONS.compareDiscovery;
  const sheetWidth = u(L.sheetWidth);
  const sheetLeft = (screenWidth - sheetWidth) / 2;

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <Pressable style={styles.modalBackdrop} onPress={handleClose}>
        <View style={styles.modalHost}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View
              style={{
                position: 'absolute',
                left: sheetLeft,
                bottom: 0,
                width: sheetWidth,
              }}
            >
              <View
                style={{
                  backgroundColor: '#ffffff',
                  borderTopLeftRadius: u(L.sheetRadius),
                  borderTopRightRadius: u(L.sheetRadius),
                  borderWidth: 1,
                  borderColor: '#ffebdd',
                  paddingBottom: bottomInset > 0 ? bottomInset : u(12),
                }}
              >
                <View
                  style={{
                    alignSelf: 'center',
                    width: u(L.handleWidth),
                    height: u(L.handleHeight),
                    borderRadius: u(100),
                    backgroundColor: L.handleColor,
                    marginTop: u(11),
                  }}
                />

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: u(19.25),
                    marginTop: u(14),
                    gap: u(12),
                  }}
                >
                  <View
                    style={{
                      width: u(L.headerIconSize),
                      height: u(L.headerIconSize),
                      borderRadius: u(10),
                      backgroundColor: L.headerIconBg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <BasketIcon width={u(34)} height={u(27)} />
                  </View>
                  <View style={{ height: u(L.headerIconSize), justifyContent: 'center' }}>
                    <Text
                      style={{
                        fontFamily: FIGMA_FONT.regular,
                        fontSize: u(14),
                        lineHeight: u(19),
                        color: '#333333',
                        textTransform: 'capitalize',
                        ...androidFont,
                      }}
                    >
                      {copy.compareNearby}
                    </Text>
                    <Text
                      style={{
                        marginTop: u(2),
                        fontFamily: FIGMA_FONT.semibold,
                        fontSize: u(24),
                        lineHeight: u(28),
                        color: '#00242d',
                        textTransform: 'capitalize',
                        ...androidFont,
                      }}
                    >
                      {copy.title}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    alignSelf: 'center',
                    width: u(L.contentWidth),
                    minHeight: u(L.emptyCardHeight),
                    borderRadius: u(L.emptyCardRadius),
                    borderWidth: 1,
                    borderColor: L.emptyCardBorder,
                    backgroundColor: '#ffffff',
                    marginTop: u(24),
                    marginBottom: u(16),
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: u(24),
                  }}
                >
                  <View
                    style={{
                      width: u(L.discoveryOuter),
                      height: u(L.discoveryOuter),
                      borderRadius: u(L.discoveryOuter / 2),
                      borderWidth: 1,
                      borderColor: '#ffebdd',
                      backgroundColor: '#ffffff',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <View
                      style={{
                        width: u(L.discoveryInner),
                        height: u(L.discoveryInner),
                        borderRadius: u(L.discoveryInner / 2),
                        backgroundColor: '#fe5200',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <DiscoveryIcon width={u(24)} height={u(24)} />
                    </View>
                  </View>

                  <Text
                    style={{
                      marginTop: u(24),
                      fontFamily: FIGMA_FONT.semibold,
                      fontSize: u(20),
                      lineHeight: u(28),
                      color: '#000e12',
                      textAlign: 'center',
                      ...androidFont,
                    }}
                  >
                    {copy.compareEmptyTitle}
                  </Text>
                  <Text
                    style={{
                      marginTop: u(8),
                      fontFamily: FIGMA_FONT.regular,
                      fontSize: u(16),
                      lineHeight: u(24),
                      color: '#020202',
                      opacity: 0.7,
                      textAlign: 'center',
                      ...androidFont,
                    }}
                  >
                    {copy.compareEmptyBody}
                  </Text>
                </View>
              </View>
            </View>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

type SmartBasketExclusiveProductCardProps = ScaleProps & {
  item: SmartBasketProduct;
  onToggleFavorite: () => void;
  onToggleCart: () => void;
};

/** Figma 534:2363 — compact exclusive deal card (no price-compare section). */
export function SmartBasketExclusiveProductCard({
  u,
  item,
  onToggleFavorite,
  onToggleCart,
}: SmartBasketExclusiveProductCardProps) {
  const L = SMART_BASKET_LAYOUT;
  const textWidth = getExclusiveCardTextWidth(L);
  const HeartIcon = item.favorited
    ? SMART_BASKET_ICONS.heartFilled
    : SMART_BASKET_ICONS.heartOutline;
  const CartIcon = item.inCart
    ? SMART_BASKET_ICONS.cartBadge
    : SMART_BASKET_ICONS.cardCartAdd;

  return (
    <View
      style={{
        width: u(L.cardWidth),
        height: u(L.exclusiveCardHeight),
        marginBottom: u(L.cardGap),
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <View
        style={[
          styles.shadowLayer,
          PRODUCT_CARD_SHADOW,
          {
            borderRadius: u(L.cardRadius),
            top: u(10),
            left: u(10),
            right: u(10),
            bottom: u(10),
          },
        ]}
      />
      <View
        style={[
          styles.productCard,
          {
            borderRadius: u(L.cardRadius),
            borderColor: L.cardBorder,
            paddingHorizontal: u(L.cardImageLeft),
            paddingVertical: u(12),
            flex: 1,
            position: 'relative',
          },
        ]}
      >
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View
            style={{
              width: u(L.cardImageWidth),
              height: u(L.exclusiveCardImageHeight),
              borderRadius: u(L.cardImageRadius),
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <Image
              source={item.image}
              style={{
                width: u(L.cardImageWidth),
                height: u(L.exclusiveCardImageHeight),
              }}
              resizeMode="cover"
              accessibilityLabel={item.title}
            />
            {item.discountBadge ? (
              <View
                style={{
                  position: 'absolute',
                  left: u(6.33),
                  top: u(7.14),
                  width: u(L.badgeWidth),
                  height: u(L.badgeHeight),
                  borderRadius: u(L.badgeRadius),
                  backgroundColor: L.badgeBg,
                  borderWidth: 0.5,
                  borderColor: L.badgeBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.medium,
                    fontSize: u(L.badgeTextSize),
                    color: '#ffffff',
                    textTransform: 'capitalize',
                    ...androidFont,
                  }}
                >
                  {item.discountBadge}
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={{
              flex: 1,
              width: u(textWidth),
              marginLeft: u(L.exclusiveContentGap),
              gap: u(L.exclusiveTextGap),
            }}
          >
            <Text
              style={{
                width: u(textWidth),
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.titleTextSize),
                lineHeight: u(L.titleTextLineHeight),
                maxHeight: u(L.titleTextLineHeight),
                color: L.titleTextColor,
                textTransform: 'capitalize',
                ...androidFont,
              }}
              numberOfLines={1}
              ellipsizeMode="clip"
            >
              {item.title}
            </Text>

            {item.category && item.category !== 'All' ? (
              <Text
                style={{
                  width: u(textWidth),
                  fontFamily: FIGMA_FONT.regular,
                  fontSize: u(L.descTextSize),
                  lineHeight: u(L.descDisplayLineHeight),
                  color: L.descTextColor,
                  ...androidFont,
                }}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {item.category}
              </Text>
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: u(8),
              }}
            >
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(L.titleTextSize),
                  lineHeight: u(20),
                  color: L.titleTextColor,
                  ...androidFont,
                }}
              >
                {item.price}
              </Text>
              {item.originalPrice ? (
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.regular,
                    fontSize: u(L.exclusivePriceStrikeSize),
                    lineHeight: u(20),
                    color: L.exclusivePriceStrikeColor,
                    textDecorationLine: 'line-through',
                    ...androidFont,
                  }}
                >
                  {item.originalPrice}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onToggleFavorite();
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Toggle favorite"
          style={{
            position: 'absolute',
            right: u(L.cardImageLeft),
            top: u(12) + u(16) / 2 - u(L.heartHeight) / 2,
            width: u(L.exclusiveContentPadRight),
            alignItems: 'center',
          }}
        >
          <HeartIcon width={u(L.heartWidth)} height={u(L.heartHeight)} />
        </Pressable>

        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onToggleCart();
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={item.inCart ? 'Remove from cart' : 'Add to cart'}
          style={{
            position: 'absolute',
            right: u(L.cardImageLeft),
            bottom: u(12),
            width: u(L.exclusiveContentPadRight),
            alignItems: 'center',
          }}
        >
          <CartIcon
            width={u(L.exclusiveCartIconWidth)}
            height={u(L.exclusiveCartIconHeight)}
          />
        </Pressable>
      </View>
    </View>
  );
}

export function SmartBasketCartHeaderActions({
  u,
  onCartPress,
  cartCount,
  coinAmount = '0',
}: ScaleProps & { onCartPress: () => void; cartCount: number; coinAmount?: string }) {
  const L = SMART_BASKET_LAYOUT;
  const CartBadgeIcon = SMART_BASKET_ICONS.cartBadge;
  const CartCountBadgeBg = SMART_BASKET_ICONS.cartCountBadge;
  const showBadge = cartCount > 0;

  return (
    <View style={styles.headerActions}>
      <View
        style={[
          styles.coinBadge,
          {
            height: u(L.coinBadgeHeight),
            minWidth: u(L.coinBadgeWidth),
            borderRadius: u(L.headerActionRadius),
            paddingHorizontal: u(8),
          },
        ]}
      >
        <FyngoCoinImage width={u(23.542)} height={u(24.659)} accessibilityLabel="Coins" />
        <Text
          style={{
            marginLeft: u(4),
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(13),
            color: '#000000',
            ...androidFont,
          }}
        >
          {coinAmount}
        </Text>
      </View>

      <Pressable
        onPress={onCartPress}
        accessibilityRole="button"
        accessibilityLabel="Open smart basket cart"
        style={[
          styles.headerActionButton,
          {
            width: u(L.headerActionSize),
            height: u(L.headerActionSize),
            borderRadius: u(L.headerActionRadius),
          },
        ]}
      >
        <CartBadgeIcon width={u(15.03)} height={u(17.34)} />
        {showBadge ? (
          <View
            style={{
              position: 'absolute',
              top: u(L.headerCartBadgeTop),
              right: u(L.headerCartBadgeRight),
              width: u(L.headerCartBadgeSize),
              height: u(L.headerCartBadgeSize),
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CartCountBadgeBg
              width={u(L.headerCartBadgeSize)}
              height={u(L.headerCartBadgeSize)}
            />
            <Text
              style={{
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.headerCartBadgeTextSize),
                lineHeight: u(L.headerCartBadgeTextSize),
                color: '#ffffff',
                textAlign: 'center',
                ...androidFont,
              }}
            >
              {cartCount > 99 ? '99+' : String(cartCount)}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

export function SmartBasketHeaderActions({
  u,
  coinAmount = '0',
}: ScaleProps & { coinAmount?: string }) {
  const L = SMART_BASKET_LAYOUT;

  return (
    <View style={styles.headerActions}>
      <View
        style={[
          styles.coinBadge,
          {
            height: u(L.coinBadgeHeight),
            minWidth: u(L.coinBadgeWidth),
            borderRadius: u(L.headerActionRadius),
            paddingHorizontal: u(8),
          },
        ]}
      >
        <FyngoCoinImage width={u(23.542)} height={u(24.659)} accessibilityLabel="Coins" />
        <Text
          style={{
            marginLeft: u(4),
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(13),
            color: '#000000',
            ...androidFont,
          }}
        >
          {coinAmount}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fefefe',
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  searchShell: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fefefe',
    borderWidth: 1,
    paddingHorizontal: 16,
    zIndex: 1,
  },
  productCard: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
    overflow: 'hidden',
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: '#fefefe',
    zIndex: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalHost: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  headerActionButton: {
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
