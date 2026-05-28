import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';
import {
  getQuickAddCategoryIcon,
  type QuickAddCategoryIcon,
} from './quickAddCategoryIcons';
import { InvSearchIcon } from './inventorySvgAssets';
import { ProductListEmptyState } from '../Dashboard/ProductListEmptyState';

function QuickAddCategoryRowIcon({
  icon,
  size,
}: {
  icon: QuickAddCategoryIcon;
  size: number;
}) {
  if ('Icon' in icon && icon.Icon) {
    const CategoryIcon = icon.Icon;
    return <CategoryIcon width={size} height={size} />;
  }
  return (
    <Image
      source={icon.source}
      style={[{ width: size, height: size }, icon.imageStyle]}
      resizeMode="contain"
    />
  );
}

/** Figma: Quick Add sheet over Inventory — frame 101:9062 (node 101-9062). */

const FIGMA_W = 428;

const Q = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  stats: '#515151',
  body: '#2a2929',
  muted: '#9f9e9e',
  cardBorder: '#efefef',
  iconWellBorder: '#f3f3f3',
  iconBadgeBg: 'rgba(4, 193, 41, 0.15)',
  iconBadgeBorder: 'rgba(4, 193, 41, 0.15)',
  searchBorder: 'rgba(205, 205, 205, 0.68)',
  handle: '#d9d9d9',
};

const ASSETS = {
  /** Raster of inventory/icon-add-box.svg (same artwork as Figma box+). */
  headerQuickAddIcon: require('../../assets/images/quick-add/quick-add-header-icon.png'),
  /** Same magnifier asset as Inventory search row (guaranteed correct). */
  dotStats: require('../../assets/images/quick-add/dot-stats.png'),
  chevronRow: require('../../assets/images/quick-add/chevron-row.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function categoryRowShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 5,
  };
}

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  /** Categories to list (already filtered by parent search). */
  categories: string[];
  /** Total catalog categories (for subtitle). */
  totalCategoryCount: number;
  /** Total products in catalog (for subtitle). */
  totalProductsCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  getProductCountForCategory: (category: string) => number;
  onSelectCategory: (category: string) => void;
  loading?: boolean;
};

export default function QuickAddModal({
  visible,
  onRequestClose,
  categories,
  totalCategoryCount,
  totalProductsCount,
  searchQuery,
  onSearchChange,
  getProductCountForCategory,
  onSelectCategory,
  loading = false,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;
  /** Figma sheet ≈80% of 926pt frame; bound so list scrolls on short phones. */
  const sheetH = Math.min(screenH * 0.9, Math.max(screenH * 0.62, u(620, sx)));
  const isCategoryListEmpty = !loading && categories.length === 0;
  const emptyVariant = searchQuery.trim() ? 'quickAddFiltered' : 'quickAddEmpty';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onRequestClose}
          accessibilityLabel="Dismiss quick add"
        />
        <View style={styles.sheetOuter}>
          <LinearGradient
            colors={[Q.sheetBgBottom, Q.sheetBgTop]}
            locations={[0, 0.87]}
            style={[
              styles.sheet,
              {
                width: sheetW,
                height: sheetH,
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingBottom: insets.bottom,
              },
            ]}
          >
            <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
              <View
                style={[
                  styles.handleBar,
                  { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) },
                ]}
              />
            </View>

            <View style={{ paddingHorizontal: insetX, flexShrink: 0 }}>
              <View style={[styles.headerRow, { marginTop: u(14, sx) }]}>
                <View
                  style={[
                    styles.iconBadge,
                    {
                      width: u(55, sx),
                      height: u(55, sx),
                      borderRadius: u(13, sx),
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.headerQuickAddIcon}
                    style={{ width: u(32, sx), height: u(30, sx) }}
                    resizeMode="contain"
                  />
                </View>
                <View style={{ flex: 1, marginLeft: u(12, sx) }}>
                  <Text
                    style={[
                      styles.modalTitle,
                      {
                        fontSize: u(18, sx),
                        /** Tight to subtitle — 33pt was for screen hero, not sheet title. */
                        lineHeight: u(22, sx),
                      },
                    ]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Quick Add
                  </Text>
                  <View style={[styles.statsRow, { marginTop: u(2, sx) }]}>
                    <Text style={[styles.statsText, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>
                      {totalCategoryCount} categor{totalCategoryCount !== 1 ? 'ies' : 'y'}
                    </Text>
                    <Image
                      source={ASSETS.dotStats}
                      style={{ width: u(5, sx), height: u(5, sx), marginHorizontal: u(6, sx) }}
                      resizeMode="contain"
                    />
                    <Text style={[styles.statsText, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>
                      {totalProductsCount} product{totalProductsCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.searchShell,
                  {
                    marginTop: u(18, sx),
                    width: contentW,
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    paddingLeft: u(14, sx),
                    paddingRight: u(12, sx),
                    alignSelf: 'center',
                  },
                ]}
              >
                <View style={{ marginRight: u(8, sx) }}>
                  <InvSearchIcon width={u(15, sx)} height={u(15, sx)} />
                </View>
                <TextInput
                  placeholder="search products or Categories..."
                  placeholderTextColor={Q.muted}
                  style={[
                    styles.searchInput,
                    {
                      fontSize: u(14, sx),
                      letterSpacing: 0.14,
                      flex: 1,
                    },
                  ]}
                  value={searchQuery}
                  onChangeText={onSearchChange}
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                />
              </View>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={{
                flexGrow: isCategoryListEmpty ? 1 : undefined,
                justifyContent: isCategoryListEmpty ? 'center' : undefined,
                paddingHorizontal: insetX,
                paddingTop: u(18, sx),
                paddingBottom: u(16, sx),
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={{ width: contentW, alignSelf: 'center' }}>
                {loading ? (
                  <View style={{ paddingVertical: u(40, sx), alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#04c129" />
                    <Text style={{ marginTop: u(12, sx), fontFamily: 'Parkinsans_400Regular', fontSize: u(14, sx), color: Q.stats }}>
                      Loading categories…
                    </Text>
                  </View>
                ) : isCategoryListEmpty ? (
                  <ProductListEmptyState sx={sx} variant={emptyVariant} />
                ) : (
                  categories.map((name, idx) => {
                    const available = getProductCountForCategory(name);
                    const catIcon = getQuickAddCategoryIcon(name);
                    const iconSize = u(32.02, sx);
                    return (
                      <Pressable
                        key={name}
                        style={[
                          styles.categoryCard,
                          {
                            width: contentW,
                            minHeight: u(81, sx),
                            borderRadius: u(10, sx),
                            paddingVertical: u(10, sx),
                            paddingRight: u(12, sx),
                            paddingLeft: u(12, sx),
                            marginBottom: idx < categories.length - 1 ? u(10, sx) : 0,
                          },
                          categoryRowShadow(),
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`${name}, ${available} products available`}
                        onPress={() => onSelectCategory(name)}
                      >
                        <View
                          style={[
                            styles.iconWell,
                            {
                              width: u(60, sx),
                              height: u(60, sx),
                              borderRadius: u(10, sx),
                              borderWidth: 1,
                              marginRight: u(12, sx),
                            },
                          ]}
                        >
                          <QuickAddCategoryRowIcon icon={catIcon} size={iconSize} />
                        </View>
                        <View style={{ flex: 1, justifyContent: 'center' }}>
                          <Text
                            style={[styles.catTitle, { fontSize: u(16, sx), lineHeight: u(20, sx) }]}
                            numberOfLines={1}
                          >
                            {name}
                          </Text>
                          <Text
                            style={[
                              styles.catSub,
                              { fontSize: u(12, sx), lineHeight: u(20, sx), marginTop: u(6, sx) },
                            ]}
                            numberOfLines={1}
                          >
                            {available} products available
                          </Text>
                        </View>
                        <Image
                          source={ASSETS.chevronRow}
                          style={{ width: u(22, sx), height: u(22, sx) }}
                          resizeMode="contain"
                          accessibilityIgnoresInvertColors
                        />
                      </Pressable>
                    );
                  })
                )}
              </View>
            </ScrollView>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Q.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
    flexDirection: 'column',
  },
  handleWrap: {
    alignItems: 'center',
  },
  handleBar: {
    backgroundColor: Q.handle,
  },
  scroll: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    position: 'relative',
    backgroundColor: Q.iconBadgeBg,
    borderColor: Q.iconBadgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  modalTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: Q.title,
    textTransform: 'capitalize',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  statsText: {
    fontFamily: 'Parkinsans_400Regular',
    color: Q.stats,
    textTransform: 'capitalize',
  },
  searchShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: Q.searchBorder,
  },
  searchInput: {
    fontFamily: 'Parkinsans_400Regular',
    color: Q.title,
    paddingVertical: 0,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: Q.cardBorder,
  },
  iconWell: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderColor: Q.iconWellBorder,
  },
  catTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: Q.title,
    textTransform: 'capitalize',
  },
  catSub: {
    fontFamily: 'Parkinsans_400Regular',
    color: Q.body,
    textTransform: 'capitalize',
  },
});

