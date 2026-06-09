import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions, ViewStyle, StyleProp, DimensionValue, Easing, StatusBar, ScrollView, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

// ============================================
// BASE SKELETON COMPONENT WITH SHIMMER EFFECT
// ============================================

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 8,
  style,
}) => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1400,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true,
      })
    ).start();
  }, [shimmerAnim]);

  // Smooth diagonal shimmer sweep spanning the window width
  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_WIDTH, SCREEN_WIDTH],
  });

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#F5F5F7',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          {
            transform: [{ translateX: shimmerTranslateX }],
          },
        ]}
      >
        <LinearGradient
          colors={['rgba(245, 245, 247, 0)', 'rgba(255, 255, 255, 0.95)', 'rgba(245, 245, 247, 0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
};


// ============================================
// SKELETON CARD COMPONENT
// ============================================

interface SkeletonCardProps {
  style?: StyleProp<ViewStyle>;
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
    <View style={skeletonStyles.container}>
      {/* Header Skeleton - Matches actual header with pattern */}
      <View style={skeletonStyles.dashboardHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[skeletonStyles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[skeletonStyles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <View style={skeletonStyles.headerLeft}>
            <Skeleton width={isSmallScreen ? 120 : 140} height={isSmallScreen ? 22 : 26} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
            <Skeleton width={isSmallScreen ? 80 : 100} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>
          <View style={skeletonStyles.headerRight}>
            <Skeleton width={50} height={50} borderRadius={16} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
            <Skeleton width={50} height={50} borderRadius={16} style={{ marginLeft: isSmallScreen ? 8 : 12, backgroundColor: 'rgba(255,255,255,0.25)' }} />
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
    </View>
  );
};

// ============================================
// INVENTORY SKELETON
// ============================================

export const InventorySkeleton: React.FC = () => {
  return (
    <View style={skeletonStyles.container}>
      {/* Header Skeleton - Matches actual header with pattern */}
      <View style={skeletonStyles.inventoryHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[skeletonStyles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[skeletonStyles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <View style={skeletonStyles.headerLeft}>
            <Skeleton width={isSmallScreen ? 140 : 160} height={isSmallScreen ? 22 : 26} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
            <Skeleton width={isSmallScreen ? 100 : 120} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>
          <View style={skeletonStyles.headerRight}>
            <Skeleton width={50} height={50} borderRadius={16} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
          </View>
        </View>
      </View>

      {/* Search Section Skeleton - Matches actual search section structure */}
      <View style={skeletonStyles.searchSection}>
        {/* Search Container */}
        <SkeletonCard style={skeletonStyles.searchContainer}>
          <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={6} />
          <Skeleton width="70%" height={isSmallScreen ? 14 : 15} borderRadius={4} style={{ marginLeft: isSmallScreen ? 8 : 12 }} />
        </SkeletonCard>

        {/* Action Row - Filter Button + View Toggle */}
        <View style={skeletonStyles.actionRow}>
          <SkeletonCard style={skeletonStyles.filterButton}>
            <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={6} />
            <Skeleton width={isSmallScreen ? 50 : 60} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginLeft: isSmallScreen ? 5 : 8 }} />
          </SkeletonCard>

          <SkeletonCard style={skeletonStyles.viewToggle}>
            <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={8} />
            <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={8} style={{ marginLeft: 2 }} />
          </SkeletonCard>
        </View>
      </View>

      {/* Product List Skeleton - Matches actual product grid/list view */}
      <ScrollView
        style={skeletonStyles.productList}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={skeletonStyles.productListContent}
      >
        {/* Grid View Skeleton - Default view (mirror Inventory product cards) */}
        <View style={skeletonStyles.gridContainer}>
          {[1, 2, 3, 4, 5, 6].map((index) => (
            <SkeletonCard key={index} style={skeletonStyles.gridCard}>
              {/* Product Image Placeholder */}
              <View style={skeletonStyles.cardImageContainer}>
                <Skeleton width="100%" height={isSmallScreen ? 105 : 130} borderRadius={isSmallScreen ? 14 : 16} />
                {/* Status Badge */}
                <View style={{ position: 'absolute', top: isSmallScreen ? 10 : 12, right: isSmallScreen ? 10 : 12 }}>
                  <Skeleton width={70} height={22} borderRadius={999} />
                </View>
              </View>

              {/* Product Info */}
              <View style={skeletonStyles.cardContent}>
                {/* Product name */}
                <Skeleton width="88%" height={isSmallScreen ? 14 : 16} borderRadius={5} style={{ marginBottom: isSmallScreen ? 6 : 8 }} />
                {/* Category / variant */}
                <Skeleton width="72%" height={isSmallScreen ? 12 : 13} borderRadius={5} style={{ marginBottom: isSmallScreen ? 6 : 8 }} />
                {/* Price / stock row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Skeleton width="32%" height={isSmallScreen ? 14 : 15} borderRadius={6} />
                  <Skeleton width="28%" height={isSmallScreen ? 12 : 13} borderRadius={999} />
                </View>
              </View>

              {/* Quick Controls */}
              <View style={skeletonStyles.quickControls}>
                <Skeleton width={isSmallScreen ? 38 : 42} height={isSmallScreen ? 34 : 38} borderRadius={isSmallScreen ? 10 : 12} />
                <Skeleton width={1} height={isSmallScreen ? 22 : 26} borderRadius={0.5} style={{ marginHorizontal: isSmallScreen ? 4 : 6 }} />
                <Skeleton width={isSmallScreen ? 38 : 42} height={isSmallScreen ? 34 : 38} borderRadius={isSmallScreen ? 10 : 12} />
                <Skeleton width={1} height={isSmallScreen ? 22 : 26} borderRadius={0.5} style={{ marginHorizontal: isSmallScreen ? 4 : 6 }} />
                <Skeleton width={isSmallScreen ? 38 : 42} height={isSmallScreen ? 34 : 38} borderRadius={isSmallScreen ? 10 : 12} />
              </View>
            </SkeletonCard>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

// ============================================
// CART SKELETON
// ============================================

export const CartSkeleton: React.FC = () => {
  return (
    <View style={skeletonStyles.container}>
      {/* StatusBar - Matches actual screen */}
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* Header Skeleton - Matches actual header with pattern */}
      <View style={skeletonStyles.cartHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[skeletonStyles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[skeletonStyles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <View style={skeletonStyles.headerLeft}>
            <Skeleton width={isSmallScreen ? 100 : 120} height={isSmallScreen ? 22 : 26} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
            <Skeleton width={isSmallScreen ? 140 : 180} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>
          <View style={skeletonStyles.headerRight}>
            <Skeleton width={50} height={50} borderRadius={16} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
          </View>
        </View>
      </View>

      {/* Search Section Skeleton - Matches actual search bar structure */}
      <View style={skeletonStyles.searchSection}>
        {/* Search Container */}
        <SkeletonCard style={skeletonStyles.searchContainer}>
          <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={6} />
          <Skeleton width="70%" height={isSmallScreen ? 14 : 15} borderRadius={4} style={{ marginLeft: isSmallScreen ? 8 : 12 }} />
        </SkeletonCard>

        {/* Action Row - Filter and View Toggle */}
        <View style={skeletonStyles.actionRow}>
          <SkeletonCard style={skeletonStyles.filterButton}>
            <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={6} />
            <Skeleton width={isSmallScreen ? 50 : 60} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginLeft: isSmallScreen ? 5 : 8 }} />
          </SkeletonCard>

          <SkeletonCard style={skeletonStyles.viewToggle}>
            <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={8} />
            <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={8} style={{ marginLeft: 2 }} />
          </SkeletonCard>
        </View>
      </View>

      {/* ScrollView Content - Matches actual ScrollView structure */}
      <ScrollView
        style={skeletonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={skeletonStyles.scrollContentContainer}
      >
        {/* Catalog Section Skeleton - Matches actual section structure */}
        <View style={skeletonStyles.section}>
          {/* Section Header - "Available Products" with count */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: isSmallScreen ? 10 : 12 }}>
            <Skeleton width={isSmallScreen ? 140 : 160} height={isSmallScreen ? 15 : 17} borderRadius={4} />
            <Skeleton width={isSmallScreen ? 60 : 80} height={isSmallScreen ? 13 : 14} borderRadius={4} />
          </View>

          {/* Product Grid Skeleton - Matches actual product grid cards */}
          <View style={skeletonStyles.productGrid}>
            {[1, 2, 3, 4, 5, 6].map((index) => (
              <SkeletonCard key={index} style={skeletonStyles.cartProductCard}>
                {/* Product Image Placeholder */}
                <View style={skeletonStyles.productImagePlaceholder}>
                  <Skeleton width={isSmallScreen ? 52 : 60} height={isSmallScreen ? 52 : 60} borderRadius={isSmallScreen ? 14 : 16} />
                  {/* In Cart Badge placeholder */}
                  <View style={{ position: 'absolute', top: isSmallScreen ? 6 : 8, right: isSmallScreen ? 6 : 8 }}>
                    <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={isSmallScreen ? 9 : 10} />
                  </View>
                </View>

                {/* Product Info */}
                <View style={skeletonStyles.productInfo}>
                  <Skeleton width="90%" height={isSmallScreen ? 12 : 13} borderRadius={4} />
                  <View style={skeletonStyles.productMetaRow}>
                    <Skeleton width={isSmallScreen ? 50 : 60} height={isSmallScreen ? 9 : 10} borderRadius={4} />
                    <Skeleton width={isSmallScreen ? 30 : 40} height={isSmallScreen ? 8 : 9} borderRadius={4} style={{ marginLeft: 4 }} />
                  </View>
                  <Skeleton width={isSmallScreen ? 40 : 50} height={isSmallScreen ? 9 : 10} borderRadius={4} style={{ marginTop: 4 }} />
                </View>
              </SkeletonCard>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

// ============================================
// PURCHASE HISTORY SKELETON
// ============================================

export const PurchaseHistorySkeleton: React.FC = () => {
  return (
    <View style={skeletonStyles.container}>
      {/* Header Skeleton - Matches actual header with pattern */}
      <View style={skeletonStyles.purchaseHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[skeletonStyles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[skeletonStyles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <View style={skeletonStyles.headerLeft}>
            <Skeleton width={isSmallScreen ? 160 : 180} height={isSmallScreen ? 22 : 26} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
            <Skeleton width={isSmallScreen ? 120 : 140} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>
          <View style={skeletonStyles.headerRight}>
            <Skeleton width={50} height={50} borderRadius={16} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
          </View>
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
    </View>
  );
};

// ============================================
// NOTIFICATIONS SKELETON
// ============================================

export const NotificationsSkeleton: React.FC = () => {
  return (
    <View style={skeletonStyles.container}>
      <View style={skeletonStyles.notificationsHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[skeletonStyles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[skeletonStyles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <View style={skeletonStyles.headerLeft}>
            <Skeleton width={isSmallScreen ? 140 : 160} height={isSmallScreen ? 22 : 26} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
            <Skeleton width={isSmallScreen ? 100 : 120} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>
          <View style={skeletonStyles.headerRight}>
            <Skeleton width={50} height={50} borderRadius={16} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
          </View>
        </View>
      </View>
      <ScrollView style={skeletonStyles.notificationsScrollView} contentContainerStyle={skeletonStyles.notificationsList}>
        {[1, 2, 3, 4, 5, 6].map((index) => (
          <SkeletonCard key={index} style={skeletonStyles.notificationItem}>
            <Skeleton width={44} height={44} borderRadius={22} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Skeleton width="75%" height={14} borderRadius={4} />
              <Skeleton width="90%" height={12} borderRadius={4} style={{ marginTop: 6 }} />
              <Skeleton width={60} height={10} borderRadius={4} style={{ marginTop: 4 }} />
            </View>
          </SkeletonCard>
        ))}
      </ScrollView>
    </View>
  );
};

// ============================================
// SETTINGS SKELETON
// ============================================

export const SettingsSkeleton: React.FC = () => {
  return (
    <View style={skeletonStyles.container}>
      {/* Header Skeleton - Matches actual header with pattern (back button, center title, placeholder) */}
      <View style={skeletonStyles.settingsHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[skeletonStyles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[skeletonStyles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          {/* Back Button */}
          <Skeleton width={50} height={50} borderRadius={16} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />

          {/* Center Title and Subtitle */}
          <View style={skeletonStyles.headerCenter}>
            <Skeleton width={isSmallScreen ? 100 : 120} height={isSmallScreen ? 22 : 26} borderRadius={6} style={{ backgroundColor: 'rgba(255,255,255,0.3)', marginBottom: 4 }} />
            <Skeleton width={isSmallScreen ? 180 : 220} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>

          {/* Placeholder for right side */}
          <View style={skeletonStyles.placeholder}>
            <Skeleton width={50} height={50} borderRadius={16} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
          </View>
        </View>
      </View>

      {/* ScrollView Content - Matches actual ScrollView structure */}
      <ScrollView
        style={skeletonStyles.settingsScrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={skeletonStyles.settingsScrollContent}
      >
        {/* Profile Section Skeleton - Matches actual profile card (horizontal layout) */}
        <View style={skeletonStyles.settingsScreenSection}>
          <Skeleton width={isSmallScreen ? 60 : 70} height={14} borderRadius={4} style={{ marginBottom: 12, marginLeft: 4 }} />
          <SkeletonCard style={skeletonStyles.profileCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
              {/* Avatar */}
              <View style={skeletonStyles.avatarContainer}>
                <Skeleton width={isSmallScreen ? 56 : 64} height={isSmallScreen ? 56 : 64} borderRadius={isSmallScreen ? 28 : 32} />
                {/* Badge placeholder */}
                <View style={{ position: 'absolute', bottom: 0, right: 0 }}>
                  <Skeleton width={isSmallScreen ? 16 : 18} height={isSmallScreen ? 16 : 18} borderRadius={isSmallScreen ? 8 : 9} />
                </View>
              </View>

              {/* Profile Info */}
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width={isSmallScreen ? 120 : 140} height={isSmallScreen ? 16 : 18} borderRadius={4} />
                <Skeleton width={isSmallScreen ? 160 : 180} height={isSmallScreen ? 12 : 14} borderRadius={4} style={{ marginTop: 4 }} />
              </View>

              {/* Chevron */}
              <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={4} />
            </View>
          </SkeletonCard>
        </View>

        {/* Store Setup Section Skeleton */}
        <View style={skeletonStyles.settingsGroup}>
          <Skeleton width={isSmallScreen ? 90 : 100} height={14} borderRadius={4} style={{ marginBottom: 12, marginLeft: 4 }} />
          {[1, 2].map((index) => (
            <SkeletonCard key={index} style={skeletonStyles.settingsItem}>
              <View style={skeletonStyles.settingsItemContent}>
                <Skeleton width={isSmallScreen ? 40 : 44} height={isSmallScreen ? 40 : 44} borderRadius={isSmallScreen ? 12 : 14} />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Skeleton width={isSmallScreen ? 100 : 120} height={isSmallScreen ? 16 : 17} borderRadius={4} />
                  <Skeleton width={isSmallScreen ? 180 : 200} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4 }} />
                </View>
                <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={4} />
              </View>
            </SkeletonCard>
          ))}
        </View>

        {/* App Preferences Section Skeleton */}
        <View style={skeletonStyles.settingsGroup}>
          <Skeleton width={isSmallScreen ? 120 : 140} height={14} borderRadius={4} style={{ marginBottom: 12, marginLeft: 4 }} />
          {/* Regular Settings Item */}
          <SkeletonCard style={skeletonStyles.settingsItem}>
            <View style={skeletonStyles.settingsItemContent}>
              <Skeleton width={isSmallScreen ? 40 : 44} height={isSmallScreen ? 40 : 44} borderRadius={isSmallScreen ? 12 : 14} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width={isSmallScreen ? 100 : 120} height={isSmallScreen ? 16 : 17} borderRadius={4} />
                <Skeleton width={isSmallScreen ? 160 : 180} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4 }} />
              </View>
              <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={4} />
            </View>
          </SkeletonCard>
          {/* Toggle Item */}
          <SkeletonCard style={skeletonStyles.settingsItem}>
            <View style={skeletonStyles.settingsItemContent}>
              <Skeleton width={isSmallScreen ? 40 : 44} height={isSmallScreen ? 40 : 44} borderRadius={isSmallScreen ? 12 : 14} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width={isSmallScreen ? 130 : 150} height={isSmallScreen ? 16 : 17} borderRadius={4} />
                <Skeleton width={isSmallScreen ? 180 : 200} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4 }} />
              </View>
              <Skeleton width={isSmallScreen ? 44 : 48} height={isSmallScreen ? 24 : 26} borderRadius={isSmallScreen ? 12 : 13} />
            </View>
          </SkeletonCard>
        </View>

        {/* Support Section Skeleton */}
        <View style={skeletonStyles.settingsGroup}>
          <Skeleton width={isSmallScreen ? 70 : 80} height={14} borderRadius={4} style={{ marginBottom: 12, marginLeft: 4 }} />
          {[1, 2, 3, 4, 5].map((index) => (
            <SkeletonCard key={index} style={skeletonStyles.settingsItem}>
              <View style={skeletonStyles.settingsItemContent}>
                <Skeleton width={isSmallScreen ? 40 : 44} height={isSmallScreen ? 40 : 44} borderRadius={isSmallScreen ? 12 : 14} />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Skeleton width={isSmallScreen ? 100 : 120} height={isSmallScreen ? 16 : 17} borderRadius={4} />
                  {index <= 3 && (
                    <Skeleton width={isSmallScreen ? 140 : 160} height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginTop: 4 }} />
                  )}
                </View>
                <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={4} />
              </View>
            </SkeletonCard>
          ))}
        </View>

        {/* Account Actions Section Skeleton */}
        <View style={skeletonStyles.accountActionsSection}>
          <SkeletonCard style={skeletonStyles.logoutButton}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={4} />
              <Skeleton width={isSmallScreen ? 60 : 80} height={isSmallScreen ? 16 : 18} borderRadius={4} style={{ marginLeft: 12 }} />
            </View>
          </SkeletonCard>
          <SkeletonCard style={skeletonStyles.deleteAccountButton}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={4} />
              <Skeleton width={isSmallScreen ? 100 : 120} height={isSmallScreen ? 16 : 18} borderRadius={4} style={{ marginLeft: 12 }} />
            </View>
          </SkeletonCard>
        </View>

        {/* Version Text Skeleton */}
        <Skeleton width={isSmallScreen ? 140 : 160} height={12} borderRadius={4} style={{ alignSelf: 'center', marginTop: 16, marginBottom: 8 }} />

        {/* Bottom Spacer */}
        <View style={skeletonStyles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

// ============================================
// APP INITIALIZATION SKELETON
// ============================================

export const AppSkeleton: React.FC = () => {
  return (
    <View style={skeletonStyles.container}>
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
    </View>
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
    <View style={skeletonStyles.container}>
      {/* Header Skeleton */}
      <View style={skeletonStyles.storeSetupHeader}>
        <View style={skeletonStyles.headerPattern}>
          <View style={[skeletonStyles.headerCircle, { top: -50, right: -30 }]} />
        </View>
        <View style={skeletonStyles.headerContent}>
          <Skeleton width={50} height={50} borderRadius={16} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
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
    </View>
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

export interface ProductCardSkeletonProps {
  variant?: 'grid' | 'list';
  isUnwrapped?: boolean;
  invSx?: number;
  invTilePadX?: number;
  invTileImageWellW?: number;
  invTileImageWellH?: number;
}

export const ProductCardSkeleton: React.FC<ProductCardSkeletonProps> = ({
  variant = 'grid',
  isUnwrapped = false,
  invSx,
  invTilePadX,
  invTileImageWellW,
  invTileImageWellH,
}) => {
  const sx = invSx ?? (isSmallScreen ? 0.9 : 1.0);

  if (variant === 'list') {
    const listContent = (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {/* Thumbnail Image Placeholder */}
        <View
          style={{
            width: 60 * sx,
            height: 60 * sx,
            borderRadius: 10 * sx,
            borderWidth: 1,
            borderColor: '#f8f8f8',
            backgroundColor: '#ffffff',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Skeleton
            width={46.685 * sx}
            height={46.685 * sx}
            borderRadius={6 * sx}
          />
        </View>

        {/* Text/Details Placeholder */}
        <View style={{ flex: 1, marginLeft: 10 * sx, justifyContent: 'center' }}>
          <Skeleton
            width="78%"
            height={14 * sx}
            borderRadius={3 * sx}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 4 * sx }}>
            <Skeleton
              width="45%"
              height={12 * sx}
              borderRadius={3 * sx}
            />
            <View
              style={{
                width: 3 * sx,
                height: 3 * sx,
                borderRadius: 1.5 * sx,
                backgroundColor: '#e6e6e6',
                marginHorizontal: 5 * sx,
              }}
            />
            <Skeleton
              width="25%"
              height={12 * sx}
              borderRadius={3 * sx}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 * sx }}>
            <Skeleton
              width={40 * sx}
              height={12 * sx}
              borderRadius={3 * sx}
            />
          </View>
        </View>
      </View>
    );

    if (isUnwrapped) {
      return listContent;
    }

    return (
      <View
        style={{
          backgroundColor: '#ffffff',
          borderColor: '#f3f3f3',
          borderWidth: 1,
          borderRadius: 10 * sx,
          marginBottom: 10.7 * sx,
          overflow: 'hidden',
          padding: 12 * sx,
          shadowColor: '#e9e9e9',
          shadowOffset: { width: 15, height: 20 },
          shadowOpacity: 0.62,
          shadowRadius: 45,
          elevation: 4,
        }}
      >
        {listContent}
      </View>
    );
  }

  // Grid variant layout
  const tilePadX = invTilePadX ?? (isSmallScreen ? 10 : 14);
  const tileImageWellW = invTileImageWellW ?? (isSmallScreen ? 120 : 140);
  const tileImageWellH = invTileImageWellH ?? (isSmallScreen ? 108 : 120);
  const tileImageInset = tileImageWellW * (110.272 / 167.381);

  const gridContent = (
    <View style={{ width: '100%' }}>
      {/* Thumbnail area */}
      <View style={{ paddingHorizontal: tilePadX, paddingTop: 12 * sx }}>
        <View style={{ position: 'relative', alignSelf: 'center' }}>
          <View
            style={{
              width: tileImageWellW,
              height: tileImageWellH,
              borderRadius: 12 * sx,
              borderWidth: 1,
              borderColor: '#f8f8f8',
              backgroundColor: '#ffffff',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Skeleton
              width={tileImageInset}
              height={tileImageInset}
              borderRadius={8 * sx}
            />
          </View>
        </View>
      </View>

      {/* Details Area */}
      <View style={{ paddingHorizontal: tilePadX, marginTop: 10 * sx }}>
        {/* Status indicator row */}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Skeleton
            width={6 * sx}
            height={6 * sx}
            borderRadius={3 * sx}
            style={{ marginRight: 6 * sx }}
          />
          <Skeleton
            width={50 * sx}
            height={12 * sx}
            borderRadius={3 * sx}
          />
        </View>

        {/* Product details and stock */}
        <View style={{ marginTop: 10 * sx }}>
          <Skeleton
            width="88%"
            height={12 * sx}
            borderRadius={3 * sx}
          />
          <Skeleton
            width="64%"
            height={12 * sx}
            borderRadius={3 * sx}
            style={{ marginTop: 6 * sx }}
          />
        </View>
      </View>

      {/* Controls / Footer */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          width: '100%',
          height: 44 * sx,
          marginTop: 14 * sx,
          borderTopWidth: 1,
          borderTopColor: '#f3f3f3',
        }}
      >
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={18 * sx} height={18 * sx} borderRadius={9 * sx} />
        </View>
        <View style={{ width: StyleSheet.hairlineWidth, height: 28 * sx, backgroundColor: '#e6e6e6' }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={45 * sx} height={12 * sx} borderRadius={3 * sx} />
        </View>
        <View style={{ width: StyleSheet.hairlineWidth, height: 28 * sx, backgroundColor: '#e6e6e6' }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={18 * sx} height={18 * sx} borderRadius={9 * sx} />
        </View>
      </View>
    </View>
  );

  if (isUnwrapped) {
    return gridContent;
  }

  return (
    <View
      style={{
        width: '100%',
        borderRadius: 10 * sx,
        borderWidth: 1,
        borderColor: '#f3f3f3',
        backgroundColor: '#ffffff',
        overflow: 'hidden',
        shadowColor: '#e9e9e9',
        shadowOffset: { width: 15, height: 20 },
        shadowOpacity: 0.25,
        shadowRadius: 45,
        elevation: 4,
      }}
    >
      {gridContent}
    </View>
  );
};

// ============================================
// INVENTORY LIST SKELETON (grid / list — render-only)
// ============================================

export interface InventoryListSkeletonProps {
  variant?: 'grid' | 'list';
  count?: number;
  invSx?: number;
  invInsetX?: number;
  invTileGap?: number;
  invTileRowGap?: number;
  invTileColW?: number;
  invTilePadX?: number;
  invTileImageWellW?: number;
  invTileImageWellH?: number;
}

export const InventoryListSkeleton: React.FC<InventoryListSkeletonProps> = ({
  variant = 'grid',
  count = 6,
  invSx,
  invInsetX,
  invTileGap,
  invTileRowGap,
  invTileColW,
  invTilePadX,
  invTileImageWellW,
  invTileImageWellH,
}) => {
  const sx = invSx ?? (isSmallScreen ? 0.9 : 1.0);
  const insetX = invInsetX ?? (isSmallScreen ? 14 : 18);
  const tileGap = invTileGap ?? (12 * sx);
  const tileRowGap = invTileRowGap ?? (12 * sx);
  const { width: windowW } = useWindowDimensions();
  const gridContentW = windowW - insetX * 2;
  const tileColW = invTileColW ?? (gridContentW - tileGap) / 2;

  if (variant === 'list') {
    return (
      <View style={{ flex: 1, paddingTop: 2 * sx }}>
        {Array.from({ length: count }, (_, i) => (
          <View
            key={i}
            style={{
              backgroundColor: '#ffffff',
              borderColor: '#f3f3f3',
              borderWidth: 1,
              borderRadius: 10 * sx,
              marginBottom: 10.7 * sx,
              overflow: 'hidden',
              shadowColor: '#e9e9e9',
              shadowOffset: { width: 15, height: 20 },
              shadowOpacity: 0.62,
              shadowRadius: 45,
              elevation: 4,
            }}
          >
            {/* Swiped/inner touch panel skeleton */}
            <View
              style={{
                paddingHorizontal: 12 * sx,
                paddingTop: 12 * sx,
                paddingBottom: 10 * sx,
              }}
            >
              <ProductCardSkeleton
                variant="list"
                isUnwrapped={true}
                invSx={sx}
              />
            </View>

            {/* Quick Actions Panel skeleton */}
            <View
              style={{
                flexDirection: 'row',
                borderTopWidth: 1,
                borderTopColor: '#f3f3f3',
                padding: 12 * sx,
                gap: 8 * sx,
              }}
            >
              <View
                style={{
                  flex: 1,
                  height: 40 * sx,
                  backgroundColor: '#FAFAFA',
                  borderRadius: 10 * sx,
                  borderWidth: 1,
                  borderColor: '#f3f3f3',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Skeleton width="60%" height={12 * sx} borderRadius={3 * sx} />
              </View>
              <View
                style={{
                  flex: 1.1,
                  height: 40 * sx,
                  backgroundColor: '#FAFAFA',
                  borderRadius: 10 * sx,
                  borderWidth: 1,
                  borderColor: '#f3f3f3',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Skeleton width="70%" height={12 * sx} borderRadius={3 * sx} />
              </View>
            </View>
          </View>
        ))}
      </View>
    );
  }

  const tilePadX = invTilePadX ?? (tileColW * 11.3095) / 190;
  const tileImageWellW = invTileImageWellW ?? tileColW - 2 * tilePadX;
  const tileImageWellH = invTileImageWellH ?? 120 * sx;
  const tileImageInset = Math.min(tileImageWellW, tileImageWellH) * 0.72;
  const tileHeight = 248.935 * sx;
  const rowCount = Math.ceil(count / 2);

  const renderGridTile = (index: number, marginRight = 0) => (
    <View
      key={index}
      style={{
        width: tileColW,
        marginRight,
        height: tileHeight,
        borderRadius: 10 * sx,
        borderWidth: 1,
        borderColor: '#f3f3f3',
        backgroundColor: '#ffffff',
        overflow: 'hidden',
        shadowColor: '#e9e9e9',
        shadowOffset: { width: 15, height: 20 },
        shadowOpacity: 0.25,
        shadowRadius: 45,
        elevation: 4,
      }}
    >
      <View style={{ paddingHorizontal: tilePadX, paddingTop: 12 * sx }}>
        <View
          style={{
            width: tileImageWellW,
            height: tileImageWellH,
            borderRadius: 12 * sx,
            borderWidth: 1,
            borderColor: '#f8f8f8',
            backgroundColor: '#ffffff',
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Skeleton width={tileImageInset} height={tileImageInset} borderRadius={8 * sx} />
        </View>
      </View>

      <View style={{ paddingHorizontal: tilePadX, marginTop: 10 * sx }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Skeleton width={5 * sx} height={5 * sx} borderRadius={2.5 * sx} style={{ marginRight: 6 * sx }} />
          <Skeleton width={50 * sx} height={12 * sx} borderRadius={3 * sx} />
        </View>
        <View style={{ marginTop: 10 * sx }}>
          <Skeleton width="88%" height={12 * sx} borderRadius={3 * sx} />
          <Skeleton width="64%" height={12 * sx} borderRadius={3 * sx} style={{ marginTop: 6 * sx }} />
        </View>
      </View>

      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          flexDirection: 'row',
          alignItems: 'center',
          height: 44 * sx,
          borderTopWidth: 1,
          borderTopColor: '#e6e6e6',
        }}
      >
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={18 * sx} height={18 * sx} borderRadius={9 * sx} />
        </View>
        <View style={{ width: StyleSheet.hairlineWidth, height: 28 * sx, backgroundColor: '#e6e6e6' }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={45 * sx} height={12 * sx} borderRadius={3 * sx} />
        </View>
        <View style={{ width: StyleSheet.hairlineWidth, height: 28 * sx, backgroundColor: '#e6e6e6' }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={18 * sx} height={18 * sx} borderRadius={9 * sx} />
        </View>
      </View>
    </View>
  );

  return (
    <View style={{ width: '100%', paddingTop: 2 * sx }}>
      {Array.from({ length: rowCount }, (_, rowIdx) => {
        const leftIdx = rowIdx * 2;
        const rightIdx = leftIdx + 1;
        const hasRight = rightIdx < count;
        return (
          <View
            key={rowIdx}
            style={{
              flexDirection: 'row',
              marginBottom: rowIdx < rowCount - 1 ? tileRowGap : 0,
            }}
          >
            {renderGridTile(leftIdx, hasRight ? tileGap : 0)}
            {hasRight ? renderGridTile(rightIdx) : null}
          </View>
        );
      })}
    </View>
  );
};

// ============================================
// DASHBOARD SECTION SKELETONS (Figma-aligned, render-only)
// ============================================

const DASHBOARD_HEADER_SKEL = 'rgba(255,255,255,0.24)';

export const DashboardHeaderGreetingSkeleton: React.FC<{
  avatarSize: number;
  bellW: number;
  bellH: number;
  textGap: number;
  hiLineW: number;
  hiLineH: number;
  subLineW: number;
  subLineH: number;
  subLineMarginTop: number;
}> = ({
  avatarSize,
  bellW,
  bellH,
  textGap,
  hiLineW,
  hiLineH,
  subLineW,
  subLineH,
  subLineMarginTop,
}) => (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Skeleton
        width={avatarSize}
        height={avatarSize}
        borderRadius={avatarSize / 2}
        style={{ backgroundColor: DASHBOARD_HEADER_SKEL }}
      />
      <View style={{ flex: 1, marginLeft: textGap }}>
        <Skeleton width={hiLineW} height={hiLineH} borderRadius={6} style={{ backgroundColor: DASHBOARD_HEADER_SKEL }} />
        <Skeleton
          width={subLineW}
          height={subLineH}
          borderRadius={4}
          style={{ marginTop: subLineMarginTop, backgroundColor: 'rgba(255,255,255,0.18)' }}
        />
      </View>
      <Skeleton
        width={bellW}
        height={bellH}
        borderRadius={bellH / 2}
        style={{ marginLeft: textGap - 4, backgroundColor: DASHBOARD_HEADER_SKEL }}
      />
    </View>
  );

export const DashboardHeaderBannerSkeleton: React.FC<{
  width: number;
  height: number;
  borderRadius: number;
}> = ({ width, height, borderRadius }) => (
  <Skeleton width={width} height={height} borderRadius={borderRadius} style={{ backgroundColor: 'rgba(255,255,255,0.2)' }} />
);

export const DashboardHeaderPagerSkeleton: React.FC<{
  barW: number;
  dotH: number;
  gap: number;
  borderRadius: number;
}> = ({ barW, dotH, gap, borderRadius }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
    <Skeleton width={barW} height={dotH} borderRadius={borderRadius} style={{ backgroundColor: DASHBOARD_HEADER_SKEL }} />
    {[0, 1].map((i) => (
      <Skeleton
        key={i}
        width={dotH}
        height={dotH}
        borderRadius={borderRadius}
        style={{ marginLeft: gap, backgroundColor: 'rgba(255,255,255,0.16)' }}
      />
    ))}
  </View>
);

export const DashboardStatTileSkeleton: React.FC<{
  w: number;
  h: number;
  iconSize: number;
  padX: number;
  padTop: number;
  padBottom: number;
  valueToLabel: number;
  borderRadius: number;
}> = ({ w, h, iconSize, padX, padTop, padBottom, valueToLabel, borderRadius }) => (
  <View
    style={{
      width: w,
      height: h,
      borderRadius,
      borderWidth: 1,
      borderColor: '#f3f3f3',
      backgroundColor: '#ffffff',
      overflow: 'hidden',
    }}
  >
    <View style={{ flex: 1, paddingLeft: padX, paddingRight: padX, paddingTop: padTop, paddingBottom: padBottom }}>
      <Skeleton width={iconSize} height={iconSize} borderRadius={6} />
      <View style={{ marginTop: 'auto' }}>
        <Skeleton width={Math.round(w * 0.52)} height={18} borderRadius={4} />
        <Skeleton width={Math.round(w * 0.68)} height={12} borderRadius={4} style={{ marginTop: valueToLabel }} />
      </View>
    </View>
  </View>
);

export const DashboardStatRowSkeleton: React.FC<{
  cardW: number;
  cardH: number;
  iconSize: number;
  padX: number;
  padTop: number;
  padBottom: number;
  valueToLabel: number;
  gap: number;
  borderRadius: number;
  padHorizontal?: number;
  marginTop?: number;
}> = ({
  cardW,
  cardH,
  iconSize,
  padX,
  padTop,
  padBottom,
  valueToLabel,
  gap,
  borderRadius,
  padHorizontal = 0,
  marginTop = 0,
}) => (
    <View style={{ flexDirection: 'row', gap, paddingHorizontal: padHorizontal, marginTop, alignSelf: 'center' }}>
      {[0, 1, 2].map((i) => (
        <DashboardStatTileSkeleton
          key={i}
          w={cardW}
          h={cardH}
          iconSize={iconSize}
          padX={padX}
          padTop={padTop}
          padBottom={padBottom}
          valueToLabel={valueToLabel}
          borderRadius={borderRadius}
        />
      ))}
    </View>
  );

export const DashboardNewProductsRowSkeleton: React.FC<{
  cardW: number;
  cardH: number;
  imageWellH: number;
  gap: number;
  padX: number;
  borderRadius?: number;
}> = ({ cardW, cardH, imageWellH, gap, padX, borderRadius = 10 }) => (
  <View style={{ flexDirection: 'row', paddingHorizontal: padX, marginTop: 12, gap }}>
    {[0, 1].map((i) => (
      <View
        key={i}
        style={{
          width: cardW,
          height: cardH,
          borderRadius,
          borderWidth: 1,
          borderColor: '#f3f3f3',
          backgroundColor: '#ffffff',
          padding: 10,
          overflow: 'hidden',
        }}
      >
        <Skeleton width="100%" height={imageWellH} borderRadius={12} />
        <Skeleton width="88%" height={14} borderRadius={4} style={{ marginTop: 10 }} />
        <Skeleton width="64%" height={11} borderRadius={4} style={{ marginTop: 6 }} />
        <Skeleton width="100%" height={32} borderRadius={10} style={{ marginTop: 10 }} />
        <Skeleton width="100%" height={32} borderRadius={10} style={{ marginTop: 8 }} />
      </View>
    ))}
  </View>
);

export const DashboardInventoryListSkeleton: React.FC<{
  padX: number;
  count?: number;
}> = ({ padX, count = 3 }) => (
  <View style={{ paddingHorizontal: padX, marginTop: 8, marginBottom: 24 }}>
    {Array.from({ length: count }, (_, i) => (
      <View key={i} style={{ marginBottom: 10 }}>
        <ProductCardSkeleton variant="list" />
      </View>
    ))}
  </View>
);

// ============================================
// PURCHASE HISTORY LIST SKELETON (Figma transaction cards)
// ============================================

function phListU(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function phListCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

export const PurchaseHistoryListSkeleton: React.FC<{
  contentW: number;
  padX: number;
  sx: number;
  count?: number;
}> = ({ contentW, padX, sx, count = 4 }) => (
  <View style={{ paddingHorizontal: padX, paddingBottom: phListU(24, sx) }}>
    {Array.from({ length: count }, (_, i) => (
      <View
        key={i}
        style={[
          {
            marginBottom: phListU(16, sx),
            width: contentW,
            alignSelf: 'center',
            backgroundColor: '#ffffff',
            borderRadius: phListU(10, sx),
            borderWidth: 1,
            borderColor: '#f3f3f3',
            padding: phListU(12, sx),
          },
          phListCardShadow(),
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Skeleton width={phListU(45, sx)} height={phListU(45, sx)} borderRadius={phListU(10, sx)} />
          <View style={{ flex: 1, marginLeft: phListU(10, sx) }}>
            <Skeleton width={100} height={16} borderRadius={4} />
            <View style={{ flexDirection: 'row', marginTop: 8, gap: 8 }}>
              <Skeleton width={72} height={12} borderRadius={4} />
              <Skeleton width={48} height={12} borderRadius={4} />
            </View>
          </View>
          <Skeleton width={phListU(35, sx)} height={phListU(35, sx)} borderRadius={phListU(8, sx)} />
        </View>
      </View>
    ))}
  </View>
);

// ============================================
// SUPPORT CHAT CONTENT SKELETON (issue card + messages + input)
// ============================================

function supportChatU(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

export const SupportChatContentSkeleton: React.FC<{
  sx: number;
  insetX: number;
  footerBottomPad?: number;
}> = ({ sx, insetX, footerBottomPad = 0 }) => {
  const adminBubbleW = supportChatU(200, sx);
  const userBubbleW = supportChatU(99, sx);

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderBottomWidth: 1,
          borderColor: '#efefef',
          paddingHorizontal: insetX,
          paddingTop: supportChatU(22, sx),
          paddingBottom: supportChatU(14, sx),
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
          <Skeleton width={supportChatU(11, sx)} height={supportChatU(15, sx)} borderRadius={4} />
          <Skeleton
            width={supportChatU(120, sx)}
            height={supportChatU(14, sx)}
            borderRadius={4}
            style={{ marginLeft: supportChatU(8, sx), flex: 1 }}
          />
          <Skeleton width={supportChatU(72, sx)} height={supportChatU(12, sx)} borderRadius={4} />
        </View>
        <Skeleton
          width="85%"
          height={supportChatU(16, sx)}
          borderRadius={4}
          style={{ marginTop: supportChatU(4, sx) }}
        />
      </View>

      <View
        style={{
          flex: 1,
          backgroundColor: '#fafafa',
          paddingHorizontal: insetX,
          paddingTop: supportChatU(22, sx),
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: supportChatU(26, sx) }}>
          <Skeleton width={supportChatU(46, sx)} height={supportChatU(46, sx)} borderRadius={supportChatU(23, sx)} />
          <Skeleton
            width={adminBubbleW}
            height={supportChatU(98, sx)}
            borderRadius={supportChatU(10, sx)}
            style={{ marginLeft: supportChatU(8, sx), flex: 1 }}
          />
        </View>
        <View style={{ alignItems: 'flex-end', marginBottom: supportChatU(26, sx) }}>
          <Skeleton width={userBubbleW} height={supportChatU(63, sx)} borderRadius={supportChatU(10, sx)} />
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: insetX,
          paddingTop: supportChatU(12, sx),
          paddingBottom: footerBottomPad,
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#efefef',
        }}
      >
        <Skeleton
          height={supportChatU(60, sx)}
          borderRadius={supportChatU(30, sx)}
          style={{ flex: 1 }}
        />
        <Skeleton
          width={supportChatU(62, sx)}
          height={supportChatU(60, sx)}
          borderRadius={supportChatU(30, sx)}
          style={{ marginLeft: supportChatU(12, sx) }}
        />
      </View>
    </View>
  );
};

// ============================================
// STORE SETUP AUTH SKELETON (wizard form fields while session loads)
// ============================================

export const StoreSetupAuthSkeleton: React.FC<{ padX?: number }> = ({ padX = 20 }) => (
  <View style={{ paddingHorizontal: padX, paddingTop: 24 }}>
    <Skeleton width={100} height={16} borderRadius={4} style={{ marginBottom: 16 }} />
    <SkeletonCard style={{ padding: 16, marginBottom: 12 }}>
      <Skeleton width={80} height={14} borderRadius={4} />
      <Skeleton width="100%" height={48} borderRadius={8} style={{ marginTop: 8 }} />
    </SkeletonCard>
    <SkeletonCard style={{ padding: 16, marginBottom: 12 }}>
      <Skeleton width={60} height={14} borderRadius={4} />
      <Skeleton width="100%" height={48} borderRadius={8} style={{ marginTop: 8 }} />
    </SkeletonCard>
    <Skeleton width={120} height={16} borderRadius={4} style={{ marginTop: 24, marginBottom: 12 }} />
    <SkeletonCard style={{ padding: 16 }}>
      <Skeleton width={70} height={14} borderRadius={4} />
      <Skeleton width="100%" height={80} borderRadius={8} style={{ marginTop: 8 }} />
    </SkeletonCard>
  </View>
);

// ============================================
// SELF CART LIST SKELETON (perfectly matching list and grid modes)
// ============================================

function selfCartU(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function selfCartCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

function selfCartTileCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

export const SelfCartListSkeleton: React.FC<{
  variant?: 'grid' | 'list';
  count?: number;
}> = ({ variant = 'grid', count = 6 }) => {
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / 428;

  const contentW = selfCartU(385, sx);
  const insetX = selfCartU(22.03, sx);
  const tileGap = selfCartU(10.09, sx);
  const tileRowGap = selfCartU(9.745, sx);

  const gridContentW = screenW - insetX * 2;
  const tileColW = (gridContentW - tileGap) / 2;
  const tilePadX = (tileColW * 11.3095) / 190;
  const tileImageWellW = tileColW - 2 * tilePadX;
  const tileImageWellH = selfCartU(120, sx);
  const tileImageInset = tileImageWellW * (167.381 / 190);

  if (variant === 'list') {
    return (
      <View style={{ width: '100%', paddingTop: selfCartU(8, sx) }}>
        {Array.from({ length: count }).map((_, i) => (
          <View
            key={i}
            style={[
              {
                width: contentW,
                height: selfCartU(90, sx),
                borderRadius: selfCartU(10, sx),
                borderWidth: 1,
                borderColor: '#f3f3f3',
                backgroundColor: '#ffffff',
                marginBottom: selfCartU(10, sx),
                paddingVertical: selfCartU(14, sx),
                paddingHorizontal: selfCartU(14, sx),
                flexDirection: 'row',
                alignItems: 'center',
              },
              selfCartCardShadow(),
            ]}
          >
            {/* Left Image Thumbnail Placeholder */}
            <View
              style={{
                width: selfCartU(60, sx),
                height: selfCartU(60, sx),
                borderRadius: selfCartU(10, sx),
                borderWidth: 1,
                borderColor: '#f8f8f8',
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Skeleton
                width={selfCartU(46.685, sx)}
                height={selfCartU(46.685, sx)}
                borderRadius={selfCartU(6, sx)}
              />
            </View>

            {/* Title / Category text placeholders */}
            <View style={{ flex: 1, marginLeft: selfCartU(10, sx), marginRight: selfCartU(8, sx), justifyContent: 'center' }}>
              <Skeleton width="85%" height={selfCartU(14, sx)} borderRadius={selfCartU(4, sx)} />
              <Skeleton width="55%" height={selfCartU(12, sx)} borderRadius={selfCartU(4, sx)} style={{ marginTop: selfCartU(6, sx) }} />
            </View>

            {/* Quantity box placeholder */}
            <View
              style={{
                width: selfCartU(90, sx),
                height: selfCartU(35, sx),
                borderRadius: selfCartU(6, sx),
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: '#e6e6e6',
                paddingHorizontal: selfCartU(4, sx),
              }}
            >
              <Skeleton width={selfCartU(18, sx)} height={selfCartU(18, sx)} borderRadius={selfCartU(4, sx)} />
              <Skeleton width={selfCartU(20, sx)} height={selfCartU(14, sx)} borderRadius={selfCartU(4, sx)} />
              <Skeleton width={selfCartU(18, sx)} height={selfCartU(18, sx)} borderRadius={selfCartU(4, sx)} />
            </View>
          </View>
        ))}
      </View>
    );
  }

  const tileHeight = selfCartU(248.935, sx);
  const rowCount = Math.ceil(count / 2);

  const renderGridTile = (index: number, marginRight = 0) => (
    <View
      key={index}
      style={[
        {
          width: tileColW,
          marginRight,
          height: tileHeight,
          borderRadius: selfCartU(10, sx),
          borderWidth: 1,
          borderColor: '#f3f3f3',
          backgroundColor: '#ffffff',
          overflow: 'hidden',
        },
        selfCartTileCardShadow(),
      ]}
    >
      <View style={{ paddingHorizontal: tilePadX, paddingTop: selfCartU(12, sx) }}>
        <View
          style={{
            width: tileImageWellW,
            height: tileImageWellH,
            borderRadius: selfCartU(12, sx),
            borderWidth: 1,
            borderColor: '#f8f8f8',
            backgroundColor: '#ffffff',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Skeleton
            width={tileImageInset}
            height={tileImageInset}
            borderRadius={selfCartU(8, sx)}
          />
        </View>
      </View>

      <View style={{ paddingHorizontal: tilePadX, marginTop: selfCartU(10, sx) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Skeleton width={selfCartU(5, sx)} height={selfCartU(5, sx)} borderRadius={selfCartU(2.5, sx)} style={{ marginRight: selfCartU(6, sx) }} />
          <Skeleton width={selfCartU(50, sx)} height={selfCartU(12, sx)} borderRadius={selfCartU(3, sx)} />
        </View>
        <View style={{ marginTop: selfCartU(10, sx) }}>
          <Skeleton width="85%" height={selfCartU(12, sx)} borderRadius={selfCartU(3, sx)} />
          <Skeleton width="60%" height={selfCartU(12, sx)} borderRadius={selfCartU(3, sx)} style={{ marginTop: selfCartU(6, sx) }} />
        </View>
      </View>

      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          flexDirection: 'row',
          alignItems: 'center',
          width: '100%',
          height: selfCartU(44, sx),
          borderTopWidth: 1,
          borderTopColor: '#e6e6e6',
        }}
      >
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={selfCartU(14, sx)} height={selfCartU(14, sx)} borderRadius={selfCartU(4, sx)} />
        </View>
        <View style={{ width: StyleSheet.hairlineWidth, height: selfCartU(28, sx), backgroundColor: '#e6e6e6' }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={selfCartU(45, sx)} height={selfCartU(12, sx)} borderRadius={selfCartU(3, sx)} />
        </View>
        <View style={{ width: StyleSheet.hairlineWidth, height: selfCartU(28, sx), backgroundColor: '#e6e6e6' }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Skeleton width={selfCartU(14, sx)} height={selfCartU(14, sx)} borderRadius={selfCartU(4, sx)} />
        </View>
      </View>
    </View>
  );

  return (
    <View style={{ width: '100%', paddingTop: selfCartU(8, sx) }}>
      {Array.from({ length: rowCount }, (_, rowIdx) => {
        const leftIdx = rowIdx * 2;
        const rightIdx = leftIdx + 1;
        const hasRight = rightIdx < count;
        return (
          <View
            key={rowIdx}
            style={{
              flexDirection: 'row',
              marginBottom: rowIdx < rowCount - 1 ? tileRowGap : 0,
            }}
          >
            {renderGridTile(leftIdx, hasRight ? tileGap : 0)}
            {hasRight ? renderGridTile(rightIdx) : null}
          </View>
        );
      })}
    </View>
  );
};

// ============================================
// QUICK ADD — category list & product pick skeletons
// ============================================

function quickAddU(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

export const QuickAddCategoryListSkeleton: React.FC<{
  sx: number;
  contentW: number;
  count?: number;
}> = ({ sx, contentW, count = 6 }) => (
  <View style={{ width: contentW, alignSelf: 'center' }}>
    {Array.from({ length: count }).map((_, i) => (
      <View
        key={i}
        style={{
          width: contentW,
          minHeight: quickAddU(81, sx),
          borderRadius: quickAddU(10, sx),
          borderWidth: 1,
          borderColor: '#efefef',
          backgroundColor: '#ffffff',
          paddingVertical: quickAddU(10, sx),
          paddingHorizontal: quickAddU(12, sx),
          marginBottom: i < count - 1 ? quickAddU(10, sx) : 0,
          flexDirection: 'row',
          alignItems: 'center',
          shadowColor: '#e9e9e9',
          shadowOffset: { width: 15, height: 20 },
          shadowOpacity: 0.43,
          shadowRadius: 45,
          elevation: 5,
        }}
      >
        <View
          style={{
            width: quickAddU(60, sx),
            height: quickAddU(60, sx),
            borderRadius: quickAddU(10, sx),
            borderWidth: 1,
            borderColor: '#f3f3f3',
            marginRight: quickAddU(12, sx),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Skeleton width={quickAddU(32, sx)} height={quickAddU(32, sx)} borderRadius={quickAddU(8, sx)} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Skeleton width="72%" height={quickAddU(16, sx)} borderRadius={quickAddU(4, sx)} />
          <Skeleton
            width="48%"
            height={quickAddU(12, sx)}
            borderRadius={quickAddU(4, sx)}
            style={{ marginTop: quickAddU(6, sx) }}
          />
        </View>
        <Skeleton width={quickAddU(22, sx)} height={quickAddU(22, sx)} borderRadius={quickAddU(6, sx)} />
      </View>
    ))}
  </View>
);

export const QuickAddProductListSkeleton: React.FC<{
  sx: number;
  contentW: number;
  count?: number;
}> = ({ sx, contentW, count = 5 }) => (
  <View style={{ width: contentW, alignSelf: 'center' }}>
    {Array.from({ length: count }).map((_, i) => (
      <View
        key={i}
        style={{
          width: contentW,
          minHeight: quickAddU(90, sx),
          borderRadius: quickAddU(10, sx),
          borderWidth: 1,
          borderColor: '#f3f3f3',
          backgroundColor: '#ffffff',
          paddingHorizontal: quickAddU(14, sx),
          paddingVertical: quickAddU(13, sx),
          marginBottom: quickAddU(12, sx),
          flexDirection: 'row',
          alignItems: 'center',
          shadowColor: '#e9e9e9',
          shadowOffset: { width: 15, height: 20 },
          shadowOpacity: 0.43,
          shadowRadius: 45,
          elevation: 4,
        }}
      >
        <Skeleton
          width={quickAddU(20, sx)}
          height={quickAddU(20, sx)}
          borderRadius={quickAddU(4, sx)}
          style={{ marginRight: quickAddU(12, sx) }}
        />
        <View
          style={{
            width: quickAddU(46, sx),
            height: quickAddU(46, sx),
            borderRadius: quickAddU(8, sx),
            borderWidth: 1,
            borderColor: '#f8f8f8',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: quickAddU(10, sx),
          }}
        >
          <Skeleton width={quickAddU(36, sx)} height={quickAddU(36, sx)} borderRadius={quickAddU(6, sx)} />
        </View>
        <View style={{ flex: 1, marginRight: quickAddU(8, sx) }}>
          <Skeleton width="88%" height={quickAddU(14, sx)} borderRadius={quickAddU(4, sx)} />
          <Skeleton
            width="55%"
            height={quickAddU(12, sx)}
            borderRadius={quickAddU(4, sx)}
            style={{ marginTop: quickAddU(6, sx) }}
          />
        </View>
        <Skeleton width={quickAddU(90, sx)} height={quickAddU(35, sx)} borderRadius={quickAddU(6, sx)} />
      </View>
    ))}
  </View>
);

// ============================================
// STYLES
// ============================================

const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  // Card Styles
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#15803d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  // Dashboard Header
  dashboardHeader: {
    backgroundColor: '#166534',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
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
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 12,
  },
  placeholder: {
    width: 50,
  },

  // Stats Section
  statsSection: {
    paddingHorizontal: isSmallScreen ? 12 : 16,
    marginTop: isSmallScreen ? 4 : 6,
    marginBottom: isSmallScreen ? 6 : 8,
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
    backgroundColor: '#15803d',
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
    backgroundColor: '#166534',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },

  // Search Section
  searchSection: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginTop: isSmallScreen ? 14 : 18,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: isSmallScreen ? 12 : 16,
    paddingVertical: isSmallScreen ? 12 : 14,
    borderRadius: isSmallScreen ? 12 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1.5,
    borderColor: '#F3F4F6',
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
    flex: 1,
    marginTop: isSmallScreen ? 12 : 16,
  },
  productListContent: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    paddingBottom: isSmallScreen ? 90 : 110,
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
  // Grid Container and Cards (for Inventory)
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: isSmallScreen ? 10 : 12,
    paddingHorizontal: isSmallScreen ? 14 : 18,
  },
  gridCard: {
    width: isSmallScreen ? '47.5%' : '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: isSmallScreen ? 16 : 20,
    marginBottom: isSmallScreen ? 12 : 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 5,
    borderWidth: 1.25,
    borderColor: '#E5E7EB',
  },
  inventoryListSkeletonList: {
    width: '100%',
  },
  inventoryListSkeletonListRow: {
    marginBottom: isSmallScreen ? 10 : 12,
  },
  cardImageContainer: {
    backgroundColor: '#F9FAFB',
    paddingVertical: isSmallScreen ? 16 : 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    height: isSmallScreen ? 120 : 140,
    width: '100%',
  },
  cardContent: {
    padding: isSmallScreen ? 12 : 14,
    paddingTop: isSmallScreen ? 12 : 16,
  },
  quickControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: isSmallScreen ? 8 : 10,
    paddingHorizontal: isSmallScreen ? 10 : 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: isSmallScreen ? 6 : 8,
  },

  // Cart Header
  cartHeader: {
    backgroundColor: '#166534',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },

  // ScrollView Styles
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    paddingBottom: isSmallScreen ? 90 : 110,
    paddingTop: isSmallScreen ? 8 : 12,
  },

  // Product Grid
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  cartProductCard: {
    width: isSmallScreen ? '47.5%' : '48%',
    marginBottom: isSmallScreen ? 10 : 12,
    padding: isSmallScreen ? 10 : 12,
    borderRadius: isSmallScreen ? 14 : 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  productImagePlaceholder: {
    backgroundColor: '#F9FAFB',
    paddingVertical: isSmallScreen ? 10 : 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: isSmallScreen ? 80 : 95,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    marginBottom: isSmallScreen ? 8 : 10,
  },
  productInfo: {
    paddingHorizontal: isSmallScreen ? 10 : 12,
    paddingTop: isSmallScreen ? 8 : 10,
    paddingBottom: isSmallScreen ? 10 : 12,
  },
  productMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: isSmallScreen ? 3 : 4,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: isSmallScreen ? 10 : 14,
    gap: isSmallScreen ? 8 : 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: isSmallScreen ? 12 : 16,
    paddingVertical: isSmallScreen ? 10 : 12,
    borderRadius: isSmallScreen ? 10 : 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1.5,
    borderColor: '#F3F4F6',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: isSmallScreen ? 10 : 12,
    padding: isSmallScreen ? 2 : 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1.5,
    borderColor: '#F3F4F6',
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

  // Notifications
  notificationsScrollView: {
    flex: 1,
  },
  notificationsHeader: {
    backgroundColor: '#166534',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },
  notificationsList: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    paddingTop: 16,
    paddingBottom: 100,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
  },

  // Purchase History Header
  purchaseHeader: {
    backgroundColor: '#166534',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: isSmallScreen ? 14 : 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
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
    backgroundColor: '#166534',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    position: 'relative',
    overflow: 'hidden',
  },

  // ScrollView for Settings
  settingsScrollView: {
    flex: 1,
  },
  settingsScrollContent: {
    paddingBottom: isSmallScreen ? 90 : 110,
  },

  // Settings screen section (Profile and other sections)
  settingsScreenSection: {
    marginTop: isSmallScreen ? 18 : 24,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginBottom: 20,
  },
  profileSection: {
    marginTop: isSmallScreen ? 18 : 24,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginBottom: 20,
  },
  profileCard: {
    padding: isSmallScreen ? 14 : 16,
    borderRadius: 20,
  },
  avatarContainer: {
    position: 'relative',
  },

  // Settings Group
  settingsGroup: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginBottom: 20,
  },
  settingsItem: {
    marginBottom: 10,
    padding: isSmallScreen ? 12 : 14,
    borderRadius: 14,
  },
  settingsItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Account Actions Section
  accountActionsSection: {
    paddingHorizontal: isSmallScreen ? 14 : 18,
    marginTop: 8,
    marginBottom: 20,
    gap: isSmallScreen ? 10 : 12,
  },
  logoutButton: {
    padding: isSmallScreen ? 14 : 16,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FEE2E2',
  },
  deleteAccountButton: {
    padding: isSmallScreen ? 14 : 16,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FEE2E2',
  },
  bottomSpacer: {
    height: isSmallScreen ? 20 : 24,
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
    backgroundColor: '#15803d',
  },

  // Product Card Skeletons
  listProductCard: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 16,
  },
  gridProductImage: {
    backgroundColor: '#F9FAFB',
    paddingVertical: isSmallScreen ? 14 : 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  gridProductContent: {
    paddingHorizontal: isSmallScreen ? 10 : 14,
    paddingVertical: isSmallScreen ? 10 : 12,
  },
  gridProductFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: isSmallScreen ? 6 : 8,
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
    shadowColor: '#15803d',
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
    backgroundColor: '#15803d',
  },

  // Store Setup Skeleton
  storeSetupHeader: {
    backgroundColor: '#166534',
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
  NotificationsSkeleton,
  SettingsSkeleton,
  StoreSetupSkeleton,
  InlineSkeleton,
  ProductCardSkeleton,
  InventoryListSkeleton,
  DashboardHeaderGreetingSkeleton,
  DashboardHeaderBannerSkeleton,
  DashboardHeaderPagerSkeleton,
  DashboardStatTileSkeleton,
  DashboardStatRowSkeleton,
  DashboardNewProductsRowSkeleton,
  DashboardInventoryListSkeleton,
  PurchaseHistoryListSkeleton,
  SupportChatContentSkeleton,
  StoreSetupAuthSkeleton,
  SelfCartListSkeleton,
  QuickAddCategoryListSkeleton,
  QuickAddProductListSkeleton,
};
