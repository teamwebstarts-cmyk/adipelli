import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
  StatusBar,
  Platform,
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
  ArrowLeft,
  Info,
  User
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const NotificationsScreen = () => {
  const navigation = useNavigation();
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: 'low-stock',
      title: 'Low Stock Alert',
      message: 'Wireless Headphones - Only 20 units left',
      time: '2 hours ago',
      icon: AlertCircle,
      color: '#EF4444',
      bgColor: '#FEE2E2',
    },
    {
      id: 2,
      type: 'low-stock',
      title: 'Critical Stock Level',
      message: 'Smart Watch Pro - Only 14 units remaining',
      time: '3 hours ago',
      icon: AlertCircle,
      color: '#EF4444',
      bgColor: '#FEE2E2',
    },
    {
      id: 3,
      type: 'offer',
      title: 'Special Promotion',
      message: 'Get 20% off on bulk orders of Electronics',
      time: '5 hours ago',
      icon: TrendingUp,
      color: '#10B981',
      bgColor: '#D1FAE5',
    },
    {
      id: 4,
      type: 'reorder',
      title: 'Reorder Reminder',
      message: 'Time to restock Wireless Headphones based on sales trend',
      time: '1 day ago',
      icon: Package,
      color: '#7C3AED',
      bgColor: '#F3E8FF',
    },
    {
      id: 5,
      type: 'offer',
      title: 'Seasonal Sale Opportunity',
      message: 'Smart watches trending up - Consider promotional pricing',
      time: '1 day ago',
      icon: TrendingUp,
      color: '#10B981',
      bgColor: '#D1FAE5',
    },
    {
      id: 6,
      type: 'reorder',
      title: 'Stock Suggestion',
      message: 'Based on demand, consider ordering 50 more headphone units',
      time: '2 days ago',
      icon: ShoppingCart,
      color: '#7C3AED',
      bgColor: '#F3E8FF',
    },
  ]);

  const dismissNotification = (id: number) => {
    setNotifications(notifications.filter(notif => notif.id !== id));
  };

  const NotificationCard = ({ item, index }: any) => {
    const [scaleAnim] = useState(new Animated.Value(0));
    const IconComponent = item.icon;

    useEffect(() => {
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay: index * 80,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }, []);

    return (
      <Animated.View
        style={[
          styles.notificationCard,
          {
            transform: [{ scale: scaleAnim }],
            opacity: scaleAnim,
          }
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: item.bgColor }]}>
          <IconComponent size={24} color={item.color} strokeWidth={2.5} />
        </View>

        <View style={styles.contentContainer}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>{item.title}</Text>
            <TouchableOpacity
              onPress={() => dismissNotification(item.id)}
              style={styles.dismissBtn}
              activeOpacity={0.6}
            >
              <X size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>
          <Text style={styles.message}>{item.message}</Text>
          <Text style={styles.time}>{item.time}</Text>
        </View>
      </Animated.View>
    );
  };

  const unreadCount = notifications.length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

      {/* Dashboard Gradient Header */}
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
        style={styles.headerBg}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <ArrowLeft size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.headerBadge}>
                <Text style={styles.headerBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate("profile" as never)}>
            <User size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Zap size={18} color="#7C3AED" fill="#7C3AED" />
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
          </View>

          {notifications.length > 0 ? (
            notifications.map((item, index) => (
              <NotificationCard key={item.id} item={item} index={index} />
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <Bell size={40} color="#7C3AED" />
              </View>
              <Text style={styles.emptyText}>All Clear!</Text>
              <Text style={styles.emptySubtext}>
                No new notifications at the moment.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.smartSuggestions}>
          <View style={styles.sectionHeader}>
            <Sparkles size={18} color="#F59E0B" fill="#F59E0B" />
            <Text style={styles.sectionTitle}>Smart Suggestions</Text>
          </View>

          <View style={styles.suggestionCard}>
            <View style={[styles.suggestionIconBg, { backgroundColor: '#F3E8FF' }]}>
              <TrendingUp size={22} color="#7C3AED" />
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Peak Season Approaching</Text>
              <Text style={styles.suggestionText}>
                Historical data shows 40% sales increase in electronics next month
              </Text>
            </View>
          </View>

          <View style={styles.suggestionCard}>
            <View style={[styles.suggestionIconBg, { backgroundColor: '#DBEAFE' }]}>
              <Package size={22} color="#3B82F6" />
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Optimize Inventory</Text>
              <Text style={styles.suggestionText}>
                Consider bundling slow-moving items with bestsellers
              </Text>
            </View>
          </View>

          <View style={styles.suggestionCard}>
            <View style={[styles.suggestionIconBg, { backgroundColor: '#D1FAE5' }]}>
              <Sparkles size={22} color="#10B981" />
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Revenue Opportunity</Text>
              <Text style={styles.suggestionText}>
                Create combo offers: Headphones + Watch = 15% more revenue
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC', // Dashboard bg
  },
  headerBg: {
    paddingTop: Platform.OS === "android" ? 40 : 50,
    paddingBottom: 30,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    zIndex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
  },
  headerBadge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  headerBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
    marginTop: -10,
    zIndex: 2,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingLeft: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    letterSpacing: -0.5,
  },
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
  contentContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
    letterSpacing: -0.2,
  },
  dismissBtn: {
    padding: 4,
    marginLeft: 8,
  },
  message: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 8,
    lineHeight: 20,
    fontWeight: '500',
  },
  time: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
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
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  smartSuggestions: {
    marginTop: 8,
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
    marginRight: 14,
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  suggestionText: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    fontWeight: '500',
  },
});

export default NotificationsScreen;
