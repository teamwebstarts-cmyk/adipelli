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
} from 'react-native';
import { ChevronLeft, Receipt, User, Calendar, DollarSign, Tag, Package, X } from 'lucide-react-native';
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
    return `₹${amount.toFixed(2)}`;
  };

  const openDetailModal = (redemption: RedemptionItem) => {
    setSelectedRedemption(redemption);
    setShowDetailModal(true);
  };

  const renderRedemptionItem = ({ item }: { item: RedemptionItem }) => {
    const coupon = item.couponId;
    const customer = item.userId;

    if (!coupon || !customer) return null;

    return (
      <TouchableOpacity 
        style={styles.redemptionCard}
        onPress={() => openDetailModal(item)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.couponInfo}>
            <Text style={styles.couponName}>{coupon.name}</Text>
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>
                {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`}
              </Text>
            </View>
          </View>
          <Text style={styles.uniqueCode}>{item.uniqueCode}</Text>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <User size={16} color="#6B7280" />
            <Text style={styles.infoText}>{customer.name}</Text>
          </View>
          <View style={styles.infoRow}>
            <Calendar size={16} color="#6B7280" />
            <Text style={styles.infoText}>{formatDate(item.redeemedAt)}</Text>
          </View>
          {item.orderAmount !== undefined && (
            <View style={styles.infoRow}>
              <DollarSign size={16} color="#6B7280" />
              <Text style={styles.infoText}>Order: {formatCurrency(item.orderAmount)}</Text>
            </View>
          )}
          {item.discountApplied !== undefined && (
            <View style={styles.infoRow}>
              <Tag size={16} color="#10B981" />
              <Text style={[styles.infoText, styles.discountApplied]}>
                Discount: -{formatCurrency(item.discountApplied)}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Receipt size={64} color="#9CA3AF" />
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
                    {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`}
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
                <Text style={styles.customerEmail}>{customer.email}</Text>
                {customer.phone && (
                  <Text style={styles.customerPhone}>{customer.phone}</Text>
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
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Coupon Redemptions</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={styles.loadingText}>Loading redemptions...</Text>
        </View>
      ) : (
        <FlatList
          data={redemptions}
          renderItem={renderRedemptionItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={renderEmptyState}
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
