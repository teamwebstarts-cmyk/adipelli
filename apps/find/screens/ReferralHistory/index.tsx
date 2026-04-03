import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  Dimensions,
  Animated,
  Easing,
  ActivityIndicator,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  Users,
  UserPlus,
  Check,
  Clock,
  Gift,
  ChevronRight,
  AlertCircle,
} from "lucide-react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";

import { referralService, type ReferralRecord } from "../../services";
import { styles } from "./styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Shimmer skeleton component
function ShimmerSkeleton({ width, height, style }: { width: number | string; height: number; style?: any }) {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmer = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    shimmer.start();
    return () => shimmer.stop();
  }, []);

  const translateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_WIDTH, SCREEN_WIDTH],
  });

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: height / 2,
          backgroundColor: "#E2E8F0",
          overflow: "hidden",
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          transform: [{ translateX }],
        }}
      >
        <LinearGradient
          colors={["transparent", "rgba(255,255,255,0.4)", "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1, width: SCREEN_WIDTH * 0.5 }}
        />
      </Animated.View>
    </View>
  );
}

export default function ReferralHistoryScreen() {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const LIMIT = 20;

  const fetchReferrals = useCallback(async (pageNum: number, isRefresh = false) => {
    try {
      setError(null);
      const res = await referralService.getMyReferrals(pageNum, LIMIT);
      
      if (isRefresh) {
        setReferrals(res.referrals);
      } else {
        setReferrals(prev => [...prev, ...res.referrals]);
      }
      
      setTotal(res.total);
      setHasMore(res.referrals.length === LIMIT && referrals.length + res.referrals.length < res.total);
    } catch (err: any) {
      console.error("[ReferralHistory] Failed to fetch:", err);
      setError(err?.message || "Failed to load referrals");
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setPage(1);
      setLoading(true);
      fetchReferrals(1, true);
    }, [fetchReferrals])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchReferrals(1, true);
  };

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    fetchReferrals(nextPage);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  const getStatusConfig = (referral: ReferralRecord) => {
    if (referral.rewardCredited) {
      return {
        label: "Completed",
        bgColor: "#DCFCE7",
        textColor: "#166534",
        icon: Check,
      };
    }
    if (referral.step1Complete && !referral.step2Complete) {
      return {
        label: "Pending Scan",
        bgColor: "#FEF3C7",
        textColor: "#92400E",
        icon: Clock,
      };
    }
    if (referral.status === "PENDING") {
      return {
        label: "Pending",
        bgColor: "#F1F5F9",
        textColor: "#64748B",
        icon: Clock,
      };
    }
    if (referral.status === "FAILED") {
      return {
        label: "Failed",
        bgColor: "#FEE2E2",
        textColor: "#991B1B",
        icon: AlertCircle,
      };
    }
    return {
      label: "In Progress",
      bgColor: "#DBEAFE",
      textColor: "#1E40AF",
      icon: UserPlus,
    };
  };

  const renderReferralItem = ({ item, index }: { item: ReferralRecord; index: number }) => {
    const statusConfig = getStatusConfig(item);
    const StatusIcon = statusConfig.icon;
    const initial = item.referredUserName?.charAt(0)?.toUpperCase() || "?";
    
    return (
      <TouchableOpacity 
        style={[styles.referralItem, index === 0 && styles.firstItem]}
        activeOpacity={0.7}
      >
        {/* Avatar */}
        <LinearGradient
          colors={item.rewardCredited ? ["#16A34A", "#166534"] : ["#94A3B8", "#64748B"]}
          style={styles.avatar}
        >
          <Text style={styles.avatarText}>{initial}</Text>
        </LinearGradient>

        {/* Info */}
        <View style={styles.itemInfo}>
          <Text style={styles.userName} numberOfLines={1}>
            {item.referredUserName || "Unknown User"}
          </Text>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          
          {/* Progress Steps */}
          <View style={styles.progressRow}>
            <View style={styles.stepIndicator}>
              <View style={[
                styles.stepDot, 
                item.step1Complete && styles.stepDotComplete
              ]}>
                {item.step1Complete && <Check size={8} color="#FFF" />}
              </View>
              <Text style={styles.stepText}>Signed Up</Text>
            </View>
            
            <View style={styles.stepConnector} />
            
            <View style={styles.stepIndicator}>
              <View style={[
                styles.stepDot, 
                item.step2Complete && styles.stepDotComplete
              ]}>
                {item.step2Complete && <Check size={8} color="#FFF" />}
              </View>
              <Text style={styles.stepText}>First Scan</Text>
            </View>
          </View>
        </View>

        {/* Right Side */}
        <View style={styles.itemRight}>
          {item.rewardCredited && (
            <Text style={styles.rewardText}>+${item.rewardAmount}</Text>
          )}
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
            <Text style={[styles.statusText, { color: statusConfig.textColor }]}>
              {statusConfig.label}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.listHeader}>
      <View style={styles.totalCard}>
        <View style={styles.totalIconContainer}>
          <Users size={24} color="#166534" />
        </View>
        <View style={styles.totalInfo}>
          <Text style={styles.totalLabel}>Total Referrals</Text>
          <Text style={styles.totalValue}>{total}</Text>
        </View>
      </View>
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#166534" />
        <Text style={styles.footerText}>Loading more...</Text>
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <UserPlus size={40} color="#94A3B8" />
      </View>
      <Text style={styles.emptyTitle}>No Referrals Yet</Text>
      <Text style={styles.emptySubtitle}>
        Share your referral code with friends and family to start earning rewards!
      </Text>
      <TouchableOpacity 
        style={styles.emptyButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.emptyButtonText}>Go Back & Share</Text>
      </TouchableOpacity>
    </View>
  );

  const renderSkeleton = () => (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={styles.skeletonItem}>
          <ShimmerSkeleton width={48} height={48} style={{ borderRadius: 16 }} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <ShimmerSkeleton width="60%" height={16} style={{ marginBottom: 8, borderRadius: 4 }} />
            <ShimmerSkeleton width="40%" height={12} style={{ borderRadius: 4 }} />
          </View>
          <ShimmerSkeleton width={70} height={24} style={{ borderRadius: 8 }} />
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      
      {/* Header */}
      <LinearGradient
        colors={["#166534", "#15803D", "#16A34A"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Referral History</Text>
        <View style={styles.headerSpacer} />
      </LinearGradient>

      {/* Content */}
      {loading ? (
        renderSkeleton()
      ) : error ? (
        <View style={styles.errorContainer}>
          <AlertCircle size={48} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => fetchReferrals(1, true)}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={referrals}
          keyExtractor={(item) => item._id}
          renderItem={renderReferralItem}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={["#166534"]}
              tintColor="#166534"
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}
