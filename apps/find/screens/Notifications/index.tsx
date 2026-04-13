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
  DeviceEventEmitter,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
  CheckCircle,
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
  sparkles: Sparkles,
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

function notificationDataType(n: INotification): string | undefined {
  const d = n.data as unknown;
  if (d == null) return undefined;
  if (d instanceof Map) return d.get("type");
  if (typeof d === "object" && d !== null && "type" in d) {
    return String((d as { type?: string }).type);
  }
  return undefined;
}

function getNotificationStyle(notification: INotification): { icon: string; color: string; bgColor: string } {
  const type = notificationDataType(notification);
  if (type === "smart_nearby") {
    return { icon: "sparkles", color: "#be185d", bgColor: "#fce7f3" };
  }
  if (type === "streak_reminder") {
    return { icon: "bell", color: "#b45309", bgColor: "#fef3c7" };
  }
  // Coupon / rewards-specific icons (coupon_revealed, coupon_redeemed, new_coupon) disabled during Find Rewards rework
  return { icon: "bell", color: "#166534", bgColor: "#dcfce7" };
}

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

      const list = await notificationService.find({ userId: user._id, channel: 'inapp' });
      const items: NotificationItem[] = (list || []).map((n) => {
        const style = getNotificationStyle(n);
        let displayTitle = n.title ?? 'Notification';
        const type = notificationDataType(n);
        if (type === 'smart_nearby' && displayTitle === 'Smart Notifications') {
          displayTitle = 'Nearby Stores';
        }
        
        return {
          id: (n._id as string) ?? '',
          icon: style.icon,
          color: style.color,
          bgColor: style.bgColor,
          title: displayTitle,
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
      // Emit event to update bottom bar count after fetching
      DeviceEventEmitter.emit('notification_updated');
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
        setIsLoading(true);
        fetchNotifications();
      } else {
        setIsRefreshing(true);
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
        // Emit event to update bottom bar count
        DeviceEventEmitter.emit('notification_updated');
      }
    } catch (_) {}
  }, []);

  const handleNotificationPress = useCallback(async (item: NotificationItem) => {
    // Mark as read if not already read
    if (!item.read && item.notification._id) {
      setNotifications((prev) => 
        prev.map((n) => n.id === item.id ? { ...n, read: true } : n)
      );
      try {
        await notificationService.markAsRead(item.notification._id as string);
        DeviceEventEmitter.emit('notification_updated');
      } catch (_) {}
    }

    const type = notificationDataType(item.notification);
    if (type === 'streak_reminder') {
      const data = item.notification.data;
      let storeId = '';
      if (data instanceof Map) {
        storeId = data.get('storeId') || '';
      } else if (typeof data === 'object' && data !== null) {
        storeId = (data as any).storeId || '';
      }
      
      if (storeId) {
        navigation.navigate('coffee-streak', { storeId });
      }
    }
  }, [navigation]);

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
      <TouchableOpacity 
        style={styles.cardTouchable} 
        onPress={() => handleNotificationPress(item)} 
        activeOpacity={0.7}
      >
        <View style={styles.iconContainer}>
          <LinearGradient
            colors={[item.bgColor, item.bgColor]}
            style={styles.iconBox}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <IconComponent size={24} color={item.color} strokeWidth={2.5} />
          </LinearGradient>
          {!item.read && <View style={styles.unreadDot} />}
        </View>
        <View style={styles.contentContainer}>
          <View style={styles.headerRow}>
            <View style={styles.titleContainer}>
              <Text style={[styles.title, !item.read && styles.titleUnread]}>{item.title}</Text>
              {!item.read && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>New</Text>
                </View>
              )}
            </View>
            <TouchableOpacity onPress={() => dismissNotification(item)} style={styles.dismissBtn} activeOpacity={0.6}>
              <View style={styles.dismissBtnBg}>
                <X size={14} color="#94A3B8" />
              </View>
            </TouchableOpacity>
          </View>
          <Text style={[styles.message, !item.read && styles.messageUnread]}>{item.message}</Text>
          <View style={styles.footerRow}>
            <View style={styles.timeContainer}>
              <Text style={styles.time}>{item.time}</Text>
            </View>
            {item.read && (
              <View style={styles.readIndicator}>
                <CheckCircle size={12} color="#10B981" fill="#10B981" />
                <Text style={styles.readText}>Read</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );

    return (
      <Animated.View 
        style={[
          styles.notificationCard, 
          !item.read && styles.notificationCardUnread,
          { transform: [{ scale: scaleAnim }], opacity: scaleAnim }
        ]}
      >
        {cardContent}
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
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={['#166534']} />}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Zap size={18} color="#166534" fill="#166534" />
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
          </View>

          {isLoading ? (
            <View style={styles.loadingState}>
              <View style={styles.loadingIconBg}>
                <ActivityIndicator size="large" color="#166534" />
              </View>
              <Text style={styles.loadingTitle}>Loading...</Text>
              <Text style={styles.loadingSubtitle}>Fetching your notifications</Text>
            </View>
          ) : notifications.length > 0 ? (
            notifications.map((item, index) => <NotificationCard key={item.id} item={item} index={index} />)
          ) : (
            <View style={styles.emptyState}>
              <LinearGradient
                colors={['#F5F3FF', '#EDE9FE', '#DDD6FE']}
                style={styles.emptyIconBg}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.emptyIconGlow} />
                <Bell size={48} color="#166534" strokeWidth={2} />
              </LinearGradient>
              <Text style={styles.emptyText}>All Clear!</Text>
              <Text style={styles.emptySubtext}>
                You're all caught up! We'll notify you of important updates.
              </Text>
            </View>
          )}
        </View>

        {/* <View style={styles.smartSuggestions}>
          <View style={styles.sectionHeader}>
            <Sparkles size={18} color="#F59E0B" fill="#F59E0B" />
            <Text style={styles.sectionTitle}>Smart Suggestions</Text>
          </View>
          <View style={styles.suggestionCard}>
            <View style={[styles.suggestionIconBg, { backgroundColor: '#dcfce7' }]}>
              <TrendingUp size={22} color="#166534" />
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
  container: { 
    flex: 1, 
    backgroundColor: '#F8FAFC' 
  },
  scrollView: { 
    flex: 1, 
    marginTop: -10, 
    zIndex: 2 
  },
  scrollContent: { 
    padding: 20, 
    paddingBottom: 40 
  },
  section: { 
    marginBottom: 24 
  },
  sectionHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 10, 
    marginTop: 8,
    marginBottom: 20, 
    paddingLeft: 4 
  },
  sectionTitle: { 
    fontSize: 20, 
    fontWeight: '800', 
    color: '#1E293B', 
    letterSpacing: -0.5 
  },
  cardTouchable: { 
    flex: 1, 
    flexDirection: 'row' 
  },
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
    paddingHorizontal: 40,
  },
  loadingIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  loadingTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  loadingSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  notificationCardUnread: {
    backgroundColor: '#FAFBFF',
    borderColor: '#C7D2FE',
    borderWidth: 2,
  },
  iconContainer: {
    position: 'relative',
    marginRight: 16,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#EF4444',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  contentContainer: { 
    flex: 1 
  },
  headerRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start', 
    marginBottom: 6 
  },
  titleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  title: { 
    fontSize: 17, 
    fontWeight: '700', 
    color: '#1E293B', 
    letterSpacing: -0.3,
    lineHeight: 22,
  },
  titleUnread: {
    color: '#0F172A',
    fontWeight: '800',
  },
  unreadBadge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dismissBtn: { 
    padding: 6,
    marginLeft: 8,
  },
  dismissBtnBg: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  message: { 
    fontSize: 14.5, 
    color: '#64748B', 
    marginBottom: 10, 
    lineHeight: 21, 
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  messageUnread: {
    color: '#475569',
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  time: { 
    fontSize: 12, 
    color: '#94A3B8', 
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  readIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readText: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
    backgroundColor: '#fff',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  emptyIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  emptyIconGlow: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#166534',
    opacity: 0.2,
    top: 20,
    left: 20,
  },
  emptyText: { 
    fontSize: 22, 
    fontWeight: '800', 
    color: '#1E293B',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  emptySubtext: { 
    fontSize: 15, 
    color: '#64748B', 
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
  },
  smartSuggestions: { 
    marginTop: 8 
  },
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
  suggestionIconBg: { 
    width: 48, 
    height: 48, 
    borderRadius: 16, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: 14 
  },
  suggestionContent: { 
    flex: 1 
  },
  suggestionTitle: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: '#1E293B', 
    marginBottom: 4 
  },
  suggestionText: { 
    fontSize: 13, 
    color: '#64748B', 
    lineHeight: 18, 
    fontWeight: '500' 
  },
});

export default NotificationsScreen;
