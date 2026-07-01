import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  DeviceEventEmitter,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { fetchWithCache, queryKeys, queryTTL } from '@/hooks/query';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { session } from '@/services/sessionManager';
import { notificationService } from '@/services';
import { resolveImageUrl } from '@/services/utils';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import type { INotification } from '@adipeli/shared-types/src/notification';

import {
  NOTIFICATIONS_LAYOUT,
  type NotificationItem,
  type NotificationLead,
} from './notificationsScreenAssets';
import {
  NotificationDivider,
  NotificationRow,
  NotificationsSkeleton,
} from './notificationsFigmaUi';

// ─── Data helpers ────────────────────────────────────────────────────────────

function getDataField(n: INotification, key: string): string | undefined {
  const d = n.data as unknown;
  if (!d) return undefined;
  if (d instanceof Map) return d.get(key) || undefined;
  if (typeof d === 'object') return (d as Record<string, string>)[key] || undefined;
  return undefined;
}

function formatTimeAgo(date: Date | string | undefined): string {
  if (!date) return 'Just Now';
  const now = new Date();
  const d = new Date(date);
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diff < 60) return 'Just Now';
  if (diff < 3600) {
    const m = Math.floor(diff / 60);
    return m === 1 ? '1 Min Ago' : `${m} Min Ago`;
  }
  if (diff < 86400) {
    const h = Math.floor(diff / 3600);
    return h === 1 ? '1 Hour Ago' : `${h} Hours Ago`;
  }
  if (diff < 604800) {
    const day = Math.floor(diff / 86400);
    return day === 1 ? '1 Day Ago' : `${day} Days Ago`;
  }
  const wk = Math.floor(diff / 604800);
  return wk === 1 ? '1 Week Ago' : `${wk} Weeks Ago`;
}

function resolveLead(n: INotification): NotificationLead {
  const candidates = ['imageUrl', 'storeImage', 'productImage', 'image'];
  for (const key of candidates) {
    const raw = getDataField(n, key);
    if (raw) {
      const resolved = resolveImageUrl(raw);
      if (resolved) return { kind: 'url', uri: resolved };
    }
  }
  return { kind: 'storeIcon' };
}

function apiNotificationToItem(n: INotification): NotificationItem {
  const type = getDataField(n, 'type');
  let title = n.title ?? 'Notification';
  if (type === 'smart_nearby' && title === 'Smart Notifications') {
    title = 'Nearby Stores';
  }
  return {
    id: String(n._id ?? ''),
    title,
    description: n.body ?? '',
    timeAgo: formatTimeAgo(n.createdAt),
    unread: !n.read,
    lead: resolveLead(n),
    _raw: n,
  };
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const { u, screenWidth, sx } = useFigmaScale(NOTIFICATIONS_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = NOTIFICATIONS_LAYOUT;
  const padX = u(layout.contentPadX);

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const user = await session.getUser();
      if (!user?._id) {
        setItems([]);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const list = (await fetchWithCache(
        queryKeys.notifications({ userId: user._id, channel: 'inapp' }),
        () => notificationService.find({ userId: user._id, channel: 'inapp' }),
        { staleTime: queryTTL.short },
      )) as INotification[];

      const mapped: NotificationItem[] = (list || [])
        .map(apiNotificationToItem)
        .filter((item) => item.id.length > 0);

      const seen = new Set<string>();
      const unique = mapped.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });

      unique.sort((a, b) => {
        const tA = (a._raw as INotification)?.createdAt
          ? new Date((a._raw as INotification).createdAt!).getTime()
          : 0;
        const tB = (b._raw as INotification)?.createdAt
          ? new Date((b._raw as INotification).createdAt!).getTime()
          : 0;
        return tB - tA;
      });

      setItems(unique);
      DeviceEventEmitter.emit('notification_updated');
    } catch (err) {
      console.warn('[Notifications] Fetch error:', err);
      setItems([]);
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
        fetchNotifications();
      }
    }, [fetchNotifications]),
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchNotifications();
  }, [fetchNotifications]);

  const handlePress = useCallback(
    async (item: NotificationItem) => {
      if (item.unread) {
        setItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n)),
        );
        try {
          const raw = item._raw as INotification;
          if (raw?._id) {
            await notificationService.markAsRead(String(raw._id));
            DeviceEventEmitter.emit('notification_updated');
          }
        } catch {
          setItems((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, unread: true } : n)),
          );
        }
      }

      const raw = item._raw as INotification;
      const type = getDataField(raw, 'type');
      if (type === 'streak_reminder') {
        const storeId = getDataField(raw, 'storeId') || '';
        if (storeId) navigation.navigate('coffee-streak', { storeId });
      }
    },
    [navigation],
  );

  const handleDelete = useCallback(
    async (item: NotificationItem) => {
      setItems((prev) => prev.filter((n) => n.id !== item.id));
      try {
        const raw = item._raw as INotification;
        if (raw?._id) {
          await notificationService.delete(String(raw._id));
          DeviceEventEmitter.emit('notification_updated');
        }
      } catch (err) {
        console.warn('[Notifications] Delete error:', err);
        fetchNotifications();
      }
    },
    [fetchNotifications],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const displayItems = useMemo<NotificationItem[]>(() => {
    if (isLoading) return [];
    return items;
  }, [items, isLoading]);

  const isEmpty = !isLoading && items.length === 0;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        stickyHeader: {
          paddingHorizontal: padX,
          paddingTop: insets.top + u(16),
          paddingBottom: u(layout.subtitleMarginBottom),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
        },
        scrollContent: {
          flexGrow: 1,
          paddingHorizontal: padX,
          paddingBottom: insets.bottom + u(32),
        },
        emptyWrap: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: u(350),
          paddingBottom: u(60),
        },
      }),
    [insets.bottom, insets.top, layout, padX, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={{ flex: 1 }}>
        <View style={styles.stickyHeader}>
          <FyngoScreenHeader
            u={u}
            title="Notifications"
            onBack={handleBack}
            titleMarginBottom={layout.subtitleMarginTop}
          />
          <Text style={styles.subtitle}>Alerts & milestone updates</Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={FIGMA_COLORS.primary}
              colors={[FIGMA_COLORS.primary]}
            />
          }
        >
          {isLoading ? (
            <NotificationsSkeleton u={u} screenWidth={screenWidth} />
          ) : isEmpty ? (
            <View style={styles.emptyWrap}>
              <FyngoEmptyState
                u={u}
                title="No Notifications"
                description="You're all caught up! We'll alert you when something new arrives."
              />
            </View>
          ) : (
            <>
              {displayItems.map((item, index) => (
                <View key={`${item.id}-${index}`}>
                  <NotificationRow
                    u={u}
                    item={item}
                    onPress={() => handlePress(item)}
                    onCancel={() => handleDelete(item)}
                  />
                  {index < displayItems.length - 1 && (
                    <NotificationDivider u={u} screenWidth={screenWidth} />
                  )}
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}
