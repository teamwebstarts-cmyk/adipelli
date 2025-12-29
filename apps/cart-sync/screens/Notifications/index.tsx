import React, { useState, useCallback, useEffect, useRef } from "react";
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
  ActivityIndicator,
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
import { useFocusEffect } from "@react-navigation/native";
import { styles } from "./styles";
import { notificationService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { INotification } from "@adipeli/shared-types/src/notification";
import { useFeedback } from "../../components/FeedbackSystem";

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
  read?: boolean;
  notification: INotification;
}

const NotificationsScreen = () => {
  const { user } = useAuth();
  const feedback = useFeedback();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const hasLoadedDataRef = useRef(false);

  // Format time ago
  const formatTimeAgo = (date: Date | string | undefined): string => {
    if (!date) return "Just now";
    const now = new Date();
    const notificationDate = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - notificationDate.getTime()) / 1000);

    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    return `${Math.floor(diffInSeconds / 604800)} weeks ago`;
  };

  // Determine notification styling based on title/body content
  const getNotificationStyle = (notification: INotification): { icon: string; color: string; bgColor: string; accentColor: string } => {
    const title = notification.title?.toLowerCase() || "";
    const body = notification.body?.toLowerCase() || "";

    // Low stock alerts
    if (title.includes("low stock") || title.includes("critical stock") || body.includes("low stock")) {
      return {
        icon: "alert",
        color: "#FF6B6B",
        bgColor: "#FFE5E5",
        accentColor: "#FF8E8E",
      };
    }

    // Out of stock alerts
    if (title.includes("out of stock") || body.includes("out of stock") || body.includes("no units")) {
      return {
        icon: "alert",
        color: "#EF4444",
        bgColor: "#FEE2E2",
        accentColor: "#F87171",
      };
    }

    // Reorder reminders
    if (title.includes("reorder") || title.includes("restock") || body.includes("reorder")) {
      return {
        icon: "package",
        color: "#7C3AED",
        bgColor: "#F3E8FF",
        accentColor: "#9333EA",
      };
    }

    // Offers/promotions
    if (title.includes("offer") || title.includes("promotion") || title.includes("sale")) {
      return {
        icon: "trending",
        color: "#4CAF50",
        bgColor: "#E8F5E9",
        accentColor: "#66BB6A",
      };
    }

    // Default
    return {
      icon: "bell",
      color: "#7C3AED",
      bgColor: "#F3E8FF",
      accentColor: "#9333EA",
    };
  };

  // Fetch notifications from API
  const fetchNotifications = useCallback(async (isRefresh = false) => {
    if (!user?._id) {
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    try {
      if (!isRefresh) setIsLoading(true);

      // Fetch all notifications for the user (in-app channel)
      const fetchedNotifications = await notificationService.find({ userId: user._id, channel: "inapp" });

      // Transform API notifications to UI format
      const formattedNotifications: NotificationItem[] = (fetchedNotifications || []).map((notif) => {
        const style = getNotificationStyle(notif);
        return {
          id: notif._id || "",
          icon: style.icon,
          color: style.color,
          bgColor: style.bgColor,
          accentColor: style.accentColor,
          title: notif.title || "Notification",
          message: notif.body || "",
          time: formatTimeAgo(notif.createdAt),
          read: notif.read || false,
          notification: notif,
        };
      });

      // Sort by creation date (newest first)
      formattedNotifications.sort((a, b) => {
        const dateA = a.notification.createdAt ? new Date(a.notification.createdAt).getTime() : 0;
        const dateB = b.notification.createdAt ? new Date(b.notification.createdAt).getTime() : 0;
        return dateB - dateA;
      });

      setNotifications(formattedNotifications);
    } catch (err: any) {
      console.error("[Notifications] Error fetching notifications:", err);
      feedback.error(`Failed to load notifications: ${err?.message || "Unknown error"}`);
      setNotifications([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?._id, feedback]);

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchNotifications(true);
  }, [fetchNotifications]);

  // Load notifications when screen is focused
  useFocusEffect(
    useCallback(() => {
      if (user?._id && !hasLoadedDataRef.current) {
        hasLoadedDataRef.current = true;
        requestAnimationFrame(() => {
          fetchNotifications();
        });
      } else if (user?._id) {
        // Refresh when returning to screen
        requestAnimationFrame(() => {
          fetchNotifications(true);
        });
      }
    }, [user?._id, fetchNotifications])
  );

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

  const dismissNotification = async (id: string, notification: INotification) => {
    try {
      // Mark as read and delete from API
      if (!notification.read) {
        await notificationService.markAsRead(id);
      }
      await notificationService.delete(id);
      
      // Remove from UI
      setNotifications(notifications.filter((notif) => notif.id !== id));
    } catch (err: any) {
      console.error("[Notifications] Error dismissing notification:", err);
      feedback.error("Failed to dismiss notification");
    }
  };

  const handleMarkAsRead = async (id: string, notification: INotification) => {
    if (notification.read) return;

    try {
      await notificationService.markAsRead(id);
      // Update local state
      setNotifications(
        notifications.map((notif) =>
          notif.id === id ? { ...notif, read: true, notification: { ...notif.notification, read: true } } : notif
        )
      );
    } catch (err: any) {
      console.error("[Notifications] Error marking as read:", err);
      feedback.error("Failed to mark notification as read");
    }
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
      ]).start(() => dismissNotification(item.id, item.notification));
    };

    const handlePress = () => {
      if (!item.read) {
        handleMarkAsRead(item.id, item.notification);
      }
    };

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={handlePress}
        style={{ opacity: item.read ? 0.7 : 1 }}
      >
        <Animated.View
          style={[
            styles.notificationCard,
            {
              transform: [{ translateX: panX }, { scale: scaleAnim }],
              opacity: scaleAnim,
            },
          ]}
        >
          {!item.read && (
            <View style={[styles.accentBar, { backgroundColor: item.color }]} />
          )}
          <View style={[styles.iconContainer, { backgroundColor: item.bgColor }]}>
            <IconComponent size={26} color={item.color} strokeWidth={2.5} />
          </View>

          <View style={styles.contentContainer}>
            <View style={styles.headerRow}>
              <Text style={[styles.title, item.read && { fontWeight: "500" }]}>
                {item.title}
              </Text>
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
      </TouchableOpacity>
    );
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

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
              {unreadCount} unread • {notifications.length} total
            </Text>
          </View>
          <TouchableOpacity style={styles.bellContainer} activeOpacity={0.7}>
            <Bell size={24} color="#fff" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>

      {isLoading && notifications.length === 0 ? (
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={styles.emptySubtext}>Loading notifications...</Text>
        </View>
      ) : (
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
          {notifications.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <Bell size={64} color="#7C3AED" strokeWidth={1.5} />
              </View>
              <Text style={styles.emptyText}>All Clear!</Text>
              <Text style={styles.emptySubtext}>
                You're all caught up! We'll notify you of important updates.
              </Text>
            </View>
          ) : (
            notifications.map((item, index) => (
              <NotificationCard key={item.id} item={item} index={index} />
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
};

export default NotificationsScreen;
