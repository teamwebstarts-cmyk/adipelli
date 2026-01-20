import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  Image,
  Modal,
  Dimensions,
  Alert,
} from 'react-native';
import {
  ChevronLeft,
  Gift,
  Ticket,
  Clock,
  CheckCircle,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';
import QRCode from 'react-native-qrcode-svg';

const { width } = Dimensions.get('window');

interface Coupon {
  _id: string;
  code: string;
  name: string;
  description?: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number;
  image?: string;
  qrCode?: string;
  startDate?: string;
  endDate?: string;
  minPurchaseAmount?: number;
  maxDiscountAmount?: number;
  status: string;
}

interface Redemption {
  _id: string;
  couponId: Coupon;
  status: 'scratched' | 'redeemed';
  scratchedAt?: string;
  redeemedAt?: string;
  discountApplied?: number;
}

const RewardsScreen = () => {
  const navigation = useNavigation();
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);
  const [myCoupons, setMyCoupons] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'available' | 'my'>('available');
  const [qrModal, setQrModal] = useState<{ visible: boolean; coupon: Coupon | null }>({
    visible: false,
    coupon: null,
  });

  useEffect(() => {
    fetchCoupons();
  }, []);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const { couponService } = await import('../../services/coupon');
      const available = await couponService.getAvailable();
      const my = await couponService.getMyCoupons();
      setAvailableCoupons(available as Coupon[]);
      setMyCoupons(my as Redemption[]);
    } catch (error) {
      console.error('Failed to fetch coupons:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleScratch = async (couponId: string) => {
    try {
      const { couponService } = await import('../../services/coupon');
      const result = await couponService.scratch(couponId);
      // Refresh to show scratched coupon in "My Coupons"
      await fetchCoupons();
      // Switch to "My Coupons" tab to show the newly scratched coupon
      setSelectedTab('my');
    } catch (error: any) {
      console.error('Failed to scratch coupon:', error);
      Alert.alert('Error', error.message || 'Failed to scratch coupon');
    }
  };

  const formatDiscount = (coupon: Coupon) => {
    if (coupon.type === 'percentage') {
      return `${coupon.value}% OFF`;
    } else if (coupon.type === 'fixed') {
      return `₹${coupon.value} OFF`;
    } else {
      return 'FREE SHIPPING';
    }
  };

  const ScratchCard = ({ coupon }: { coupon: Coupon }) => (
    <TouchableOpacity
      style={styles.scratchCard}
      onPress={() => handleScratch(coupon._id)}
      activeOpacity={0.9}
    >
      <View style={styles.cardGradient}>
        {coupon.image ? (
          <Image source={{ uri: coupon.image }} style={styles.cardImage} />
        ) : (
          <View style={styles.cardImagePlaceholder}>
            <Gift size={48} color="#9D6CFF" />
          </View>
        )}
        
        <View style={styles.scratchOverlay}>
          <Gift size={32} color="#FFFFFF" />
          <Text style={styles.scratchText}>Tap to Reveal</Text>
          <Text style={styles.scratchSubtext}>Scratch & Win!</Text>
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>{coupon.name}</Text>
          {coupon.description && (
            <Text style={styles.cardDescription} numberOfLines={2}>
              {coupon.description}
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const CouponCard = ({ redemption }: { redemption: Redemption }) => {
    const coupon = redemption.couponId;
    const isRedeemed = redemption.status === 'redeemed';

    return (
      <TouchableOpacity
        style={[styles.couponCard, isRedeemed && styles.couponCardRedeemed]}
        onPress={() => !isRedeemed && setQrModal({ visible: true, coupon })}
        activeOpacity={0.8}
      >
        <View style={styles.couponHeader}>
          <View style={styles.couponBadge}>
            <Text style={styles.couponBadgeText}>{formatDiscount(coupon)}</Text>
          </View>
          {isRedeemed && (
            <View style={styles.redeemedBadge}>
              <CheckCircle size={16} color="#10B981" />
              <Text style={styles.redeemedText}>Redeemed</Text>
            </View>
          )}
        </View>

        <Text style={styles.couponTitle}>{coupon.name}</Text>
        {coupon.description && (
          <Text style={styles.couponDescription} numberOfLines={2}>
            {coupon.description}
          </Text>
        )}

        <View style={styles.couponFooter}>
          <View style={styles.couponCode}>
            <Ticket size={16} color="#7C3AED" />
            <Text style={styles.couponCodeText}>{coupon.code}</Text>
          </View>
          {coupon.endDate && (
            <View style={styles.couponExpiry}>
              <Clock size={14} color="#9CA3AF" />
              <Text style={styles.couponExpiryText}>
                {new Date(coupon.endDate).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>

        {!isRedeemed && (
          <TouchableOpacity
            style={styles.showQrButton}
            onPress={() => setQrModal({ visible: true, coupon })}
          >
            <Text style={styles.showQrButtonText}>Show QR Code</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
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
          <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rewards</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'available' && styles.tabActive]}
          onPress={() => setSelectedTab('available')}
        >
          <Text
            style={[styles.tabText, selectedTab === 'available' && styles.tabTextActive]}
          >
            Available
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'my' && styles.tabActive]}
          onPress={() => setSelectedTab('my')}
        >
          <Text style={[styles.tabText, selectedTab === 'my' && styles.tabTextActive]}>
            My Coupons
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => {
            setRefreshing(true);
            fetchCoupons();
          }} />
        }
      >
        {selectedTab === 'available' ? (
          availableCoupons.length === 0 ? (
            <View style={styles.emptyState}>
              <Gift size={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No Rewards Available</Text>
              <Text style={styles.emptySubtitle}>
                Check back later for exciting offers!
              </Text>
            </View>
          ) : (
            <View style={styles.cardsGrid}>
              {availableCoupons.map((coupon) => (
                <ScratchCard key={coupon._id} coupon={coupon} />
              ))}
            </View>
          )
        ) : (
          myCoupons.length === 0 ? (
            <View style={styles.emptyState}>
              <Ticket size={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No Coupons Yet</Text>
              <Text style={styles.emptySubtitle}>
                Scratch available rewards to add them here!
              </Text>
            </View>
          ) : (
            <View style={styles.couponsList}>
              {myCoupons.map((redemption) => (
                <CouponCard key={redemption._id} redemption={redemption} />
              ))}
            </View>
          )
        )}
      </ScrollView>

      {/* QR Code Modal */}
      <Modal
        visible={qrModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModal({ visible: false, coupon: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.qrModal}>
            <Text style={styles.qrModalTitle}>Show this QR to Store Owner</Text>
            {qrModal.coupon && (
              <>
                <Text style={styles.qrModalCouponName}>{qrModal.coupon.name}</Text>
                <View style={styles.qrCodeContainer}>
                  <QRCode
                    value={qrModal.coupon.code}
                    size={200}
                    backgroundColor="white"
                    color="black"
                  />
                </View>
                <View style={styles.qrCodeInfo}>
                  <Text style={styles.qrCodeLabel}>Coupon Code</Text>
                  <Text style={styles.qrCodeValue}>{qrModal.coupon.code}</Text>
                </View>
                <Text style={styles.qrModalDiscount}>
                  {formatDiscount(qrModal.coupon)}
                </Text>
                {qrModal.coupon.minPurchaseAmount && (
                  <Text style={styles.qrModalCondition}>
                    Min. purchase: ₹{qrModal.coupon.minPurchaseAmount}
                  </Text>
                )}
              </>
            )}
            <TouchableOpacity
              style={styles.qrModalCloseButton}
              onPress={() => setQrModal({ visible: false, coupon: null })}
            >
              <Text style={styles.qrModalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default RewardsScreen;
