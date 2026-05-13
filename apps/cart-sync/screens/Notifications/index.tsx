import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  RefreshControl,
  Modal,
  Pressable,
} from "react-native";
import {
  X,
  Clock,
  CheckCircle,
  ArrowRight,
} from "lucide-react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { notificationService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { INotification } from "@adipeli/shared-types/src/notification";
import { useFeedback } from "../../components/FeedbackSystem";
import {
  NotificationAccent,
  NotificationFigmaCard,
  NotificationFigmaEmpty,
  NotificationFigmaHomeBar,
  NotificationFigmaSkeleton,
  NotificationsFigmaShell,
  useNotificationsFigmaLayout,
  u,
} from "./NotificationsFigmaView";

interface NotificationItem {
  id: string;
  accent: NotificationAccent;
  title: string;
  message: string;
  time: string;
  tall?: boolean;
  read?: boolean;
  notification: INotification;
}

const NotificationsScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const feedback = useFeedback();
  const { screenW, sx, contentW, contentInsetX } = useNotificationsFigmaLayout();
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

  const getNotificationAccent = (notification: INotification): NotificationAccent => {
    const title = notification.title?.toLowerCase() || "";
    const body = notification.body?.toLowerCase() || "";

    if (
      title.includes("approved") ||
      body.includes("approved") ||
      body.includes("verified") ||
      title.includes("store approved")
    ) {
      return "success";
    }

    if (
      title.includes("pending approval") ||
      title.includes("under review") ||
      body.includes("pending approval") ||
      body.includes("under review")
    ) {
      return "pending";
    }

    if (
      title.includes("low stock") ||
      title.includes("critical stock") ||
      title.includes("out of stock") ||
      body.includes("low stock") ||
      body.includes("out of stock")
    ) {
      return "alert";
    }

    return "success";
  };

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    if (!user?._id) {
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    try {
      if (!isRefresh) setIsLoading(true);

      const fetchedNotifications = await notificationService.find({
        includeStoreTeam: true,
        channel: "inapp",
      });

      const formattedNotifications: NotificationItem[] = (fetchedNotifications || []).map((notif) => {
        const body = notif.body || "";
        return {
          id: notif._id || "",
          accent: getNotificationAccent(notif),
          title: notif.title || "Notification",
          message: body,
          time: formatTimeAgo(notif.createdAt),
          tall: body.length > 95,
          read: notif.read || false,
          notification: notif,
        };
      });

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

  const fetchNotificationsRef = useRef(fetchNotifications);
  fetchNotificationsRef.current = fetchNotifications;

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchNotifications(true);
  }, [fetchNotifications]);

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

  const dismissNotification = async (id: string, notification: INotification) => {
    try {
      if (!notification.read) {
        await notificationService.markAsRead(id);
      }
      await notificationService.delete(id);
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

  const openModal = (item: NotificationItem) => {
    if (!item.read) {
      handleMarkAsRead(item.id, item.notification);
    }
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

    return (
      <Modal visible={modalVisible} transparent animationType="none" onRequestClose={closeModal}>
        <Pressable style={modalStyles.overlay} onPress={closeModal}>
          <Animated.View
            style={[
              modalStyles.container,
              {
                opacity: modalOpacity,
                transform: [{ scale: modalScale }],
              },
            ]}
          >
            <Pressable onPress={(e) => e.stopPropagation()} style={modalStyles.card}>
              <TouchableOpacity style={modalStyles.closeButton} onPress={closeModal} activeOpacity={0.7}>
                <X size={20} color="#6B7280" strokeWidth={2.5} />
              </TouchableOpacity>

              <Text style={modalStyles.title}>{selectedNotification.title}</Text>
              <Text style={modalStyles.message}>{selectedNotification.message}</Text>

              <View style={modalStyles.timeRow}>
                <Clock size={16} color="#9f9e9e" strokeWidth={2.5} />
                <Text style={modalStyles.time}>{selectedNotification.time}</Text>
              </View>

              {selectedNotification.read ? (
                <View style={modalStyles.readBadge}>
                  <CheckCircle size={14} color="#04c129" strokeWidth={2.5} />
                  <Text style={modalStyles.readBadgeText}>Read</Text>
                </View>
              ) : null}

              <View style={modalStyles.actions}>
                <TouchableOpacity style={modalStyles.secondaryBtn} onPress={closeModal} activeOpacity={0.7}>
                  <Text style={modalStyles.secondaryBtnText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={modalStyles.dangerBtn}
                  onPress={() => {
                    dismissNotification(selectedNotification.id, selectedNotification.notification);
                    closeModal();
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={modalStyles.dangerBtnText}>Dismiss</Text>
                </TouchableOpacity>
                {!selectedNotification.read ? (
                  <TouchableOpacity
                    style={modalStyles.primaryBtn}
                    onPress={() => {
                      handleMarkAsRead(selectedNotification.id, selectedNotification.notification);
                      closeModal();
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={modalStyles.primaryBtnText}>Mark as Read</Text>
                    <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.5} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    );
  };

  return (
    <NotificationsFigmaShell
      onBack={() => navigation.goBack()}
      scrollProps={{
        refreshControl: (
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={["#083b30"]} tintColor="#083b30" />
        ),
      }}
    >
      {isLoading && notifications.length === 0 ? (
        <NotificationFigmaSkeleton sx={sx} screenW={screenW} />
      ) : notifications.length === 0 ? (
        <NotificationFigmaEmpty sx={sx} />
      ) : (
        <>
          {notifications.map((item, index) => (
            <NotificationFigmaCard
              key={item.id}
              item={{
                id: item.id,
                accent: item.accent,
                title: item.title,
                body: item.message,
                timeLabel: item.time,
                tall: item.tall,
                read: item.read,
              }}
              sx={sx}
              contentW={contentW}
              contentInsetX={contentInsetX}
              marginTop={index === 0 ? 0 : u(11, sx)}
              onPress={() => openModal(item)}
            />
          ))}
          <NotificationFigmaHomeBar sx={sx} />
        </>
      )}

      <NotificationDetailModal />
    </NotificationsFigmaShell>
  );
};

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  container: {
    width: "100%",
    maxWidth: 400,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#e9e9e9",
  },
  closeButton: {
    alignSelf: "flex-end",
    padding: 4,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Parkinsans_600SemiBold",
    fontSize: 18,
    color: "#070606",
    marginBottom: 12,
  },
  message: {
    fontFamily: "Parkinsans_400Regular",
    fontSize: 14,
    lineHeight: 22,
    color: "#9f9e9e",
    marginBottom: 16,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  time: {
    fontFamily: "Parkinsans_400Regular",
    fontSize: 12,
    color: "#9f9e9e",
  },
  readBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 16,
  },
  readBadgeText: {
    fontFamily: "Parkinsans_500Medium",
    fontSize: 12,
    color: "#04c129",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  secondaryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: "#f0f0f0",
  },
  secondaryBtnText: {
    fontFamily: "Parkinsans_500Medium",
    fontSize: 14,
    color: "#070606",
  },
  dangerBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: "#fee2e2",
  },
  dangerBtnText: {
    fontFamily: "Parkinsans_500Medium",
    fontSize: 14,
    color: "#f51414",
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: "#083b30",
  },
  primaryBtnText: {
    fontFamily: "Parkinsans_500Medium",
    fontSize: 14,
    color: "#ffffff",
  },
});

export default NotificationsScreen;
