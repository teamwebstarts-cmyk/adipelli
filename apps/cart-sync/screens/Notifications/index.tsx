import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
  StatusBar,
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

const NotificationsScreen = () => {
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: "low-stock",
      title: "Low Stock Alert",
      message: "Wireless Headphones - Only 20 units left",
      time: "2 hours ago",
      icon: "alert",
      color: "#FF6B6B",
      bgColor: "#FFE5E5",
      accentColor: "#FF8E8E",
    },
    {
      id: 2,
      type: "low-stock",
      title: "Critical Stock Level",
      message: "Smart Watch Pro - Only 14 units remaining",
      time: "3 hours ago",
      icon: "alert",
      color: "#FF6B6B",
      bgColor: "#FFE5E5",
      accentColor: "#FF8E8E",
    },
    {
      id: 3,
      type: "offer",
      title: "Special Promotion",
      message: "Get 20% off on bulk orders of Electronics",
      time: "5 hours ago",
      icon: "trending",
      color: "#4CAF50",
      bgColor: "#E8F5E9",
      accentColor: "#66BB6A",
    },
    {
      id: 4,
      type: "reorder",
      title: "Reorder Reminder",
      message: "Time to restock Wireless Headphones based on sales trend",
      time: "1 day ago",
      icon: "package",
      color: "#7C3AED",
      bgColor: "#F3E8FF",
      accentColor: "#9333EA",
    },
    {
      id: 5,
      type: "offer",
      title: "Seasonal Sale Opportunity",
      message: "Smart watches trending up - Consider promotional pricing",
      time: "1 day ago",
      icon: "trending",
      color: "#4CAF50",
      bgColor: "#E8F5E9",
      accentColor: "#66BB6A",
    },
    {
      id: 6,
      type: "reorder",
      title: "Stock Suggestion",
      message: "Based on demand, consider ordering 50 more headphone units",
      time: "2 days ago",
      icon: "cart",
      color: "#7C3AED",
      bgColor: "#F3E8FF",
      accentColor: "#9333EA",
    },
  ]);

  const getIcon = (type) => {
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

  const dismissNotification = (id) => {
    setNotifications(notifications.filter((notif) => notif.id !== id));
  };

  const NotificationCard = ({ item, index }) => {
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
              <View style={styles.sparkleIcon}>
                <Sparkles size={18} color="#FCD34D" fill="#FCD34D" />
              </View>
            </View>
            <Text style={styles.headerSubtitle}>
              {unreadCount} unread • Quick Actions
            </Text>
          </View>
          <TouchableOpacity style={styles.bellContainer} activeOpacity={0.7}>
            <Bell size={24} color="#fff" strokeWidth={2.5} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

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
                <Bell size={52} color="#7C3AED" strokeWidth={2} />
              </View>
              <Text style={styles.emptyText}>All Clear!</Text>
              <Text style={styles.emptySubtext}>
                You're all caught up! We'll notify you of important updates.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.smartSuggestions}>
          <View style={styles.sectionHeader}>
            <Sparkles size={18} color="#7C3AED" fill="#7C3AED" />
            <Text style={styles.sectionTitle}>Smart Suggestions</Text>
          </View>

          <View style={[styles.suggestionCard, styles.purpleSuggestion]}>
            <View style={styles.suggestionIconContainer}>
              <View style={styles.suggestionIconBg}>
                <TrendingUp size={22} color="#7C3AED" strokeWidth={2.5} />
              </View>
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>
                Peak Season Approaching
              </Text>
              <Text style={styles.suggestionText}>
                Historical data shows 40% sales increase in electronics next
                month
              </Text>
            </View>
          </View>

          <View style={[styles.suggestionCard, styles.blueSuggestion]}>
            <View style={styles.suggestionIconContainer}>
              <View
                style={[
                  styles.suggestionIconBg,
                  { backgroundColor: "#DBEAFE" },
                ]}
              >
                <Package size={22} color="#3B82F6" strokeWidth={2.5} />
              </View>
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Optimize Inventory</Text>
              <Text style={styles.suggestionText}>
                Consider bundling slow-moving items with bestsellers
              </Text>
            </View>
          </View>

          <View style={[styles.suggestionCard, styles.greenSuggestion]}>
            <View style={styles.suggestionIconContainer}>
              <View
                style={[
                  styles.suggestionIconBg,
                  { backgroundColor: "#D1FAE5" },
                ]}
              >
                <Sparkles size={22} color="#10B981" strokeWidth={2.5} />
              </View>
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

export default NotificationsScreen;
