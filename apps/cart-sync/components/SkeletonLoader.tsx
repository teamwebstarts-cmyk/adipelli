import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions, ViewStyle, DimensionValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

// ============================================
// BASE SKELETON COMPONENT WITH SHIMMER EFFECT
// ============================================

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 8,
  style,
}) => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmer = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    shimmer.start();
    return () => shimmer.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#E5E7EB',
          opacity,
        },
        style,
      ]}
    />
  );
};

// ============================================
// SKELETON CARD COMPONENT
// ============================================

interface SkeletonCardProps {
  style?: ViewStyle;
  children?: React.ReactNode;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({ style, children }) => (
  <View style={[skeletonStyles.card, style]}>
    {children}
  </View>
);

// ============================================
// DASHBOARD SKELETON
// ============================================

export const DashboardSkeleton: React.FC = () => {
  return (
    <SafeAreaView style={skeletonStyles.container} edges={['top', 'bottom']}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.dashboardHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[skeletonStyles.headerCircle, { top: 100, left: -40 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <View style={skeletonStyles.headerLeft}>
            <Skeleton width={140} height={28} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
            <Skeleton width={100} height={16} borderRadius={4} style={{ marginTop: 8, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>
          <View style={skeletonStyles.headerRight}>
            <Skeleton width={40} height={40} borderRadius={12} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
            <Skeleton width={40} height={40} borderRadius={12} style={{ marginLeft: 12, backgroundColor: 'rgba(255,255,255,0.25)' }} />
          </View>
        </View>
      </View>

      {/* Stats Grid Skeleton */}
      <View style={skeletonStyles.statsSection}>
        <View style={skeletonStyles.statsGrid}>
          {[1, 2, 3, 4].map((index) => (
            <SkeletonCard key={index} style={skeletonStyles.statCard}>
              <View style={skeletonStyles.statCardContent}>
                <Skeleton width={40} height={40} borderRadius={12} />
                <View style={skeletonStyles.statInfo}>
                  <Skeleton width={50} height={24} borderRadius={4} />
                  <Skeleton width={70} height={14} borderRadius={4} style={{ marginTop: 6 }} />
                </View>
              </View>
            </SkeletonCard>
          ))}
        </View>
      </View>

      {/* New Products Section Skeleton */}
      <View style={skeletonStyles.section}>
        <View style={skeletonStyles.sectionHeader}>
          <Skeleton width={140} height={20} borderRadius={4} />
          <Skeleton width={70} height={16} borderRadius={4} />
        </View>
        <View style={skeletonStyles.productsRow}>
          {[1, 2].map((index) => (
            <SkeletonCard key={index} style={skeletonStyles.productCard}>
              <Skeleton width="100%" height={isSmallScreen ? 100 : 115} borderRadius={16} />
              <View style={{ marginTop: 14 }}>
                <Skeleton width="90%" height={16} borderRadius={4} />
                <Skeleton width="60%" height={12} borderRadius={4} style={{ marginTop: 8 }} />
              </View>
              <View style={{ marginTop: 14, gap: 8 }}>
                <Skeleton width="100%" height={36} borderRadius={12} />
                <Skeleton width="100%" height={36} borderRadius={12} />
              </View>
            </SkeletonCard>
          ))}
        </View>
      </View>

      {/* Offer Banner Skeleton */}
      <View style={skeletonStyles.section}>
        <SkeletonCard style={skeletonStyles.offerCard}>
          <Skeleton width={100} height={20} borderRadius={10} />
          <Skeleton width="80%" height={24} borderRadius={4} style={{ marginTop: 12 }} />
          <Skeleton width="60%" height={14} borderRadius={4} style={{ marginTop: 8 }} />
          <Skeleton width={100} height={32} borderRadius={8} style={{ marginTop: 16 }} />
        </SkeletonCard>
      </View>

      {/* Quick Actions Skeleton */}
      <View style={skeletonStyles.section}>
        <Skeleton width={120} height={18} borderRadius={4} style={{ marginBottom: 16 }} />
        {[1, 2, 3].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.actionCard}>
            <View style={skeletonStyles.actionCardContent}>
              <Skeleton width={44} height={44} borderRadius={14} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width={120} height={16} borderRadius={4} />
                <Skeleton width={90} height={12} borderRadius={4} style={{ marginTop: 6 }} />
              </View>
              <Skeleton width={24} height={24} borderRadius={6} />
            </View>
          </SkeletonCard>
        ))}
      </View>
    </SafeAreaView>
  );
};

// ============================================
// INVENTORY SKELETON
// ============================================

export const InventorySkeleton: React.FC = () => {
  return (
    <SafeAreaView style={skeletonStyles.container} edges={['top', 'bottom']}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.inventoryHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <Skeleton width={160} height={28} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
          <Skeleton width={120} height={16} borderRadius={4} style={{ marginTop: 8, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        </View>
      </View>

      {/* Search Bar Skeleton */}
      <View style={skeletonStyles.searchSection}>
        <SkeletonCard style={skeletonStyles.searchBar}>
          <Skeleton width={24} height={24} borderRadius={6} />
          <Skeleton width="70%" height={18} borderRadius={4} style={{ marginLeft: 12 }} />
        </SkeletonCard>
        <View style={skeletonStyles.filterButtons}>
          <Skeleton width={44} height={44} borderRadius={14} />
          <Skeleton width={44} height={44} borderRadius={14} style={{ marginLeft: 12 }} />
        </View>
      </View>

      {/* Stats Row Skeleton */}
      <View style={skeletonStyles.statsRow}>
        {[1, 2, 3].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.miniStatCard}>
            <Skeleton width={28} height={28} borderRadius={8} />
            <Skeleton width={30} height={20} borderRadius={4} style={{ marginTop: 8 }} />
            <Skeleton width={50} height={12} borderRadius={4} style={{ marginTop: 4 }} />
          </SkeletonCard>
        ))}
      </View>

      {/* Category Pills Skeleton */}
      <View style={skeletonStyles.categorySection}>
        <View style={skeletonStyles.categoryRow}>
          {[1, 2, 3, 4, 5].map((index) => (
            <Skeleton
              key={index}
              width={isSmallScreen ? 70 : 85}
              height={36}
              borderRadius={18}
              style={{ marginRight: 10 }}
            />
          ))}
        </View>
      </View>

      {/* Product List Skeleton */}
      <View style={skeletonStyles.productList}>
        {[1, 2, 3, 4, 5, 6].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.inventoryProductCard}>
            <View style={skeletonStyles.productCardContent}>
              <Skeleton width={56} height={56} borderRadius={14} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width="80%" height={16} borderRadius={4} />
                <Skeleton width="50%" height={12} borderRadius={4} style={{ marginTop: 6 }} />
                <Skeleton width="30%" height={12} borderRadius={4} style={{ marginTop: 4 }} />
              </View>
              <Skeleton width={60} height={36} borderRadius={10} />
            </View>
          </SkeletonCard>
        ))}
      </View>
    </SafeAreaView>
  );
};

// ============================================
// CART SKELETON
// ============================================

export const CartSkeleton: React.FC = () => {
  return (
    <SafeAreaView style={skeletonStyles.container} edges={['top', 'bottom']}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.cartHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <Skeleton width={120} height={28} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
          <Skeleton width={80} height={16} borderRadius={4} style={{ marginTop: 8, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        </View>
      </View>

      {/* Search Bar Skeleton */}
      <View style={skeletonStyles.searchSection}>
        <SkeletonCard style={skeletonStyles.searchBar}>
          <Skeleton width={24} height={24} borderRadius={6} />
          <Skeleton width="70%" height={18} borderRadius={4} style={{ marginLeft: 12 }} />
        </SkeletonCard>
        <View style={skeletonStyles.filterButtons}>
          <Skeleton width={44} height={44} borderRadius={14} />
          <Skeleton width={44} height={44} borderRadius={14} style={{ marginLeft: 12 }} />
        </View>
      </View>

      {/* Category Pills Skeleton */}
      <View style={skeletonStyles.categorySection}>
        <View style={skeletonStyles.categoryRow}>
          {[1, 2, 3, 4].map((index) => (
            <Skeleton
              key={index}
              width={isSmallScreen ? 70 : 85}
              height={36}
              borderRadius={18}
              style={{ marginRight: 10 }}
            />
          ))}
        </View>
      </View>

      {/* Product Grid Skeleton */}
      <View style={skeletonStyles.productGrid}>
        {[1, 2, 3, 4, 5, 6].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.cartProductCard}>
            <Skeleton width="100%" height={isSmallScreen ? 100 : 120} borderRadius={16} />
            <View style={{ marginTop: 12 }}>
              <Skeleton width="90%" height={14} borderRadius={4} />
              <Skeleton width="60%" height={12} borderRadius={4} style={{ marginTop: 6 }} />
              <Skeleton width="40%" height={10} borderRadius={4} style={{ marginTop: 4 }} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      {/* Cart Summary Skeleton (floating) */}
      <View style={skeletonStyles.cartSummary}>
        <SkeletonCard style={skeletonStyles.cartSummaryCard}>
          <View style={skeletonStyles.cartSummaryContent}>
            <View>
              <Skeleton width={80} height={14} borderRadius={4} />
              <Skeleton width={60} height={20} borderRadius={4} style={{ marginTop: 4 }} />
            </View>
            <Skeleton width={140} height={48} borderRadius={14} />
          </View>
        </SkeletonCard>
      </View>
    </SafeAreaView>
  );
};

// ============================================
// PURCHASE HISTORY SKELETON
// ============================================

export const PurchaseHistorySkeleton: React.FC = () => {
  return (
    <SafeAreaView style={skeletonStyles.container} edges={['top', 'bottom']}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.purchaseHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <Skeleton width={180} height={28} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
          <Skeleton width={100} height={16} borderRadius={4} style={{ marginTop: 8, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        </View>
      </View>

      {/* Stats Row Skeleton */}
      <View style={skeletonStyles.purchaseStatsRow}>
        {[1, 2].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.purchaseStatCard}>
            <Skeleton width={36} height={36} borderRadius={10} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Skeleton width={50} height={20} borderRadius={4} />
              <Skeleton width={70} height={12} borderRadius={4} style={{ marginTop: 4 }} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      {/* Filter Tabs Skeleton */}
      <View style={skeletonStyles.filterTabs}>
        {[1, 2, 3].map((index) => (
          <Skeleton
            key={index}
            width={isSmallScreen ? 80 : 100}
            height={36}
            borderRadius={12}
            style={{ marginRight: 12 }}
          />
        ))}
      </View>

      {/* Purchase List Skeleton */}
      <View style={skeletonStyles.purchaseList}>
        {[1, 2, 3, 4].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.purchaseCard}>
            <View style={skeletonStyles.purchaseCardHeader}>
              <View>
                <Skeleton width={100} height={16} borderRadius={4} />
                <Skeleton width={140} height={12} borderRadius={4} style={{ marginTop: 6 }} />
              </View>
              <Skeleton width={70} height={24} borderRadius={8} />
            </View>
            <View style={skeletonStyles.purchaseCardItems}>
              {[1, 2].map((itemIndex) => (
                <View key={itemIndex} style={skeletonStyles.purchaseItem}>
                  <Skeleton width={44} height={44} borderRadius={10} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Skeleton width="70%" height={14} borderRadius={4} />
                    <Skeleton width="40%" height={10} borderRadius={4} style={{ marginTop: 4 }} />
                  </View>
                  <Skeleton width={50} height={14} borderRadius={4} />
                </View>
              ))}
            </View>
            <View style={skeletonStyles.purchaseCardFooter}>
              <Skeleton width={80} height={14} borderRadius={4} />
              <Skeleton width={100} height={18} borderRadius={4} />
            </View>
          </SkeletonCard>
        ))}
      </View>
    </SafeAreaView>
  );
};

// ============================================
// SETTINGS SKELETON
// ============================================

export const SettingsSkeleton: React.FC = () => {
  return (
    <SafeAreaView style={skeletonStyles.container} edges={['top', 'bottom']}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.settingsHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <Skeleton width={120} height={28} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
        </View>
      </View>

      {/* Profile Section Skeleton */}
      <View style={skeletonStyles.profileSection}>
        <SkeletonCard style={skeletonStyles.profileCard}>
          <Skeleton width={80} height={80} borderRadius={40} />
          <View style={{ marginTop: 16, alignItems: 'center' }}>
            <Skeleton width={140} height={20} borderRadius={4} />
            <Skeleton width={180} height={14} borderRadius={4} style={{ marginTop: 8 }} />
          </View>
        </SkeletonCard>
      </View>

      {/* Settings Groups Skeleton */}
      <View style={skeletonStyles.settingsGroup}>
        <Skeleton width={100} height={14} borderRadius={4} style={{ marginBottom: 12, marginLeft: 4 }} />
        {[1, 2, 3].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.settingsItem}>
            <View style={skeletonStyles.settingsItemContent}>
              <Skeleton width={40} height={40} borderRadius={12} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width={100} height={16} borderRadius={4} />
                <Skeleton width={160} height={12} borderRadius={4} style={{ marginTop: 4 }} />
              </View>
              <Skeleton width={24} height={24} borderRadius={6} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      <View style={skeletonStyles.settingsGroup}>
        <Skeleton width={80} height={14} borderRadius={4} style={{ marginBottom: 12, marginLeft: 4 }} />
        {[1, 2].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.settingsItem}>
            <View style={skeletonStyles.settingsItemContent}>
              <Skeleton width={40} height={40} borderRadius={12} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width={120} height={16} borderRadius={4} />
                <Skeleton width={140} height={12} borderRadius={4} style={{ marginTop: 4 }} />
              </View>
              <Skeleton width={24} height={24} borderRadius={6} />
            </View>
          </SkeletonCard>
        ))}
      </View>
    </SafeAreaView>
  );
};

// ============================================
// APP INITIALIZATION SKELETON
// ============================================

export const AppSkeleton: React.FC = () => {
  return (
    <SafeAreaView style={skeletonStyles.container} edges={['top', 'bottom']}>
      <View style={skeletonStyles.appSkeletonContainer}>
        {/* Logo Placeholder */}
        <View style={skeletonStyles.appLogoContainer}>
          <Skeleton width={100} height={100} borderRadius={50} />
        </View>
        
        {/* App Name Placeholder */}
        <Skeleton width={160} height={32} borderRadius={8} style={{ marginTop: 24 }} />
        
        {/* Tagline Placeholder */}
        <Skeleton width={200} height={16} borderRadius={4} style={{ marginTop: 12 }} />
        
        {/* Loading Dots */}
        <View style={skeletonStyles.appLoadingDots}>
          {[1, 2, 3].map((index) => (
            <AppLoadingDot key={index} delay={index * 200} />
          ))}
        </View>
        
        {/* Loading Text */}
        <Skeleton width={140} height={14} borderRadius={4} style={{ marginTop: 16 }} />
      </View>
    </SafeAreaView>
  );
};

// Animated dot for app skeleton
const AppLoadingDot: React.FC<{ delay: number }> = ({ delay }) => {
  const scaleAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.6,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [delay, scaleAnim]);

  return (
    <Animated.View
      style={[
        skeletonStyles.appDot,
        { transform: [{ scale: scaleAnim }] },
      ]}
    />
  );
};

// ============================================
// STORE SETUP SKELETON
// ============================================

export const StoreSetupSkeleton: React.FC = () => {
  return (
    <SafeAreaView style={skeletonStyles.container} edges={['top', 'bottom']}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.storeSetupHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <Skeleton width={40} height={40} borderRadius={12} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Skeleton width={140} height={24} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
            <Skeleton width={200} height={14} borderRadius={4} style={{ marginTop: 6, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>
        </View>
      </View>

      {/* Progress Indicator Skeleton */}
      <View style={skeletonStyles.progressSection}>
        <View style={skeletonStyles.progressSteps}>
          {[1, 2, 3, 4].map((index) => (
            <React.Fragment key={index}>
              <Skeleton width={36} height={36} borderRadius={18} />
              {index < 4 && <Skeleton width={40} height={4} borderRadius={2} style={{ marginHorizontal: 8 }} />}
            </React.Fragment>
          ))}
        </View>
        <Skeleton width={120} height={14} borderRadius={4} style={{ marginTop: 12, alignSelf: 'center' }} />
      </View>

      {/* Form Fields Skeleton */}
      <View style={skeletonStyles.formSection}>
        {[1, 2, 3].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.formCard}>
            <Skeleton width={100} height={14} borderRadius={4} style={{ marginBottom: 10 }} />
            <Skeleton width="100%" height={48} borderRadius={12} />
          </SkeletonCard>
        ))}

        {/* Multi-select / Picker Skeleton */}
        <SkeletonCard style={skeletonStyles.formCard}>
          <Skeleton width={80} height={14} borderRadius={4} style={{ marginBottom: 10 }} />
          <View style={skeletonStyles.tagsRow}>
            {[1, 2, 3].map((index) => (
              <Skeleton key={index} width={80} height={32} borderRadius={16} style={{ marginRight: 8 }} />
            ))}
          </View>
        </SkeletonCard>

        {/* Upload Section Skeleton */}
        <SkeletonCard style={skeletonStyles.formCard}>
          <Skeleton width={120} height={14} borderRadius={4} style={{ marginBottom: 10 }} />
          <View style={skeletonStyles.uploadBox}>
            <Skeleton width={48} height={48} borderRadius={24} />
            <Skeleton width={140} height={14} borderRadius={4} style={{ marginTop: 12 }} />
            <Skeleton width={100} height={10} borderRadius={4} style={{ marginTop: 6 }} />
          </View>
        </SkeletonCard>
      </View>

      {/* Bottom Button Skeleton */}
      <View style={skeletonStyles.bottomButton}>
        <Skeleton width="100%" height={56} borderRadius={16} />
      </View>
    </SafeAreaView>
  );
};

// ============================================
// INLINE SKELETON LOADER (for loading more items)
// ============================================

export const InlineSkeleton: React.FC<{ message?: string }> = ({ message }) => {
  return (
    <View style={skeletonStyles.inlineContainer}>
      <View style={skeletonStyles.inlineDotsContainer}>
        {[1, 2, 3].map((index) => (
          <SkeletonDot key={index} delay={index * 200} />
        ))}
      </View>
      {message && (
        <Skeleton width={120} height={12} borderRadius={4} style={{ marginTop: 8 }} />
      )}
    </View>
  );
};

// Animated dot for inline skeleton
const SkeletonDot: React.FC<{ delay: number }> = ({ delay }) => {
  const scaleAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.5,
          duration: 400,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [delay, scaleAnim]);

  return (
    <Animated.View
      style={[
        skeletonStyles.inlineDot,
        { transform: [{ scale: scaleAnim }] },
      ]}
    />
  );
};

// ============================================
// PRODUCT CARD SKELETON (for individual card loading)
// ============================================

export const ProductCardSkeleton: React.FC<{ variant?: 'grid' | 'list' }> = ({ variant = 'grid' }) => {
  if (variant === 'list') {
    return (
      <SkeletonCard style={skeletonStyles.listProductCard}>
        <View style={skeletonStyles.productCardContent}>
          <Skeleton width={56} height={56} borderRadius={14} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Skeleton width="80%" height={16} borderRadius={4} />
            <Skeleton width="50%" height={12} borderRadius={4} style={{ marginTop: 6 }} />
          </View>
          <Skeleton width={36} height={36} borderRadius={10} />
        </View>
      </SkeletonCard>
    );
  }

  return (
    <SkeletonCard style={skeletonStyles.gridProductCard}>
      <Skeleton width="100%" height={isSmallScreen ? 100 : 120} borderRadius={16} />
      <View style={{ marginTop: 12 }}>
        <Skeleton width="90%" height={14} borderRadius={4} />
        <Skeleton width="60%" height={12} borderRadius={4} style={{ marginTop: 6 }} />
      </View>
    </SkeletonCard>
  );
};

// ============================================
// STYLES
// ============================================

const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FB',
  },
  
  // Card Styles
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  
  // Dashboard Header
  dashboardHeader: {
    backgroundColor: '#7C3AED',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: isSmallScreen ? 16 : 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },
  headerPattern: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
  },
  headerCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    position: 'relative',
    zIndex: 2,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  // Stats Section
  statsSection: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginTop: -16,
    marginBottom: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    marginBottom: 12,
    padding: 14,
    borderRadius: 18,
  },
  statCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statInfo: {
    marginLeft: 12,
    flex: 1,
  },
  
  // Section
  section: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  
  // Products Row
  productsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  productCard: {
    width: '48%',
    padding: isSmallScreen ? 12 : 14,
    borderRadius: 20,
  },
  
  // Offer Card
  offerCard: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: '#8B5CF6',
  },
  
  // Action Cards
  actionCard: {
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
  },
  actionCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  // Inventory Header
  inventoryHeader: {
    backgroundColor: '#7C3AED',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: isSmallScreen ? 16 : 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },
  
  // Search Section
  searchSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginTop: 16,
    marginBottom: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
  },
  filterButtons: {
    flexDirection: 'row',
    marginLeft: 12,
  },
  
  // Stats Row
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginBottom: 16,
  },
  miniStatCard: {
    width: '31%',
    padding: 12,
    alignItems: 'center',
    borderRadius: 14,
  },
  
  // Category Section
  categorySection: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginBottom: 16,
  },
  categoryRow: {
    flexDirection: 'row',
  },
  
  // Product List
  productList: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
  },
  inventoryProductCard: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 16,
  },
  productCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  // Cart Header
  cartHeader: {
    backgroundColor: '#7C3AED',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: isSmallScreen ? 16 : 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },
  
  // Product Grid
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: isSmallScreen ? 14 : 18,
  },
  cartProductCard: {
    width: '48%',
    marginBottom: 12,
    padding: 12,
    borderRadius: 18,
  },
  
  // Cart Summary
  cartSummary: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    paddingBottom: 24,
  },
  cartSummaryCard: {
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  cartSummaryContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  
  // Purchase History Header
  purchaseHeader: {
    backgroundColor: '#7C3AED',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: isSmallScreen ? 16 : 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },
  
  // Purchase Stats Row
  purchaseStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginTop: 16,
    marginBottom: 16,
  },
  purchaseStatCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
  },
  
  // Filter Tabs
  filterTabs: {
    flexDirection: 'row',
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginBottom: 16,
  },
  
  // Purchase List
  purchaseList: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
  },
  purchaseCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 18,
  },
  purchaseCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  purchaseCardItems: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
  },
  purchaseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  purchaseCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  
  // Settings Header
  settingsHeader: {
    backgroundColor: '#7C3AED',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: isSmallScreen ? 16 : 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },
  
  // Profile Section
  profileSection: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginTop: -30,
    marginBottom: 20,
  },
  profileCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 20,
  },
  
  // Settings Group
  settingsGroup: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginBottom: 20,
  },
  settingsItem: {
    marginBottom: 10,
    padding: 12,
    borderRadius: 14,
  },
  settingsItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  // Inline Skeleton
  inlineContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  inlineDotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#8B5CF6',
  },
  
  // Product Card Skeletons
  listProductCard: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 16,
  },
  gridProductCard: {
    width: '48%',
    marginBottom: 12,
    padding: 12,
    borderRadius: 18,
  },
  
  // App Skeleton
  appSkeletonContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  appLogoContainer: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  appLoadingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 40,
    gap: 12,
  },
  appDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#8B5CF6',
  },
  
  // Store Setup Skeleton
  storeSetupHeader: {
    backgroundColor: '#7C3AED',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: isSmallScreen ? 16 : 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },
  progressSection: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    paddingVertical: 20,
    alignItems: 'center',
  },
  progressSteps: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formSection: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    flex: 1,
  },
  formCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  uploadBox: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
  },
  bottomButton: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    paddingVertical: 16,
    paddingBottom: 32,
  },
});

export default {
  Skeleton,
  SkeletonCard,
  AppSkeleton,
  DashboardSkeleton,
  InventorySkeleton,
  CartSkeleton,
  PurchaseHistorySkeleton,
  SettingsSkeleton,
  StoreSetupSkeleton,
  InlineSkeleton,
  ProductCardSkeleton,
};
