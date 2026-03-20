import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
  Modal,
  ScrollView,
  TextInput,
} from 'react-native';
import { ChevronLeft, Receipt, User, Calendar, DollarSign, Tag, Package, X, Ticket, Sparkles, Search, Mail, Phone, Scan } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';
import { couponService } from '../../services/coupon';

interface RedemptionItem {
  _id: string;
  uniqueCode: string;
  status: string;
  redeemedAt: string;
  orderAmount?: number;
  discountApplied?: number;
  userId: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
  } | null;
  couponId: {
    _id: string;
    name: string;
    description?: string;
    type: 'percentage' | 'fixed';
    value: number;
    minPurchaseAmount?: number;
    maxDiscountAmount?: number;
    products?: Array<{ _id: string; name: string; price: number }>;
  } | null;
  storeId?: {
    _id: string;
    name: string;
    address?: string;
  } | null;
}

const CouponRedemptionsScreen = () => {
  const navigation = useNavigation();
  const [redemptions, setRedemptions] = useState<RedemptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRedemption, setSelectedRedemption] = useState<RedemptionItem | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchRedemptions = useCallback(async () => {
    try {
      const data = await couponService.getMyRedemptions();
      setRedemptions(data || []);
    } catch (error) {
      console.error('Failed to fetch redemptions:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRedemptions();
  }, [fetchRedemptions]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRedemptions();
  }, [fetchRedemptions]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const maskPhone = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 4) return 'xxxx';
    const last4 = digits.slice(-4);
    return 'x'.repeat(digits.length - 4) + last4;
  };

  const maskEmail = (email: string) => {
    const at = email.indexOf('@');
    if (at === -1) return 'xxxxxx@...';
    const local = email.slice(0, at);
    const domain = email.slice(at);
    const visible = local.length <= 4 ? '' : local.slice(-4);
    const masked = 'x'.repeat(Math.max(0, local.length - 4)) + visible;
    return (masked || 'xxxx') + domain;
  };

  const getMaskedContact = (customer: RedemptionItem['userId']) => {
    if (!customer) return null;
    if (customer.email) return maskEmail(customer.email);
    if (customer.phone) return maskPhone(customer.phone);
    return null;
  };

  const openDetailModal = (redemption: RedemptionItem) => {
    setSelectedRedemption(redemption);
    setShowDetailModal(true);
  };

  const goToScanner = () => {
    (navigation as any).navigate('CouponScanner');
  };

  const searchLower = searchQuery.trim().toLowerCase();
  const filteredRedemptions = searchLower
    ? redemptions.filter((r) => {
        const name = r.couponId?.name?.toLowerCase() ?? '';
        const code = r.uniqueCode?.toLowerCase() ?? '';
        return name.includes(searchLower) || code.includes(searchLower);
      })
    : redemptions;

  const validRedemptions = filteredRedemptions.filter((r) => r.couponId && r.userId);

  const renderRedemptionItem = ({ item }: { item: RedemptionItem }) => {
    const coupon = item.couponId;
    const customer = item.userId;

    if (!coupon || !customer) return null;

    const infoRows = [
      { icon: User, text: customer.name },
      ...(getMaskedContact(customer) ? [{ icon: customer.email ? Mail : Phone, text: getMaskedContact(customer) }] : []),
      { icon: Calendar, text: formatDate(item.redeemedAt) },
      ...(item.orderAmount !== undefined ? [{ icon: DollarSign, text: `Order: ${formatCurrency(item.orderAmount)}` }] : []),
      ...(item.discountApplied !== undefined ? [{ icon: Tag, text: `Saved: ${formatCurrency(item.discountApplied)}`, isDiscount: true }] : []),
    ];

    return (
      <TouchableOpacity
        style={styles.redemptionCard}
        onPress={() => openDetailModal(item)}
        activeOpacity={0.85}
      >
        <LinearGradient
          colors={['#15803d', '#166534', '#14532d']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardHeaderGradient}
        >
          <View style={styles.cardHeader}>
            <View style={styles.couponInfo}>
              <View style={styles.couponHeaderRow}>
                <Ticket size={18} color="#FFFFFF" strokeWidth={2.5} />
                <Text style={styles.couponName} numberOfLines={1}>{coupon.name}</Text>
              </View>
              <View style={styles.discountBadge}>
                <Sparkles size={12} color="#FFFFFF" />
                <Text style={styles.discountText}>
                  {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `$${coupon.value} OFF`}
                </Text>
              </View>
            </View>
            <View style={styles.uniqueCodeContainer}>
              <Text style={styles.uniqueCode}>{item.uniqueCode}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.cardBody}>
          {infoRows.map((row, idx) => {
            const IconComponent = row.icon;
            return (
            <View
              key={idx}
              style={[styles.infoRow, idx === infoRows.length - 1 && styles.infoRowLast]}
            >
              <View style={[styles.infoIconContainer, row.isDiscount && styles.discountIconContainer]}>
                <IconComponent size={15} color="#166534" strokeWidth={2.5} />
              </View>
              <Text
                style={[styles.infoText, row.isDiscount && styles.discountApplied]}
                numberOfLines={1}
              >
                {row.text}
              </Text>
            </View>
            );
          })}
        </View>
      </TouchableOpacity>
    );
  };

  const renderSearchEmptyState = () => (
    <View style={styles.searchEmptyState}>
      <View style={styles.searchEmptyIcon}>
        <Search size={36} color="#94A3B8" strokeWidth={2} />
      </View>
      <Text style={styles.searchEmptyTitle}>No matches found</Text>
      <Text style={styles.searchEmptySubtitle}>
        No redemptions match "{searchQuery.trim()}". Try a different coupon name or code.
      </Text>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyStateBg} pointerEvents="none">
        <View style={styles.emptyStateCircle1} />
        <View style={styles.emptyStateCircle2} />
        <View style={styles.emptyStateCircle3} />
      </View>

      <View style={styles.emptyIconContainer}>
        <LinearGradient
          colors={['#15803d', '#166534', '#14532d']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.emptyIconGradient}
        >
          <View style={styles.emptyIconInner}>
            <Receipt color="#FFFFFF" size={44} strokeWidth={2.5} />
          </View>
        </LinearGradient>
      </View>

      <Text style={styles.emptyTitle}>No Redemptions Yet</Text>
      <Text style={styles.emptySubtitle}>
        Coupons redeemed by your customers will appear here. Scan a coupon to get started.
      </Text>

      <TouchableOpacity
        style={styles.emptyCta}
        onPress={goToScanner}
        activeOpacity={0.85}
      >
        <Scan size={20} color="#FFFFFF" strokeWidth={2.5} />
        <Text style={styles.emptyCtaText}>Scan Coupon</Text>
      </TouchableOpacity>
    </View>
  );

  const renderDetailModal = () => {
    if (!selectedRedemption) return null;

    const coupon = selectedRedemption.couponId;
    const customer = selectedRedemption.userId;

    if (!coupon || !customer) return null;

    const transactionRows = [
      { label: 'Code', value: selectedRedemption.uniqueCode },
      { label: 'Redeemed', value: formatDate(selectedRedemption.redeemedAt) },
      ...(selectedRedemption.orderAmount !== undefined
        ? [{ label: 'Order Amount', value: formatCurrency(selectedRedemption.orderAmount) }]
        : []),
      ...(selectedRedemption.discountApplied !== undefined
        ? [{ label: 'Discount Applied', value: `-${formatCurrency(selectedRedemption.discountApplied)}`, isDiscount: true }]
        : []),
    ];

    return (
      <Modal
        visible={showDetailModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowDetailModal(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
            style={styles.detailModal}
          >
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Redemption Details</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowDetailModal(false)}
              >
                <X size={22} color="#475569" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Coupon</Text>
                <Text style={styles.detailCouponName}>{coupon.name}</Text>
                {coupon.description && (
                  <Text style={styles.detailDescription}>{coupon.description}</Text>
                )}
                <View style={styles.detailDiscountBadge}>
                  <Text style={styles.detailDiscountText}>
                    {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `$${coupon.value} OFF`}
                  </Text>
                </View>
                {coupon.minPurchaseAmount && (
                  <Text style={styles.detailMeta}>
                    Min. Purchase: {formatCurrency(coupon.minPurchaseAmount)}
                  </Text>
                )}
                {coupon.maxDiscountAmount && (
                  <Text style={styles.detailMeta}>
                    Max. Discount: {formatCurrency(coupon.maxDiscountAmount)}
                  </Text>
                )}
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Customer</Text>
                <Text style={styles.customerName}>{customer.name}</Text>
                {customer.email && (
                  <Text style={styles.customerEmail}>{maskEmail(customer.email)}</Text>
                )}
                {!customer.email && customer.phone && (
                  <Text style={styles.customerPhone}>{maskPhone(customer.phone)}</Text>
                )}
              </View>

              {coupon.products && coupon.products.length > 0 && (
                <View style={styles.detailSection}>
                  <Text style={styles.sectionTitle}>Applicable Products</Text>
                  {coupon.products.map((product) => (
                    <View key={product._id} style={styles.productItem}>
                      <Package size={16} color="#64748B" strokeWidth={2} />
                      <Text style={styles.productName}>{product.name}</Text>
                      <Text style={styles.productPrice}>{formatCurrency(product.price)}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={[styles.detailSection, styles.detailSectionLast]}>
                <Text style={styles.sectionTitle}>Transaction</Text>
                {transactionRows.map((row, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.transactionRow,
                      idx === transactionRows.length - 1 && styles.transactionRowLast,
                    ]}
                  >
                    <Text style={styles.transactionLabel}>{row.label}:</Text>
                    <Text
                      style={[
                        styles.transactionValue,
                        row.isDiscount && styles.discountValue,
                      ]}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* Header */}
      <View style={styles.header}>
        <LinearGradient
          colors={['#15803d', '#166534', '#14532d']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        />
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -60, right: -40, width: 180, height: 180 }]} />
          <View style={[styles.headerCircle, { top: 80, left: -50, width: 140, height: 140 }]} />
          <View style={[styles.headerCircle, { bottom: -30, right: 60, width: 100, height: 100 }]} />
        </View>
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerTextBlock}>
            <Text style={styles.headerTitle}>Coupon Redemptions</Text>
            <Text style={styles.headerSubtitle}>Track your redeemed coupons</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      {/* Search bar */}
      {!loading && (
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Search size={20} color="#94A3B8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by coupon name or code..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
          </View>
        </View>
      )}

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#166534" style={styles.loadingSpinner} />
          <Text style={styles.loadingText}>Loading redemptions</Text>
          <Text style={styles.loadingSubtext}>Fetching your coupon history...</Text>
        </View>
      ) : (
        <FlatList
          data={validRedemptions}
          renderItem={renderRedemptionItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[
            styles.listContent,
            validRedemptions.length === 0 && { flexGrow: 1 },
          ]}
          ListEmptyComponent={searchLower ? renderSearchEmptyState : renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#166534']}
              tintColor="#166534"
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {renderDetailModal()}
    </View>
  );
};

export default CouponRedemptionsScreen;
