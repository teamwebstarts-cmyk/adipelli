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
  StyleSheet,
  TextInput,
} from 'react-native';
import { ChevronLeft, Receipt, User, Calendar, DollarSign, Tag, Package, X, Ticket, Sparkles, Search, Mail, Phone } from 'lucide-react-native';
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

  const searchLower = searchQuery.trim().toLowerCase();
  const filteredRedemptions = searchLower
    ? redemptions.filter((r) => {
        const name = r.couponId?.name?.toLowerCase() ?? '';
        const code = r.uniqueCode?.toLowerCase() ?? '';
        return name.includes(searchLower) || code.includes(searchLower);
      })
    : redemptions;

  const renderRedemptionItem = ({ item }: { item: RedemptionItem }) => {
    const coupon = item.couponId;
    const customer = item.userId;

    if (!coupon || !customer) return null;

    return (
      <TouchableOpacity 
        style={styles.redemptionCard}
        onPress={() => openDetailModal(item)}
        activeOpacity={0.8}
      >
        {/* Card Header with Gradient */}
        <LinearGradient
          colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardHeaderGradient}
        >
          <View style={styles.cardHeader}>
            <View style={styles.couponInfo}>
              <View style={styles.couponHeaderRow}>
                <Ticket size={16} color="#FFFFFF" strokeWidth={2} />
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
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <User size={14} color="#7C3AED" />
            </View>
            <Text style={styles.infoText} numberOfLines={1}>{customer.name}</Text>
          </View>
          {getMaskedContact(customer) && (
            <View style={styles.infoRow}>
              <View style={styles.infoIconContainer}>
                {customer.email ? <Mail size={14} color="#7C3AED" /> : <Phone size={14} color="#7C3AED" />}
              </View>
              <Text style={styles.infoText} numberOfLines={1}>{getMaskedContact(customer)}</Text>
            </View>
          )}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <Calendar size={14} color="#7C3AED" />
            </View>
            <Text style={styles.infoText}>{formatDate(item.redeemedAt)}</Text>
          </View>
          {item.orderAmount !== undefined && (
            <View style={styles.infoRow}>
              <View style={styles.infoIconContainer}>
                <DollarSign size={14} color="#7C3AED" />
              </View>
              <Text style={styles.infoText}>Order: {formatCurrency(item.orderAmount)}</Text>
            </View>
          )}
          {item.discountApplied !== undefined && (
            <View style={styles.infoRow}>
              <View style={[styles.infoIconContainer, styles.discountIconContainer]}>
                <Tag size={14} color="#10B981" />
              </View>
              <Text style={[styles.infoText, styles.discountApplied]}>
                Saved: {formatCurrency(item.discountApplied)}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderSearchEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>No matches</Text>
      <Text style={styles.emptySubtitle}>
        No redemptions match "{searchQuery.trim()}". Try another name or code.
      </Text>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      {/* Decorative Background Circles */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={{
          position: 'absolute',
          width: 200,
          height: 200,
          borderRadius: 100,
          backgroundColor: 'rgba(124, 58, 237, 0.05)',
          top: -50,
          right: -50,
        }} />
        <View style={{
          position: 'absolute',
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: 'rgba(124, 58, 237, 0.03)',
          bottom: -30,
          left: -30,
        }} />
      </View>

      {/* Icon Container with Gradient */}
      <View style={styles.emptyIconContainer}>
        <LinearGradient
          colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.emptyIconGradient}
        >
          <View style={styles.emptyIconInner}>
            <Receipt color="#FFFFFF" size={56} strokeWidth={2.5} />
          </View>
        </LinearGradient>
      </View>

      <Text style={styles.emptyTitle}>No Redemptions Yet</Text>
      <Text style={styles.emptySubtitle}>
        Coupons you redeem from customers will appear here
      </Text>
    </View>
  );

  const renderDetailModal = () => {
    if (!selectedRedemption) return null;
    
    const coupon = selectedRedemption.couponId;
    const customer = selectedRedemption.userId;
    
    if (!coupon || !customer) return null;

    return (
      <Modal
        visible={showDetailModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Redemption Details</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setShowDetailModal(false)}
              >
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalContent}>
              {/* Coupon Info */}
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

              {/* Customer Info */}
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

              {/* Applicable Products */}
              {coupon.products && coupon.products.length > 0 && (
                <View style={styles.detailSection}>
                  <Text style={styles.sectionTitle}>Applicable Products</Text>
                  {coupon.products.map((product) => (
                    <View key={product._id} style={styles.productItem}>
                      <Package size={14} color="#6B7280" />
                      <Text style={styles.productName}>{product.name}</Text>
                      <Text style={styles.productPrice}>{formatCurrency(product.price)}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Transaction Details */}
              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Transaction</Text>
                <View style={styles.transactionRow}>
                  <Text style={styles.transactionLabel}>Code:</Text>
                  <Text style={styles.transactionValue}>{selectedRedemption.uniqueCode}</Text>
                </View>
                <View style={styles.transactionRow}>
                  <Text style={styles.transactionLabel}>Redeemed:</Text>
                  <Text style={styles.transactionValue}>
                    {formatDate(selectedRedemption.redeemedAt)}
                  </Text>
                </View>
                {selectedRedemption.orderAmount !== undefined && (
                  <View style={styles.transactionRow}>
                    <Text style={styles.transactionLabel}>Order Amount:</Text>
                    <Text style={styles.transactionValue}>
                      {formatCurrency(selectedRedemption.orderAmount)}
                    </Text>
                  </View>
                )}
                {selectedRedemption.discountApplied !== undefined && (
                  <View style={styles.transactionRow}>
                    <Text style={styles.transactionLabel}>Discount Applied:</Text>
                    <Text style={[styles.transactionValue, styles.discountValue]}>
                      -{formatCurrency(selectedRedemption.discountApplied)}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header */}
      <View style={styles.header}>
        {/* Decorative Pattern Circles */}
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Coupon Redemptions</Text>
          <View style={styles.headerRight} />
        </View>
      </View>

      {/* Search bar */}
      {!loading && (
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Search size={20} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by coupon name or code..."
              placeholderTextColor="#9CA3AF"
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
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={styles.loadingText}>Loading redemptions...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRedemptions}
          renderItem={renderRedemptionItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={searchLower ? renderSearchEmptyState : renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#7C3AED']}
              tintColor="#7C3AED"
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
