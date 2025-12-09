import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
  StatusBar,
  RefreshControl,
} from "react-native";
import {
  AlertCircle,
  Package,
  TrendingUp,
  ShoppingCart,
  X,
  Bell,
  Sparkles,
  Zap,
} from "lucide-react-native";
import {styles} from "./styles"
const { width } = Dimensions.get("window");

interface NotificationItem {
  id: string;
  icon: string;
  color: string;
  bgColor: string;
  accentColor: string;
  title: string;
  message: string;
  time: string;
}

const NotificationsScreen = () => {
  // Empty notifications array to show "All Clear" state
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    // Simulate loading (in real app, fetch from backend)
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case "alert":
        return AlertCircle;
      case "package":
        return Package;
      case "trending":
        return TrendingUp;
      case "cart":
        return ShoppingCart;
      default:
        return Bell;
    }
  };

  const dismissNotification = (id: string) => {
    setNotifications(notifications.filter((notif) => notif.id !== id));
  };

  const NotificationCard = ({ item, index }: { item: NotificationItem; index: number }) => {
    const [panX] = useState(new Animated.Value(0));
    const [scaleAnim] = useState(new Animated.Value(0));
    const IconComponent = getIcon(item.icon);

    React.useEffect(() => {
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay: index * 80,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }, []);

    const handleDismiss = () => {
      Animated.parallel([
        Animated.timing(panX, {
          toValue: -width,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => dismissNotification(item.id));
    };

    return (
      <Animated.View
        style={[
          styles.notificationCard,
          {
            transform: [{ translateX: panX }, { scale: scaleAnim }],
            opacity: scaleAnim,
          },
        ]}
      >
        <View style={[styles.accentBar, { backgroundColor: item.color }]} />
        <View style={[styles.iconContainer, { backgroundColor: item.bgColor }]}>
          <IconComponent size={26} color={item.color} strokeWidth={2.5} />
        </View>

        <View style={styles.contentContainer}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>{item.title}</Text>
            <TouchableOpacity
              onPress={handleDismiss}
              style={styles.dismissBtn}
              activeOpacity={0.6}
            >
              <X size={20} color="#9CA3AF" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
          <Text style={styles.message}>{item.message}</Text>
          <View style={styles.timeRow}>
            <View
              style={[styles.timeDot, { backgroundColor: item.accentColor }]}
            />
            <Text style={styles.time}>{item.time}</Text>
          </View>
        </View>
      </Animated.View>
    );
  };

  const unreadCount = notifications.length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <View style={styles.titleRow}>
              <Text style={styles.headerTitle}>Notifications</Text>
            </View>
            <Text style={styles.headerSubtitle}>
              {unreadCount} unread • Quick Actions
            </Text>
          </View>
          <TouchableOpacity style={styles.bellContainer} activeOpacity={0.7}>
            <Bell size={24} color="#fff" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl 
            refreshing={isRefreshing} 
            onRefresh={onRefresh} 
            colors={['#7C3AED']}
            tintColor="#7C3AED"
          />
        }
      >
        {/* Centered All Clear State */}
        <View style={styles.emptyState}>
          <View style={styles.emptyIconBg}>
            <Bell size={64} color="#7C3AED" strokeWidth={1.5} />
          </View>
          <Text style={styles.emptyText}>All Clear!</Text>
          <Text style={styles.emptySubtext}>
            You're all caught up! We'll notify you of important updates.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default NotificationsScreen;
