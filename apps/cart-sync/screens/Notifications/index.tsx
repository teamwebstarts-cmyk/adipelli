import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
} from "react-native";
import {
  Clock,
  CheckCircle,
} from "lucide-react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { notificationService } from "../../services";
import { useAuth } from "../../hooks/useAuth";
import { INotification } from "@adipeli/shared-types/src/notification";
import { useFeedback } from "../../components/FeedbackSystem";
import FigmaBottomSheetModal from "../../components/FigmaBottomSheetModal";
import {
  NotificationAccent,
  NotificationFigmaCard,
  NotificationFigmaEmpty,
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
    isModalOpenRef.current = true;
  };

  const closeModal = () => {
    setModalVisible(false);
    isModalOpenRef.current = false;
    setSelectedNotification(null);
  };

  const NotificationDetailModal = () => {
    if (!selectedNotification) return null;

    const actions = [
      {
        label: "CLOSE",
        variant: "outline" as const,
        onPress: closeModal,
      },
      {
        label: "DISMISS",
        variant: "danger" as const,
        onPress: () => {
          dismissNotification(selectedNotification.id, selectedNotification.notification);
          closeModal();
        },
      },
      ...(!selectedNotification.read
        ? [
            {
              label: "MARK AS READ",
              variant: "primary" as const,
              onPress: () => {
                handleMarkAsRead(selectedNotification.id, selectedNotification.notification);
                closeModal();
              },
            },
          ]
        : []),
    ];

    return (
      <FigmaBottomSheetModal
        visible={modalVisible}
        onRequestClose={closeModal}
        title={selectedNotification.title}
        message={selectedNotification.message}
        actions={actions}
      >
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
      </FigmaBottomSheetModal>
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
        </>
      )}

      <NotificationDetailModal />
    </NotificationsFigmaShell>
  );
};

const modalStyles = StyleSheet.create({
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    alignSelf: "center",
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
    marginTop: 12,
    alignSelf: "center",
  },
  readBadgeText: {
    fontFamily: "Parkinsans_500Medium",
    fontSize: 12,
    color: "#04c129",
  },
});

export default NotificationsScreen;
