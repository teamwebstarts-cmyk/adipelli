import React, { useState, useCallback, useEffect, useRef } from "react";
import { RefreshControl } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { notificationService } from "../../services";
import { useQueryClient } from "@tanstack/react-query";
import { useNotificationsQuery, notificationsQueryKeys } from "../../hooks/useNotificationsQuery";
import { useAuth } from "../../hooks/useAuth";
import { INotification } from "@adipeli/shared-types/src/notification";
import { useFeedback } from "../../components/FeedbackSystem";
import {
  NotificationDetailSheet,
  NotificationFigmaEmpty,
  NotificationFigmaList,
  NotificationFigmaSkeleton,
  NotificationsFigmaShell,
  useNotificationsFigmaLayout,
} from "./NotificationsFigmaView";
import type { NotificationAccent, NotificationFigmaItem } from "./NotificationsFigmaView";
import type { NotificationIconKind } from "./notificationSvgAssets";
import {
  formatNotificationTimeLabel,
  getNotificationAccent,
  getNotificationDataField,
  getNotificationDataType,
  getNotificationIconKind,
  isNotificationBodyTall,
  notificationRowHasReviewTint,
  notificationShowsTitleDot,
} from "./notificationsShared";
import { useInitialSkeleton } from "../../hooks/useInitialSkeleton";

interface NotificationItem {
  id: string;
  accent: NotificationAccent;
  iconKind: NotificationIconKind;
  title: string;
  message: string;
  time: string;
  tall?: boolean;
  read?: boolean;
  showTitleDot: boolean;
  reviewTint: boolean;
  notification: INotification;
}

const NotificationsScreen = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const feedback = useFeedback();
  const queryClient = useQueryClient();
  const { screenW, sx, contentW, contentInsetX } = useNotificationsFigmaLayout();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const isModalOpenRef = useRef(false);

  // React Query — provides cached data on first paint; background refetch on focus
  const notificationsQuery = useNotificationsQuery(user?._id);
  const showNotificationsSkeleton = useInitialSkeleton(
    notificationsQuery.isLoading && !notificationsQuery.isFetched,
    notifications.length > 0
  );

  const mapNotification = useCallback((notif: INotification): NotificationItem => {
    const body = notif.body || "";
    const accent = getNotificationAccent(notif);
    return {
      id: notif._id || "",
      accent,
      iconKind: getNotificationIconKind(notif),
      title: notif.title || "Notification",
      message: body,
      time: formatNotificationTimeLabel(notif.createdAt),
      tall: isNotificationBodyTall(body),
      read: notif.read || false,
      showTitleDot: notificationShowsTitleDot(notif, accent),
      reviewTint: notificationRowHasReviewTint(notif),
      notification: notif,
    };
  }, []);

  const toFigmaItem = useCallback(
    (item: NotificationItem): NotificationFigmaItem => ({
      id: item.id,
      accent: item.accent,
      iconKind: item.iconKind,
      title: item.title,
      body: item.message,
      timeLabel: item.time,
      tall: item.tall,
      read: item.read,
      showTitleDot: item.showTitleDot,
      reviewTint: item.reviewTint,
    }),
    [],
  );

  // Transform raw INotification list → local NotificationItem list (sorted newest-first)
  const transformNotifications = useCallback(
    (rawList: INotification[]): NotificationItem[] =>
      (rawList || [])
        .map(mapNotification)
        .sort((a, b) => {
          const dateA = a.notification.createdAt ? new Date(a.notification.createdAt).getTime() : 0;
          const dateB = b.notification.createdAt ? new Date(b.notification.createdAt).getTime() : 0;
          return dateB - dateA;
        }),
    [mapNotification]
  );

  // Sync React Query cache → local state when data arrives
  useEffect(() => {
    const raw = notificationsQuery.data;
    if (!raw) return;
    setNotifications(transformNotifications(Array.isArray(raw) ? raw : []));
  }, [notificationsQuery.data, transformNotifications]);

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    if (!user?._id) return;
    await notificationsQuery.refetch();
  }, [user?._id, notificationsQuery]);

  // Pull-to-refresh
  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    notificationsQuery.refetch().finally(() => setIsRefreshing(false));
  }, [notificationsQuery]);

  // On focus: background refetch — no spinner when data is already cached
  useFocusEffect(
    useCallback(() => {
      if (user?._id) {
        notificationsQuery.refetch();
      }
    }, [user?._id, notificationsQuery])
  );

  const dismissNotification = async (id: string, notification: INotification) => {
    try {
      if (!notification.read) {
        await notificationService.markAsRead(id);
      }
      await notificationService.delete(id);
      // Update local state immediately
      setNotifications((prev) => prev.filter((notif) => notif.id !== id));
      // Also update the query cache so stale-while-revalidate doesn't re-add the dismissed item
      if (user?._id) {
        queryClient.setQueryData(
          notificationsQueryKeys.byUser(user._id),
          (old: INotification[] | undefined) =>
            (old || []).filter((n) => (n as any)._id !== id)
        );
      }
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
      setSelectedNotification((prev) =>
        prev && prev.id === id
          ? { ...prev, read: true, notification: { ...prev.notification, read: true } }
          : prev
      );
      // Keep query cache in sync
      if (user?._id) {
        queryClient.setQueryData(
          notificationsQueryKeys.byUser(user._id),
          (old: INotification[] | undefined) =>
            (old || []).map((n) => ((n as any)._id === id ? { ...n, read: true } : n))
        );
      }
    } catch (err: any) {
      console.error("[Notifications] Error marking as read:", err);
      feedback.error("Failed to mark notification as read");
    }
  };

  const navigateFromNotification = useCallback(
    (notification: INotification) => {
      const type = getNotificationDataType(notification)?.toLowerCase();
      const productId = getNotificationDataField(notification, "productId");

      if ((type === "low_stock" || type === "out_of_stock") && productId) {
        navigation.navigate("AppTabs", {
          screen: "inventory",
          params: {
            forceList: false,
            navToken: Date.now(),
            fromDashboardProduct: {
              _id: productId,
              productId,
              name: getNotificationDataField(notification, "productName") || notification.title || "Product",
            },
          },
        });
        return;
      }

      if (type === "product_approved" || type === "product_pending_approval") {
        navigation.navigate("AppTabs", { screen: "inventory", params: { forceList: true, navToken: Date.now() } });
        return;
      }

      if (type === "store_approved") {
        navigation.navigate("AppTabs", { screen: "home", params: { navToken: Date.now() } });
        return;
      }

      if (type === "streak_reminder") {
        navigation.navigate("CoffeeStreakProgram");
        return;
      }
    },
    [navigation]
  );

  const openModal = (item: NotificationItem) => {
    if (!item.read) {
      handleMarkAsRead(item.id, item.notification);
    }
    setSelectedNotification(item);
    setModalVisible(true);
    isModalOpenRef.current = true;
  };

  const closeModal = useCallback(() => {
    setModalVisible(false);
    isModalOpenRef.current = false;
    setSelectedNotification(null);
  }, []);

  const getViewAction = useCallback(
    (notification: INotification) => {
      const type = getNotificationDataType(notification)?.toLowerCase();
      if (
        type === "low_stock" ||
        type === "out_of_stock" ||
        type === "product_approved" ||
        type === "product_pending_approval" ||
        type === "store_approved" ||
        type === "streak_reminder"
      ) {
        return () => {
          navigateFromNotification(notification);
          closeModal();
        };
      }
      return undefined;
    },
    [navigateFromNotification, closeModal]
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation.navigate("AppTabs", { screen: "home" });
    }
  }, [navigation]);

  const canGoBack = Boolean(navigation.canGoBack?.());

  return (
    <NotificationsFigmaShell
      onBack={handleBack}
      showBackButton={canGoBack}
      scrollProps={{
        refreshControl: (
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={["#2a8a75"]} tintColor="#2a8a75" />
        ),
      }}
    >
      {showNotificationsSkeleton ? (
        <NotificationFigmaSkeleton sx={sx} screenW={screenW} />
      ) : notifications.length === 0 ? (
        <NotificationFigmaEmpty sx={sx} screenW={screenW} />
      ) : (
        <NotificationFigmaList
          items={notifications.map(toFigmaItem)}
          sx={sx}
          contentW={contentW}
          contentInsetX={contentInsetX}
          onPressItem={(figmaItem) => {
            const item = notifications.find((n) => n.id === figmaItem.id);
            if (item) openModal(item);
          }}
        />
      )}

      <NotificationDetailSheet
        visible={modalVisible}
        item={selectedNotification ? toFigmaItem(selectedNotification) : null}
        sx={sx}
        onRequestClose={closeModal}
        onDismiss={() => {
          if (selectedNotification) {
            dismissNotification(selectedNotification.id, selectedNotification.notification);
          }
          closeModal();
        }}
        onMarkAsRead={
          selectedNotification && !selectedNotification.read
            ? () => {
              handleMarkAsRead(selectedNotification.id, selectedNotification.notification);
              closeModal();
            }
            : undefined
        }
        onViewDetails={
          selectedNotification ? getViewAction(selectedNotification.notification) : undefined
        }
      />
    </NotificationsFigmaShell>
  );
};

export default NotificationsScreen;
