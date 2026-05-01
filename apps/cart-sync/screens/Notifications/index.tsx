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
  Modal,
  Pressable,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  AlertCircle,
  Package,
  TrendingUp,
  ShoppingCart,
  X,
  Bell,
  Sparkles,
  Zap,
  CheckCircle,
  Clock,
  ArrowRight,
  ChevronLeft,
} from "lucide-react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { styles } from "./styles";
import { notificationService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { INotification } from "@adipeli/shared-types/src/notification";
import { useFeedback } from "../../components/FeedbackSystem";
import { Skeleton, SkeletonCard } from "../../components/SkeletonLoader";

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
  const navigation = useNavigation();
  const { user } = useAuth();
  const feedback = useFeedback();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const modalScale = useRef(new Animated.Value(0)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const hasLoadedDataRef = useRef(false);
  const lastFetchedAtRef = useRef(0);
  const isModalOpenRef = useRef(false);
  const FOCUS_REFRESH_THROTTLE_MS = 30000;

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

    // Product approval notifications
    if (title.includes("approved") || body.includes("approved") || body.includes("product has been approved")) {
      return {
        icon: "package",
        color: "#10B981",
        bgColor: "#D1FAE5",
        accentColor: "#34D399",
      };
    }

    // Product pending approval notifications
    if (title.includes("pending approval") || title.includes("under review") || body.includes("pending approval") || body.includes("under review")) {
      return {
        icon: "package",
        color: "#F59E0B",
        bgColor: "#FEF3C7",
        accentColor: "#FBBF24",
      };
    }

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
        color: "#166534",
        bgColor: "#dcfce7",
        accentColor: "#166534",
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
      color: "#166534",
      bgColor: "#dcfce7",
      accentColor: "#166534",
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

      // Fetch notifications for store team (owner + managers see same feed) or just user
      const fetchedNotifications = await notificationService.find({
        includeStoreTeam: true,
        channel: "inapp",
      });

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
      lastFetchedAtRef.current = Date.now();
    } catch (err: any) {
      console.error("[Notifications] Error fetching notifications:", err);
      feedback.error(`Failed to load notifications: ${err?.message || "Unknown error"}`);
      setNotifications([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?._id, feedback]);

  // Keep ref to latest fetch so useFocusEffect doesn't depend on it (avoids loop when feedback identity changes)
  const fetchNotificationsRef = useRef(fetchNotifications);
  fetchNotificationsRef.current = fetchNotifications;

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchNotifications(true);
  }, [fetchNotifications]);

  // Load notifications when screen is focused (stable deps: only user?._id to prevent infinite refetch loop)
  useFocusEffect(
    useCallback(() => {
      if (user?._id && !hasLoadedDataRef.current) {
        hasLoadedDataRef.current = true;
        requestAnimationFrame(() => fetchNotificationsRef.current?.());
      } else if (user?._id) {
        const now = Date.now();
        const shouldSkipForModal = isModalOpenRef.current;
        const shouldSkipForThrottle = now - lastFetchedAtRef.current < FOCUS_REFRESH_THROTTLE_MS;

        if (!shouldSkipForModal && !shouldSkipForThrottle) {
          requestAnimationFrame(() => fetchNotificationsRef.current?.(true));
        }
      }
    }, [user?._id])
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
      setNotifications((prev) => prev.filter((notif) => notif.id !== id));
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
      setNotifications((prev) =>
        prev.map((notif) =>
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
    const [pressAnim] = useState(new Animated.Value(1));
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

    const handlePressIn = () => {
      Animated.spring(pressAnim, {
        toValue: 0.96,
        tension: 300,
        friction: 20,
        useNativeDriver: true,
      }).start();
    };

    const handlePressOut = () => {
      Animated.spring(pressAnim, {
        toValue: 1,
        tension: 300,
        friction: 20,
        useNativeDriver: true,
      }).start();
    };

    const handlePress = () => {
      if (!item.read) {
        handleMarkAsRead(item.id, item.notification);
      }
      // Show detail modal
      setSelectedNotification(item);
      setModalVisible(true);
      Animated.parallel([
        Animated.spring(modalScale, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(modalOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    };

    // Get gradient colors based on notification type
    const getGradientColors = (): [string, string, string] => {
      if (item.icon === "alert") {
        return item.color === "#EF4444"
          ? ["#FEF2F2", "#FEE2E2", "#FECACA"] as [string, string, string]
          : ["#FFFBEB", "#FEF3C7", "#FDE68A"] as [string, string, string];
      } else if (item.icon === "package") {
        return ["#f0fdf4", "#dcfce7", "#bbf7d0"] as [string, string, string];
      } else if (item.icon === "trending") {
        return ["#F0FDF4", "#DCFCE7", "#BBF7D0"] as [string, string, string];
      }
      return ["#f0fdf4", "#dcfce7", "#bbf7d0"] as [string, string, string];
    };

    return (
      <TouchableOpacity
        activeOpacity={1}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{ opacity: item.read ? 0.75 : 1 }}
      >
        <Animated.View
          style={[
            {
              transform: [
                { translateX: panX },
                { scale: Animated.multiply(scaleAnim, pressAnim) },
              ],
              opacity: scaleAnim,
            },
          ]}
        >
          <LinearGradient
            colors={getGradientColors()}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.notificationCard,
              { borderColor: `${item.color}25`, shadowColor: item.color },
            ]}
          >
            {!item.read && (
              <View style={[styles.accentBar, { backgroundColor: item.color }]} />
            )}

            {/* Decorative circle */}
            <View style={[styles.decorativeCircle, { backgroundColor: `${item.color}10` }]} />

            <LinearGradient
              colors={[item.bgColor, item.bgColor]}
              style={styles.iconContainer}
            >
              <IconComponent size={24} color={item.color} strokeWidth={2.5} />
            </LinearGradient>

            <View style={styles.contentContainer}>
              <View style={styles.headerRow}>
                <View style={styles.titleContainer}>
                  {!item.read && (
                    <View style={[styles.unreadDot, { backgroundColor: item.color }]} />
                  )}
                  <Text style={[styles.title, item.read && styles.titleRead]}>
                    {item.title}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={handleDismiss}
                  style={styles.dismissBtn}
                  activeOpacity={0.6}
                >
                  <View style={styles.dismissBtnBg}>
                    <X size={16} color="#6B7280" strokeWidth={2.5} />
                  </View>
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
          </LinearGradient>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    isModalOpenRef.current = modalVisible;
  }, [modalVisible]);

  const closeModal = () => {
    Animated.parallel([
      Animated.spring(modalScale, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setModalVisible(false);
      setSelectedNotification(null);
    });
  };

  const NotificationDetailModal = () => {
    if (!selectedNotification) return null;

    const IconComponent = getIcon(selectedNotification.icon);
    const getGradientColors = (): [string, string, string] => {
      if (selectedNotification.icon === "alert") {
        return selectedNotification.color === "#EF4444"
          ? ["#FEF2F2", "#FEE2E2", "#FECACA"] as [string, string, string]
          : ["#FFFBEB", "#FEF3C7", "#FDE68A"] as [string, string, string];
      } else if (selectedNotification.icon === "package") {
        return ["#f0fdf4", "#dcfce7", "#bbf7d0"] as [string, string, string];
      } else if (selectedNotification.icon === "trending") {
        return ["#F0FDF4", "#DCFCE7", "#BBF7D0"] as [string, string, string];
      }
      return ["#f0fdf4", "#dcfce7", "#bbf7d0"] as [string, string, string];
    };

    return (
      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        onRequestClose={closeModal}
      >
        <Pressable style={styles.modalOverlay} onPress={closeModal}>
          <Animated.View
            style={[
              styles.modalContainer,
              {
                opacity: modalOpacity,
                transform: [{ scale: modalScale }],
              },
            ]}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <LinearGradient
                colors={getGradientColors()}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.modalContent}
              >
                {/* Close Button */}
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={closeModal}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={['rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.7)']}
                    style={styles.modalCloseButtonBg}
                  >
                    <X size={20} color="#6B7280" strokeWidth={2.5} />
                  </LinearGradient>
                </TouchableOpacity>

                {/* Icon Section */}
                <View style={styles.modalIconSection}>
                  <LinearGradient
                    colors={[selectedNotification.bgColor, selectedNotification.bgColor]}
                    style={[styles.modalIconContainer, { borderColor: `${selectedNotification.color}30` }]}
                  >
                    <IconComponent size={40} color={selectedNotification.color} strokeWidth={2.5} />
                  </LinearGradient>
                  {!selectedNotification.read && (
                    <View style={[styles.modalUnreadBadge, { backgroundColor: selectedNotification.color }]}>
                      <Text style={styles.modalUnreadBadgeText}>New</Text>
                    </View>
                  )}
                </View>

                {/* Content Section */}
                <View style={styles.modalContentSection}>
                  <Text style={styles.modalTitle}>{selectedNotification.title}</Text>
                  <Text style={styles.modalMessage}>{selectedNotification.message}</Text>

                  {/* Time Section */}
                  <View style={styles.modalTimeSection}>
                    <View style={[styles.modalTimeIcon, { backgroundColor: `${selectedNotification.color}15` }]}>
                      <Clock size={16} color={selectedNotification.color} strokeWidth={2.5} />
                    </View>
                    <Text style={[styles.modalTime, { color: selectedNotification.accentColor }]}>
                      {selectedNotification.time}
                    </Text>
                  </View>

                  {/* Status Badge */}
                  {selectedNotification.read && (
                    <View style={styles.modalStatusBadge}>
                      <CheckCircle size={14} color="#10B981" strokeWidth={2.5} />
                      <Text style={styles.modalStatusText}>Read</Text>
                    </View>
                  )}
                </View>

                {/* Action Buttons */}
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalActionButton, styles.modalActionSecondary]}
                    onPress={closeModal}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.modalActionSecondaryText}>Close</Text>
                  </TouchableOpacity>
                  {!selectedNotification.read && (
                    <TouchableOpacity
                      style={[styles.modalActionButton, { backgroundColor: selectedNotification.color }]}
                      onPress={() => {
                        handleMarkAsRead(selectedNotification.id, selectedNotification.notification);
                        closeModal();
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.modalActionPrimaryText}>Mark as Read</Text>
                      <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.5} />
                    </TouchableOpacity>
                  )}
                </View>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <LinearGradient
        colors={['#15803d', '#166534', '#14532d']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        {/* Decorative Pattern Circles */}
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.headerBackButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            accessibilityLabel="Go back"
          >
            <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Notifications</Text>
            <Text style={styles.headerSubtitle}>Stay updated with alerts</Text>
          </View>
          {unreadCount > 0 ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{unreadCount} new</Text>
            </View>
          ) : (
            <View style={styles.placeholder} />
          )}
        </View>
      </LinearGradient>

      {isLoading && notifications.length === 0 ? (
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {[1, 2, 3, 4, 5].map((i) => (
            <SkeletonCard key={i} style={StyleSheet.flatten([styles.notificationCard, { backgroundColor: '#FFF', borderColor: '#E5E7EB' }])}>
              <View style={[styles.iconContainer, { backgroundColor: '#E5E7EB' }]}>
                <Skeleton width={24} height={24} borderRadius={8} />
              </View>
              <View style={styles.contentContainer}>
                <View style={styles.headerRow}>
                  <Skeleton width="60%" height={16} borderRadius={4} />
                </View>
                <Skeleton width="90%" height={12} borderRadius={4} style={{ marginBottom: 6 }} />
                <View style={styles.timeRow}>
                  <Skeleton width={56} height={10} borderRadius={4} />
                </View>
              </View>
            </SkeletonCard>
          ))}
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={['#166534']}
              tintColor="#166534"
            />
          }
        >
          {notifications.length === 0 ? (
            <View style={styles.emptyState}>
              <LinearGradient
                colors={['#f0fdf4', '#dcfce7', '#bbf7d0']}
                style={styles.emptyIconBg}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.emptyIconGlow} />
                <Bell size={64} color="#15803d" strokeWidth={2} />
              </LinearGradient>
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

      {/* Notification Detail Modal */}
      <NotificationDetailModal />
    </View>
  );
};

export default NotificationsScreen;
