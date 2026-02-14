import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import {
  AlertCircle,
  Package,
  TrendingUp,
  ShoppingCart,
  X,
  Bell,
  Sparkles,
  Zap,
  Info,
} from 'lucide-react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Header } from '../../components/Header';
import { session } from '../../services/sessionManager';
import { notificationService } from '../../services';
import { INotification } from '@adipeli/shared-types/src/notification';

const { width } = Dimensions.get('window');

const ICON_MAP: Record<string, any> = {
  alert: AlertCircle,
  package: Package,
  trending: TrendingUp,
  bell: Bell,
  shopping: ShoppingCart,
  info: Info,
};

interface NotificationItem {
  id: string;
  icon: string;
  color: string;
  bgColor: string;
  title: string;
  message: string;
  time: string;
  read?: boolean;
  notification: INotification;
}

function formatTimeAgo(date: Date | string | undefined): string {
  if (!date) return 'Just now';
  const now = new Date();
  const d = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hr ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return `${Math.floor(diffInSeconds / 604800)} wk ago`;
}

function getNotificationStyle(notification: INotification): { icon: string; color: string; bgColor: string } {
  const title = (notification.title ?? '').toLowerCase();
  const body = (notification.body ?? '').toLowerCase();
  const dataType = (notification.data as any)?.type ?? '';

  // Rewards: coupon revealed (customer scratched a coupon)
  if (title.includes('coupon revealed') || title.includes('revealed') || body.includes('revealed') || dataType === 'coupon_revealed') {
    return { icon: 'package', color: '#7C3AED', bgColor: '#F3E8FF' };
  }
  // Rewards: coupon redeemed
  if (title.includes('coupon redeemed') || title.includes('redeemed') || body.includes('redeemed') || dataType === 'coupon_redeemed') {
    return { icon: 'trending', color: '#10B981', bgColor: '#D1FAE5' };
  }
  // New coupon / offers
  if (title.includes('new coupon') || title.includes('offer') || title.includes('promotion') || title.includes('sale') || body.includes('off') || dataType === 'new_coupon') {
    return { icon: 'trending', color: '#10B981', bgColor: '#D1FAE5' };
  }
  return { icon: 'bell', color: '#7C3AED', bgColor: '#F3E8FF' };
}

const REWARD_DATA_TYPES = ['coupon_revealed', 'coupon_redeemed', 'new_coupon'];

const NotificationsScreen = () => {
  const navigation = useNavigation<any>();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    try {
      const user = await session.getUser();
      if (!user?._id) {
        setNotifications([]);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }
      if (!isRefresh) setIsLoading(true);

      const list = await notificationService.find({ userId: user._id, channel: 'inapp' });
      const items: NotificationItem[] = (list || []).map((n) => {
        const style = getNotificationStyle(n);
        return {
          id: (n._id as string) ?? '',
          icon: style.icon,
          color: style.color,
          bgColor: style.bgColor,
          title: n.title ?? 'Notification',
          message: n.body ?? '',
          time: formatTimeAgo(n.createdAt),
          read: n.read,
          notification: n,
        };
      });
      items.sort((a, b) => {
        const tA = a.notification.createdAt ? new Date(a.notification.createdAt).getTime() : 0;
        const tB = b.notification.createdAt ? new Date(b.notification.createdAt).getTime() : 0;
        return tB - tA;
      });
      setNotifications(items);
    } catch (err) {
      console.warn('[Notifications] Fetch error:', err);
      setNotifications([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!hasLoadedRef.current) {
        hasLoadedRef.current = true;
        fetchNotifications();
      } else {
        fetchNotifications(true);
      }
    }, [fetchNotifications])
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchNotifications(true);
  }, [fetchNotifications]);

  const dismissNotification = useCallback(async (item: NotificationItem) => {
    setNotifications((prev) => prev.filter((n) => n.id !== item.id));
    try {
      if (item.notification._id) {
        await notificationService.markAsRead(item.notification._id as string);
      }
    } catch (_) {}
  }, []);

  const isRewardNotification = (item: NotificationItem) => {
    const dataType = (item.notification.data as any)?.type;
    return dataType && REWARD_DATA_TYPES.includes(dataType);
  };

  const openRewardsIfRelevant = (item: NotificationItem) => {
    if (isRewardNotification(item)) {
      navigation.navigate('rewards');
    }
  };

  const NotificationCard = ({ item, index }: { item: NotificationItem; index: number }) => {
    const [scaleAnim] = useState(new Animated.Value(0));
    const IconComponent = ICON_MAP[item.icon] ?? Bell;

    useEffect(() => {
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay: index * 80,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }, []);

    const cardContent = (
      <>
        <View style={[styles.iconBox, { backgroundColor: item.bgColor }]}>
          <IconComponent size={24} color={item.color} strokeWidth={2.5} />
        </View>
        <View style={styles.contentContainer}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>{item.title}</Text>
            <TouchableOpacity onPress={() => dismissNotification(item)} style={styles.dismissBtn} activeOpacity={0.6}>
              <X size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>
          <Text style={styles.message}>{item.message}</Text>
          <Text style={styles.time}>{item.time}</Text>
        </View>
      </>
    );

    return (
      <Animated.View style={[styles.notificationCard, { transform: [{ scale: scaleAnim }], opacity: scaleAnim }]}>
        {isRewardNotification(item) ? (
          <TouchableOpacity style={styles.cardTouchable} onPress={() => openRewardsIfRelevant(item)} activeOpacity={0.8}>
            {cardContent}
          </TouchableOpacity>
        ) : (
          cardContent
        )}
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <Header title="Notifications" icon={Bell} />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={['#7C3AED']} />}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Zap size={18} color="#7C3AED" fill="#7C3AED" />
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
          </View>

          {isLoading && !isRefreshing ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#7C3AED" />
            </View>
          ) : notifications.length > 0 ? (
            notifications.map((item, index) => <NotificationCard key={item.id} item={item} index={index} />)
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <Bell size={40} color="#7C3AED" />
              </View>
              <Text style={styles.emptyText}>All Clear!</Text>
              <Text style={styles.emptySubtext}>No new notifications at the moment.</Text>
            </View>
          )}
        </View>

        {/* <View style={styles.smartSuggestions}>
          <View style={styles.sectionHeader}>
            <Sparkles size={18} color="#F59E0B" fill="#F59E0B" />
            <Text style={styles.sectionTitle}>Smart Suggestions</Text>
          </View>
          <View style={styles.suggestionCard}>
            <View style={[styles.suggestionIconBg, { backgroundColor: '#F3E8FF' }]}>
              <TrendingUp size={22} color="#7C3AED" />
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Peak Season</Text>
              <Text style={styles.suggestionText}>Check back for seasonal offers and new products.</Text>
            </View>
          </View>
          <View style={styles.suggestionCard}>
            <View style={[styles.suggestionIconBg, { backgroundColor: '#DBEAFE' }]}>
              <Package size={22} color="#3B82F6" />
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Deals</Text>
              <Text style={styles.suggestionText}>We'll notify you when stores near you run promotions.</Text>
            </View>
          </View>
          <View style={styles.suggestionCard}>
            <View style={[styles.suggestionIconBg, { backgroundColor: '#D1FAE5' }]}>
              <Sparkles size={22} color="#10B981" />
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Rewards</Text>
              <Text style={styles.suggestionText}>Earn and redeem rewards at participating stores.</Text>
            </View>
          </View>
        </View> */}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scrollView: { flex: 1, marginTop: -10, zIndex: 2 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingLeft: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1E293B', letterSpacing: -0.5 },
  loadingBox: { paddingVertical: 40, alignItems: 'center' },
  cardTouchable: { flex: 1, flexDirection: 'row' },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  contentContainer: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  title: { fontSize: 16, fontWeight: '700', color: '#1E293B', flex: 1, letterSpacing: -0.2 },
  dismissBtn: { padding: 4, marginLeft: 8 },
  message: { fontSize: 14, color: '#64748B', marginBottom: 8, lineHeight: 20, fontWeight: '500' },
  time: { fontSize: 11, color: '#94A3B8', fontWeight: '600' },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: '#fff',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderStyle: 'dashed',
  },
  emptyIconBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#1E293B' },
  emptySubtext: { fontSize: 14, color: '#64748B', marginTop: 4 },
  smartSuggestions: { marginTop: 8 },
  suggestionCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    alignItems: 'center',
  },
  suggestionIconBg: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  suggestionContent: { flex: 1 },
  suggestionTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 4 },
  suggestionText: { fontSize: 13, color: '#64748B', lineHeight: 18, fontWeight: '500' },
});

export default NotificationsScreen;
