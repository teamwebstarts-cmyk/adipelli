import React, { useState, useEffect, useRef } from 'react';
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
  Platform,
  Animated,
  DeviceEventEmitter,
  ActivityIndicator,
} from 'react-native';
import {
  ArrowLeft,
  Gift,
  Ticket,
  Clock,
  CheckCircle,
  Sparkles,
  Star,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';
import Barcode from 'react-native-barcode-svg';
import type { ICoupon } from '@adipeli/shared-types/src/coupon';
import type { ICouponRedemption } from '@adipeli/shared-types/src/couponRedemption';
import { Header } from '../../components/Header';
import { Coffee, ChevronRight as ChevronRightIcon } from 'lucide-react-native';
import { type IStreakRecord } from '@adipeli/shared-types/src/streakRecord';

const { width } = Dimensions.get('window');

interface PopulatedRedemption extends Omit<ICouponRedemption, 'couponId'> {
  couponId: ICoupon | null;
}

const RewardsScreen = () => {
  const navigation = useNavigation();
  const [availableCoupons, setAvailableCoupons] = useState<ICoupon[]>([]);
  const [myCoupons, setMyCoupons] = useState<PopulatedRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'available' | 'my'>('available');
  const [myCouponsSubTab, setMyCouponsSubTab] = useState<'active' | 'redeemed' | 'expired'>('active');
  const [isCustomerOnly, setIsCustomerOnly] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [qrModal, setQrModal] = useState<{ visible: boolean; redemption: PopulatedRedemption | null }>({
    visible: false,
    redemption: null,
  });
  const [streakData, setStreakData] = useState<IStreakRecord | null>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isCouponExpired = (coupon: ICoupon | null) => {
    if (!coupon?.endDate) return false;
    const end = new Date(coupon.endDate);
    end.setHours(0, 0, 0, 0);
    return end < today;
  };

  const filteredMyCoupons = (() => {
    if (selectedTab !== 'my') return [];
    const isActive = (r: PopulatedRedemption) => {
      const notRedeemed = r.status !== 'redeemed' && r.status !== 'expired';
      return notRedeemed && !isCouponExpired(r.couponId);
    };
    if (myCouponsSubTab === 'active') return myCoupons.filter(isActive);
    if (myCouponsSubTab === 'redeemed') return myCoupons.filter((r) => r.status === 'redeemed');
    return myCoupons.filter(
      (r) => r.status === 'expired' || (r.status !== 'redeemed' && isCouponExpired(r.couponId))
    );
  })();

  useEffect(() => {
    fetchCoupons();
    // Fetch streak data
    (async () => {
      try {
        const { streakService } = await import('../../services/streak');
        const data = await streakService.getStatus();
        const active = data.records.find((r: any) => r.status === 'active' && r.currentStreak > 0)
          || data.records.find((r: any) => r.status === 'completed');
        setStreakData(active || null);
      } catch (_) { /* streak is optional */ }
    })();
  }, []);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('streak_updated', async () => {
      try {
        const { streakService } = await import('../../services/streak');
        const data = await streakService.getStatus();
        const active = data.records.find((r: any) => r.status === 'active' && r.currentStreak > 0)
          || data.records.find((r: any) => r.status === 'completed');
        setStreakData(active || null);
      } catch (_) {}
    });
    return () => sub.remove();
  }, []);

  // Auto-switch to "My Coupons" tab if user is not a customer
  useEffect(() => {
    if (isCustomerOnly && selectedTab === 'available') {
      setSelectedTab('my');
    }
  }, [isCustomerOnly, selectedTab]);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      setIsCustomerOnly(false);
      setErrorMessage(null);
      const { couponService } = await import('../../services/coupon');

      // Fetch both available and my coupons in parallel
      const [availableResult, myCouponsResult] = await Promise.allSettled([
        couponService.getAvailable(),
        couponService.getMyCoupons()
      ]);

      // Handle Available Coupons Result
      if (availableResult.status === 'fulfilled') {
        setAvailableCoupons(availableResult.value);
      // Emit event to update bottom bar count
      DeviceEventEmitter.emit('rewards_updated');
      } else {
        const error = availableResult.reason;
        if (error?.response?.status === 403) {
          const errorMsg = error?.response?.data?.message || 'Only customers can view available coupons';
          setIsCustomerOnly(true);
          setAvailableCoupons([]);
          setErrorMessage(errorMsg);
          Alert.alert('Access Restricted', errorMsg);
        } else {
          setAvailableCoupons([]);
          const errorMsg = error?.response?.data?.message || error?.message || 'Failed to fetch available coupons';
          setErrorMessage(errorMsg);
          console.warn('Failed to fetch available coupons:', errorMsg);
        }
      }

      // Handle My Coupons Result
      if (myCouponsResult.status === 'fulfilled') {
        const validRedemptions = (myCouponsResult.value as any[]).filter(
          (redemption) => redemption.couponId !== null
        ) as PopulatedRedemption[];
        setMyCoupons(validRedemptions);
      } else {
        const error = myCouponsResult.reason;
        if (error?.response?.status === 403) {
          const errorMsg = error?.response?.data?.message || 'Only customers can view their coupons';
          setMyCoupons([]);
          if (!errorMessage) { // Only show if not already shown
            setErrorMessage(errorMsg);
            Alert.alert('Access Restricted', errorMsg);
          }
        } else {
          setMyCoupons([]);
          const errorMsg = error?.response?.data?.message || error?.message || 'Failed to fetch my coupons';
          if (!errorMessage) setErrorMessage(errorMsg);
          console.warn('Failed to fetch my coupons:', errorMsg);
        }
      }

    } catch (error) {
      console.warn('Failed to fetch coupons:', error);
      setAvailableCoupons([]);
      setMyCoupons([]);
      setErrorMessage('An unexpected error occurred while fetching coupons');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleScratch = async (couponId: string) => {
    try {
      const { couponService } = await import('../../services/coupon');

      // Optimistic update: Find the coupon in available list
      const scratchedCoupon = availableCoupons.find(c => c._id === couponId);

      if (scratchedCoupon) {
        // Create a temporary redemption object for immediate display
        const tempRedemption: PopulatedRedemption = {
          _id: `temp-${Date.now()}`,
          couponId: scratchedCoupon,
          userId: 'current-user', // value doesn't matter for display
          uniqueCode: 'Loading...', // logic to show loading or just wait
          status: 'scratched',
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        // Remove from available and add to my coupons immediately
        setAvailableCoupons(prev => prev.filter(c => c._id !== couponId));
        setMyCoupons(prev => [tempRedemption, ...prev]);

        // Select the "My Coupons" tab immediately
        setSelectedTab('my');
      }

      // Perform actual API call
      const result = await couponService.scratch(couponId);
      console.log('Scratch result:', JSON.stringify(result, null, 2));

      // Update with actual result
      setMyCoupons(prev => prev.map(r => r._id.startsWith('temp-') && r.couponId?._id === couponId ? (result as unknown as PopulatedRedemption) : r));

      // Background refresh to ensure consistency
      fetchCoupons();
      
      // Emit event to update bottom bar count
      DeviceEventEmitter.emit('rewards_updated');

    } catch (error: any) {
      console.error('Failed to scratch coupon:', error);
      Alert.alert('Error', error.message || 'Failed to scratch coupon');
      // Revert state on error if needed, or simply re-fetch
      fetchCoupons();
    }
  };

  const formatDiscount = (coupon: ICoupon) => {
    if (coupon.type === 'percentage') {
      return `${coupon.value}% OFF`;
    } else if (coupon.type === 'fixed') {
      return `$${coupon.value} OFF`;
    } else {
      return 'FREE SHIPPING';
    }
  };

  const ScratchCard = ({ coupon }: { coupon: ICoupon }) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const shimmerAnim = useRef(new Animated.Value(0)).current;

    // Subtle pulse animation
    useEffect(() => {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.02,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();

      // Shimmer effect
      const shimmer = Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      );
      shimmer.start();

      return () => {
        pulse.stop();
        shimmer.stop();
      };
    }, []);

    const handlePress = () => {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.96,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();

      handleScratch(coupon._id);
    };

    const shimmerTranslateX = shimmerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [-200, 200],
    });

    return (
      <Animated.View
        style={[
          styles.scratchCard,
          {
            transform: [{ scale: Animated.multiply(scaleAnim, pulseAnim) }],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.scratchCardTouchable}
          onPress={handlePress}
          activeOpacity={0.95}
        >
          <LinearGradient
            colors={['#166534', '#15803d', '#166534']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.scratchCardGradient}
          >
            {/* Shimmer Effect */}
            <Animated.View
              style={[
                styles.shimmerOverlay,
                {
                  transform: [{ translateX: shimmerTranslateX }],
                },
              ]}
            />

            {/* Subtle Pattern */}
            <View style={styles.scratchPattern}>
              <View style={styles.patternCircle1} />
              <View style={styles.patternCircle2} />
            </View>

            {/* Clean Content - No Text */}
            <View style={styles.scratchOverlay}>
              <View style={styles.scratchIconContainer}>
                <Gift size={44} color="#FFFFFF" fill="rgba(255, 255, 255, 0.2)" />
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const CouponCard = ({ redemption }: { redemption: PopulatedRedemption }) => {
    const coupon = redemption.couponId;
    const isRedeemed = redemption.status === 'redeemed';
    const isExpired = redemption.status === 'expired' || (redemption.status !== 'redeemed' && isCouponExpired(coupon));

    // Safety check - should not happen after filtering, but add as fallback
    if (!coupon) {
      return null;
    }

    const isMuted = isRedeemed || isExpired;

    return (
      <View style={styles.couponWrapper}>
        {/* Perforated Edge Effect */}
        <View style={styles.couponPerforation} />

        <TouchableOpacity
          style={[styles.couponCard, isRedeemed && styles.couponCardRedeemed, isExpired && styles.couponCardExpired]}
          onPress={() => !isRedeemed && !isExpired && setQrModal({ visible: true, redemption })}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={isMuted
              ? ['#F9FAFB', '#F3F4F6']
              : ['#dcfce7', '#E9D5FF', '#DDD6FE']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.couponGradient}
          >
            {/* Left Discount Section */}
            <View style={styles.couponDiscountSection}>
              <LinearGradient
                colors={isMuted
                  ? ['#9CA3AF', '#6B7280']
                  : ['#166534', '#14532d']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.couponDiscountBadge}
              >
                <Text style={styles.couponDiscountValue}>
                  {coupon.type === 'percentage'
                    ? `${coupon.value}%`
                    : coupon.type === 'fixed'
                      ? `$${coupon.value}`
                      : 'FREE'
                  }
                </Text>
                <Text style={styles.couponDiscountLabel}>OFF</Text>
              </LinearGradient>
            </View>

            {/* Right Content Section */}
            <View style={styles.couponContentSection}>
              {/* Header */}
              <View style={styles.couponCardHeader}>
                <View style={styles.couponHeaderLeft}>
                  <View style={styles.couponStoreBadge}>
                    <Star size={12} color="#166534" fill="#166534" />
                    <Text style={styles.couponStoreText}>SPECIAL OFFER</Text>
                  </View>
                  {isRedeemed && (
                    <View style={styles.redeemedBadge}>
                      <CheckCircle size={14} color="#10B981" />
                      <Text style={styles.redeemedText}>Used</Text>
                    </View>
                  )}
                  {isExpired && (
                    <View style={styles.expiredBadge}>
                      <Clock size={14} color="#6B7280" />
                      <Text style={styles.expiredText}>Expired</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Title */}
              <Text style={styles.couponTitle} numberOfLines={1}>
                {coupon.name}
              </Text>

              {/* Description */}
              {coupon.description && (
                <Text style={styles.couponDescription} numberOfLines={2}>
                  {coupon.description}
                </Text>
              )}

              {/* Conditions */}
              {coupon.minPurchaseAmount && (
                <View style={styles.couponCondition}>
                  <Text style={styles.couponConditionText}>
                    Min. purchase: ${coupon.minPurchaseAmount}
                  </Text>
                </View>
              )}

              {/* Footer with Code and Expiry */}
              <View style={styles.couponCardFooter}>
                <View style={styles.couponCodeContainer}>
                  <Ticket size={16} color="#166534" />
                  <Text style={styles.couponCodeText}>{redemption.uniqueCode}</Text>
                </View>
                {coupon.endDate && (
                  <View style={styles.couponExpiryContainer}>
                    <Clock size={12} color="#9CA3AF" />
                    <Text style={styles.couponExpiryText}>
                      Exp: {new Date(coupon.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </Text>
                  </View>
                )}
              </View>

              {/* Use Button */}
              {!isRedeemed && !isExpired && (
                <View style={styles.couponUseButton}>
                  <LinearGradient
                    colors={['#166534', '#14532d']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.couponUseButtonGradient}
                  >
                    <Text style={styles.couponUseButtonText}>USE COUPON</Text>
                  </LinearGradient>
                </View>
              )}
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Perforated Edge Effect */}
        <View style={styles.couponPerforation} />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header title="Rewards & Offers" icon={Sparkles} />

      {/* Coffee Streak Section */}
      <TouchableOpacity
        style={{
          flexDirection: 'row', alignItems: 'center', backgroundColor: '#dcfce7',
          marginHorizontal: 16, marginTop: 8, marginBottom: 4, borderRadius: 12,
          padding: 12, borderWidth: 1, borderColor: '#bbf7d0',
        }}
        onPress={() => (navigation as any).navigate('CoffeeStreak')}
        activeOpacity={0.8}
      >
        <Coffee size={20} color="#166534" />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#166534' }}>
            {streakData?.status === 'completed'
              ? '🎉 Free coffee earned!'
              : streakData && streakData.currentStreak > 0
              ? `Coffee Streak — Day ${streakData.currentStreak}/7`
              : 'Coffee Streak — Start earning!'}
          </Text>
          <Text style={{ fontSize: 12, color: '#15803d', marginTop: 2 }}>
            {streakData?.status === 'completed'
              ? 'Tap to claim your reward'
              : 'Buy coffee 7 days → get 1 FREE'}
          </Text>
        </View>
        <ChevronRightIcon size={16} color="#166534" />
      </TouchableOpacity>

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

      {/* My Coupons sub-tabs: Active, Redeemed, Expired */}
      {selectedTab === 'my' && (
        <View style={styles.myCouponsSubTabContainer}>
          <TouchableOpacity
            style={[styles.myCouponsSubTab, myCouponsSubTab === 'active' && styles.myCouponsSubTabActive]}
            onPress={() => setMyCouponsSubTab('active')}
          >
            <Text style={[styles.myCouponsSubTabText, myCouponsSubTab === 'active' && styles.myCouponsSubTabTextActive]}>
              Active
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.myCouponsSubTab, myCouponsSubTab === 'redeemed' && styles.myCouponsSubTabActive]}
            onPress={() => setMyCouponsSubTab('redeemed')}
          >
            <Text style={[styles.myCouponsSubTabText, myCouponsSubTab === 'redeemed' && styles.myCouponsSubTabTextActive]}>
              Redeemed
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.myCouponsSubTab, myCouponsSubTab === 'expired' && styles.myCouponsSubTabActive]}
            onPress={() => setMyCouponsSubTab('expired')}
          >
            <Text style={[styles.myCouponsSubTabText, myCouponsSubTab === 'expired' && styles.myCouponsSubTabTextActive]}>
              Expired
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.scrollViewContainer}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={true}
          nestedScrollEnabled={true}
          scrollEnabled={true}
          bounces={true}
          alwaysBounceVertical={true}
          refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchCoupons();
            }}
            colors={["#166534"]}
            tintColor="#166534"
            progressBackgroundColor="#FFFFFF"
          />
        }
      >
        {loading ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBg}>
              <ActivityIndicator size="large" color="#166534" />
            </View>
            <Text style={styles.emptyTitle}>Loading...</Text>
            <Text style={styles.emptySubtitle}>
              Fetching your rewards and offers
            </Text>
          </View>
        ) : selectedTab === 'available' ? (
          availableCoupons.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <Gift size={48} color="#166534" />
              </View>
              <Text style={styles.emptyTitle}>
                {isCustomerOnly ? 'Rewards for Customers Only' : 'No Rewards Available'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {errorMessage && isCustomerOnly
                  ? errorMessage
                  : isCustomerOnly
                    ? 'This feature is available for customer accounts only.'
                    : 'Check back later for exciting offers!'}
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Available Rewards</Text>
                  <Text style={styles.sectionSubtitle}>
                    {availableCoupons.length} {availableCoupons.length === 1 ? 'reward' : 'rewards'} waiting for you
                  </Text>
                </View>
                <View style={styles.sectionIconBg}>
                  <Sparkles size={20} color="#166534" />
                </View>
              </View>
              <View style={styles.cardsGrid}>
                {availableCoupons.map((coupon) => (
                  <ScratchCard key={coupon._id} coupon={coupon} />
                ))}
              </View>
            </>
          )
        ) : (
          filteredMyCoupons.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <Ticket size={48} color="#166534" />
              </View>
              <Text style={styles.emptyTitle}>
                {errorMessage && isCustomerOnly
                  ? 'Access Restricted'
                  : myCouponsSubTab === 'active'
                    ? 'No Active Coupons'
                    : myCouponsSubTab === 'redeemed'
                      ? 'No Redeemed Coupons'
                      : 'No Expired Coupons'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {errorMessage && isCustomerOnly
                  ? errorMessage
                  : myCouponsSubTab === 'active'
                    ? 'Scratched coupons that are still valid appear here.'
                    : myCouponsSubTab === 'redeemed'
                      ? "Coupons you've used will show here."
                      : 'Coupons past their expiry date appear here.'}
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>My Coupons</Text>
                  <Text style={styles.sectionSubtitle}>
                    {filteredMyCoupons.length} {filteredMyCoupons.length === 1 ? 'coupon' : 'coupons'}
                    {myCouponsSubTab === 'active' ? ' ready to use' : myCouponsSubTab === 'redeemed' ? ' used' : ' expired'}
                  </Text>
                </View>
                <View style={styles.sectionIconBg}>
                  <Ticket size={20} color="#166534" />
                </View>
              </View>
              <View style={styles.couponsList}>
                {filteredMyCoupons.map((redemption) => (
                  <CouponCard key={redemption._id} redemption={redemption} />
                ))}
              </View>
            </>
          )
        )}
        </ScrollView>
      </View>

      {/* QR Code Modal */}
      <Modal
        visible={qrModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModal({ visible: false, redemption: null })}
        statusBarTranslucent
      >
        <View style={styles.modalOverlayWrapper}>
          <View style={styles.modalOverlayBg} />
          <View style={styles.modalOverlay}>
          <View style={styles.qrModal}>
            <LinearGradient
              colors={['#dcfce7', '#E9D5FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.qrModalGradient}
            >
              {/* Header */}
              <View style={styles.qrModalHeader}>
                <View style={styles.qrModalHeaderIcon}>
                  <Ticket size={24} color="#166534" />
                </View>
                <Text style={styles.qrModalTitle}>Show Barcode to Store</Text>
                <Text style={styles.qrModalSubtitle}>Scan to redeem your discount</Text>
              </View>

              {qrModal.redemption && qrModal.redemption.couponId && (
                <>
                  {/* Discount Badge */}
                  <View style={styles.qrModalDiscountContainer}>
                    <LinearGradient
                      colors={['#166534', '#14532d']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={styles.qrModalDiscountBadge}
                    >
                      <Text style={styles.qrModalDiscountValue}>
                        {qrModal.redemption.couponId.type === 'percentage'
                          ? `${qrModal.redemption.couponId.value}%`
                          : qrModal.redemption.couponId.type === 'fixed'
                            ? `$${qrModal.redemption.couponId.value}`
                            : 'FREE'
                        }
                      </Text>
                      <Text style={styles.qrModalDiscountLabel}>OFF</Text>
                    </LinearGradient>
                  </View>

                  {/* Coupon Name */}
                  <Text style={styles.qrModalCouponName}>{qrModal.redemption.couponId.name}</Text>

                  {/* Barcode */}
                  <View style={styles.qrCodeContainer}>
                    <View style={styles.qrCodeBorder}>
                      <Barcode
                        value={qrModal.redemption.uniqueCode}
                        format="CODE128"
                        height={110}
                        lineColor="#1F2937"
                        backgroundColor="#FFFFFF"
                        singleBarWidth={2}
                        maxWidth={260}
                      />
                    </View>
                  </View>

                  {/* Code Info */}
                  <View style={styles.qrCodeInfo}>
                    <Text style={styles.qrCodeLabel}>COUPON CODE</Text>
                    <View style={styles.qrCodeValueContainer}>
                      <Ticket size={18} color="#166534" />
                      <Text style={styles.qrCodeValue}>
                        {qrModal.redemption.uniqueCode || 'Generating...'}
                      </Text>
                    </View>
                  </View>

                  {/* Conditions */}
                  {qrModal.redemption.couponId.minPurchaseAmount && (
                    <View style={styles.qrModalConditions}>
                      <Text style={styles.qrModalConditionText}>
                        Minimum purchase: ${qrModal.redemption.couponId.minPurchaseAmount}
                      </Text>
                    </View>
                  )}
                </>
              )}

              {/* Close Button */}
              <TouchableOpacity
                style={styles.qrModalCloseButton}
                onPress={() => setQrModal({ visible: false, redemption: null })}
              >
                <LinearGradient
                  colors={['#166534', '#14532d']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.qrModalCloseButtonGradient}
                >
                  <Text style={styles.qrModalCloseText}>CLOSE</Text>
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>
          </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default RewardsScreen;
