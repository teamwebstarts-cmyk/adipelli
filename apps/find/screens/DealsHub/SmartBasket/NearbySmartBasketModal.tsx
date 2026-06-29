/**
 * NearbySmartBasketModal — Screen C of the Smart Basket flow.
 *
 * Triggered from Screen A (Hand-picked) or Screen B (Best Price) when the user
 * taps a "Show nearby" button. Presents a modal sheet with a list of nearby
 * stores' smart-basket offers and their best-price per item, so the user can
 * quickly see what's cheaper around them before committing to a basket.
 *
 * Source of truth for visuals: Fyngo `DealsModal` placeholder is a no-op, so
 * the design is extrapolated from the Fyngo `SmartBasketBestPrice` screen,
 * shrunk into a single bottom sheet with a header. Tokens, fonts, and
 * spacing come from the existing `smartBasketAssets.ts`.
 *
 * Behavior:
 *   - Loads `/deals-hub/smart-basket/nearby` via `dealsHubService`.
 *   - Shows `SmartBasketHandPickedSkeleton` while loading.
 *   - Falls back to `FyngoEmptyState` when there is nothing nearby.
 *   - Calls `onOpenStore(storeId)` when the user taps a store row.
 *   - Calls `onClose()` when the user dismisses the sheet.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getStorePlaceholder, getProductPlaceholder } from '../../../utils/fallbackImages';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronDown,
  MapPin,
  Navigation2,
  Package,
  X,
} from 'lucide-react-native';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';

import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_COLORS } from '../../../theme/figmaTheme';
import { FIGMA_FONT } from '../../../theme/fonts';
import { FyngoEmptyState } from '../../../components/common/FyngoEmptyState';
import { resolveImageUrl } from '../../../services/utils';
import { dealsHubService } from '../../../services';
import { FyngoShimmerBone } from '../../../components/skeleton/FyngoShimmer';

import {
  SMART_BASKET_CARD_SHADOW,
  SMART_BASKET_COPY,
  SMART_BASKET_LAYOUT,
  formatMoney,
} from './smartBasketAssets';

const HANDLE_HEIGHT = 5;
const HANDLE_WIDTH = 44;
const NEARBY_RADIUS_KM = 5;

const imageFill = { width: '100%' as const, height: '100%' as const };

type NearbyOffer = {
  storeId: string;
  storeName: string;
  storeImage?: string;
  storeCategory?: string;
  distanceKm?: number;
  items: Array<{
    productId: string;
    productName: string;
    productImage?: string;
    bestPrice: number;
    savingsVsAverage?: number;
  }>;
};

type Props = {
  visible: boolean;
  lat?: number;
  lng?: number;
  addedItems?: IDealCard[];
  onClose: () => void;
  onOpenStore?: (storeId: string) => void;
  /**
   * When the user taps a product, navigate to its store with that item pinned.
   * Optional — if not provided, the product tap is a no-op.
   */
  onOpenProduct?: (productId: string, storeId: string) => void;
};

export function NearbySmartBasketModal({
  visible,
  lat,
  lng,
  addedItems = [],
  onClose,
  onOpenStore,
  onOpenProduct,
}: Props) {
  const insets = useSafeAreaInsets();
  const { u, screenWidth } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const L = SMART_BASKET_LAYOUT;

  const [loading, setLoading] = useState(false);
  const [offers, setOffers] = useState<NearbyOffer[]>([]);

  const load = useCallback(async () => {
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      setOffers([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const response: any = await dealsHubService.getNearbySmartBasket({
        lat,
        lng,
        radiusKm: NEARBY_RADIUS_KM,
        excludeProductIds: addedItems.map((item) => String(item.productId)),
      });
      const list: NearbyOffer[] = (response?.offers || response?.stores || [])
        .map((entry: any) => ({
          storeId: String(entry.storeId ?? entry.id ?? ''),
          storeName: entry.storeName ?? entry.name ?? 'Nearby store',
          storeImage: entry.storeImage ?? entry.image ?? entry.logo,
          storeCategory: entry.storeCategory ?? entry.category,
          distanceKm: typeof entry.distanceKm === 'number' ? entry.distanceKm : undefined,
          items: (entry.items || entry.products || []).map((it: any) => ({
            productId: String(it.productId ?? it.id ?? ''),
            productName: it.productName ?? it.name ?? 'Item',
            productImage: it.productImage ?? it.image,
            bestPrice: Number(it.bestPrice ?? it.price ?? 0),
            savingsVsAverage:
              typeof it.savingsVsAverage === 'number' ? it.savingsVsAverage : undefined,
          })),
        }))
        .filter((entry: NearbyOffer) => entry.storeId);
      setOffers(list);
    } catch (error) {
      console.warn('[DealsHub] nearby smart basket error:', error);
      setOffers([]);
    } finally {
      setLoading(false);
    }
  }, [lat, lng, addedItems]);

  useEffect(() => {
    if (visible) void load();
  }, [visible, load]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        backdrop: {
          flex: 1,
          backgroundColor: 'rgba(15, 23, 42, 0.55)',
        },
        sheet: {
          marginTop: 'auto',
          backgroundColor: '#FFFFFF',
          borderTopLeftRadius: u(L.cartSummaryRadius),
          borderTopRightRadius: u(L.cartSummaryRadius),
          paddingTop: u(8),
          paddingBottom: insets.bottom + u(20),
          maxHeight: '85%',
        },
        handle: {
          alignSelf: 'center',
          width: u(HANDLE_WIDTH),
          height: u(HANDLE_HEIGHT),
          borderRadius: u(HANDLE_HEIGHT / 2),
          backgroundColor: '#E2E8F0',
          marginBottom: u(10),
        },
        header: {
          paddingHorizontal: u(L.contentPadX),
          paddingBottom: u(14),
        },
        titleRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(20),
          lineHeight: u(28),
          color: '#101010',
        },
        closeButton: {
          width: u(34),
          height: u(34),
          borderRadius: u(17),
          backgroundColor: '#F1F5F9',
          alignItems: 'center',
          justifyContent: 'center',
        },
        sub: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(13),
          lineHeight: u(20),
          color: '#475569',
          marginTop: u(6),
          marginBottom: u(12),
        },
        gradientCta: {
          marginTop: u(2),
          borderRadius: u(16),
          padding: u(14),
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(10),
        },
        ctaIcon: {
          width: u(36),
          height: u(36),
          borderRadius: u(18),
          backgroundColor: 'rgba(255,255,255,0.2)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        ctaTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#FFFFFF',
          lineHeight: u(20),
        },
        ctaSub: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(12),
          color: 'rgba(255,255,255,0.85)',
          marginTop: u(2),
        },
        list: {
          paddingHorizontal: u(L.contentPadX),
          paddingTop: u(8),
        },
        storeCard: {
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: L.cardBorder,
          borderRadius: u(L.cardRadius),
          padding: u(14),
          marginBottom: u(12),
          ...SMART_BASKET_CARD_SHADOW,
        },
        storeHeader: {
          flexDirection: 'row',
          alignItems: 'center',
        },
        storeThumb: {
          width: u(46),
          height: u(46),
          borderRadius: u(12),
          backgroundColor: '#FFF5EE',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        storeThumbImg: { width: '100%', height: '100%' },
        storeName: {
          flex: 1,
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#101010',
          marginLeft: u(10),
        },
        distanceChip: {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#FFF5EE',
          borderRadius: u(999),
          paddingHorizontal: u(8),
          paddingVertical: u(4),
          marginLeft: u(8),
        },
        distanceText: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(11),
          color: '#fe5200',
          marginLeft: u(3),
        },
        divider: {
          height: StyleSheet.hairlineWidth,
          backgroundColor: L.dividerColor,
          marginVertical: u(10),
        },
        itemRow: {
          flexDirection: 'row',
          alignItems: 'center',
        },
        itemImgWrap: {
          width: u(48),
          height: u(48),
          borderRadius: u(8),
          backgroundColor: '#F8FAFC',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        },
        itemImg: { width: '100%', height: '100%' },
        itemInfo: {
          flex: 1,
          marginLeft: u(10),
          minWidth: 0,
        },
        itemName: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(13),
          lineHeight: u(18),
          color: '#101010',
        },
        itemMeta: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(11),
          lineHeight: u(15),
          color: '#64748B',
          marginTop: u(2),
        },
        priceColumn: {
          alignItems: 'flex-end',
          marginLeft: u(8),
        },
        price: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(14),
          color: '#fe5200',
        },
        savings: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(11),
          color: '#16A34A',
          marginTop: u(2),
        },
        empty: {
          paddingHorizontal: u(L.contentPadX),
          paddingVertical: u(40),
        },
        skeletonRow: {
          flexDirection: 'row',
          alignItems: 'center',
          padding: u(14),
          borderRadius: u(L.skeleton.cartRowRadius),
          borderWidth: 1,
          borderColor: L.skeleton.cartRowBorder,
          marginBottom: u(10),
        },
      }),
    [u, L, insets.bottom]
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close nearby smart basket">
        <Pressable style={[styles.sheet, { width: screenWidth }]} onPress={() => undefined}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text style={styles.title} accessibilityRole="header">
                Nearby Smart Basket
              </Text>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeButton}
                accessibilityLabel="Close"
                hitSlop={8}
              >
                <X size={18} color="#0F172A" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.sub}>
              Best deals within {NEARBY_RADIUS_KM}km, ranked by total savings across your basket.
            </Text>
            <LinearGradient
              colors={['#fe5200', '#FF8A3D']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientCta}
            >
              <View style={styles.ctaIcon}>
                <Navigation2 size={18} color="#FFFFFF" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ctaTitle}>
                  {loading ? 'Finding best baskets…' : `${offers.length} stores near you`}
                </Text>
                <Text style={styles.ctaSub}>
                  Tap a store to see the full basket savings.
                </Text>
              </View>
              {loading ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
            </LinearGradient>
          </View>

          <ScrollView
            style={styles.list}
            contentContainerStyle={{ paddingBottom: insets.bottom + u(16) }}
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <ModalSkeletonList u={u} styles={styles} />
            ) : offers.length === 0 ? (
              <View style={styles.empty}>
                <FyngoEmptyState
                  u={u}
                  title="Nothing nearby yet"
                  description="We couldn't find any smart-basket stores within 5 km of you. Try widening your search area."
                />
              </View>
            ) : (
              offers.map((offer) => (
                <StoreRow
                  key={offer.storeId}
                  u={u}
                  styles={styles}
                  offer={offer}
                  onOpenStore={onOpenStore}
                  onOpenProduct={onOpenProduct}
                />
              ))
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

type StoreRowProps = {
  u: (n: number) => number;
  styles: ReturnType<typeof StyleSheet.create>;
  offer: NearbyOffer;
  onOpenStore?: (storeId: string) => void;
  onOpenProduct?: (productId: string, storeId: string) => void;
};

function BasketItemRow({
  item,
  offer,
  onOpenProduct,
  styles,
  u,
}: {
  item: any;
  offer: any;
  onOpenProduct?: (productId: string, storeId: string) => void;
  styles: any;
  u: (n: number) => number;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolved = item.productImage ? resolveImageUrl(item.productImage) : null;
  const fallbackId = String(item.productId ?? item.productName ?? '');
  const placeholder = getProductPlaceholder(fallbackId);

  return (
    <Pressable
      onPress={() => onOpenProduct?.(item.productId, offer.storeId)}
      accessibilityRole="button"
      accessibilityLabel={`${item.productName} at ${formatMoney(item.bestPrice)}`}
      style={[styles.itemRow, { marginBottom: u(10) }]}
    >
      <View style={styles.itemImgWrap}>
        {resolved && !imgFailed ? (
          <Image
            source={{ uri: resolved }}
            style={imageFill}
            resizeMode="cover"
            onError={() => setImgFailed(true)}
            accessibilityLabel={item.productName}
          />
        ) : (
          <Image
            source={placeholder}
            style={imageFill}
            resizeMode="cover"
          />
        )}
      </View>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName} numberOfLines={1}>
          {item.productName}
        </Text>
        <Text style={styles.itemMeta} numberOfLines={1}>
          {offer.storeName}
        </Text>
      </View>
      <View style={styles.priceColumn}>
        <Text style={styles.price}>{formatMoney(item.bestPrice)}</Text>
        {typeof item.savingsVsAverage === 'number' && item.savingsVsAverage > 0 ? (
          <Text style={styles.savings}>−${item.savingsVsAverage.toFixed(2)}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function StoreRow({ u, styles, offer, onOpenStore, onOpenProduct }: StoreRowProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const handleStorePress = useCallback(() => {
    onOpenStore?.(offer.storeId);
  }, [onOpenStore, offer.storeId]);

  return (
    <Pressable
      onPress={handleStorePress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${offer.storeName}`}
      style={styles.storeCard}
    >
      <View style={styles.storeHeader}>
        <View style={styles.storeThumb}>
          {offer.storeImage && !imgFailed ? (
            <Image
              source={{ uri: resolveImageUrl(offer.storeImage) }}
              style={imageFill}
              resizeMode="cover"
              onError={() => setImgFailed(true)}
              accessibilityLabel={offer.storeName}
            />
          ) : (
            <Image
              source={getStorePlaceholder(offer.storeId ?? offer.storeName)}
              style={imageFill}
              resizeMode="cover"
            />
          )}
        </View>
        <Text style={styles.storeName} numberOfLines={1}>
          {offer.storeName}
        </Text>
        {typeof offer.distanceKm === 'number' ? (
          <View style={styles.distanceChip}>
            <MapPin size={11} color="#fe5200" strokeWidth={2.2} />
            <Text style={styles.distanceText}>{offer.distanceKm.toFixed(1)}km</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.divider} />

      {offer.items.slice(0, 3).map((item, index) => (
        <BasketItemRow
          key={`${item.productId}-${index}`}
          item={item}
          offer={offer}
          onOpenProduct={onOpenProduct}
          styles={styles}
          u={u}
        />
      ))}

      {offer.items.length > 3 ? (
        <Pressable
          onPress={handleStorePress}
          accessibilityRole="button"
          accessibilityLabel="See all items"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: u(6),
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(12),
              color: '#fe5200',
            }}
          >
            +{offer.items.length - 3} more
          </Text>
          <ChevronDown size={14} color="#fe5200" strokeWidth={2} style={{ marginLeft: 2 }} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

function ModalSkeletonList({
  u,
  styles,
}: {
  u: (n: number) => number;
  styles: ReturnType<typeof StyleSheet.create>;
}) {
  return (
    <>
      {Array.from({ length: 3 }).map((_, i) => (
        <View key={i} style={styles.skeletonRow}>
          <FyngoShimmerBone
            width={u(L_ICON.size)}
            height={u(L_ICON.size)}
            borderRadius={u(12)}
          />
          <View style={{ marginLeft: u(10), flex: 1 }}>
            <FyngoShimmerBone width={'60%'} height={u(14)} borderRadius={u(6)} />
            <FyngoShimmerBone
              width={'40%'}
              height={u(11)}
              borderRadius={u(5)}
              style={{ marginTop: u(8) }}
            />
            <FyngoShimmerBone
              width={'30%'}
              height={u(11)}
              borderRadius={u(5)}
              style={{ marginTop: u(6) }}
            />
          </View>
          <FyngoShimmerBone width={u(54)} height={u(18)} borderRadius={u(6)} />
        </View>
      ))}
    </>
  );
}

const L_ICON = { size: 46 };
