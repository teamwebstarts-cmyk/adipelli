import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiWithAuth } from './utils';

export const PUSH_NOTIFICATIONS_ENABLED_KEY = 'settings_push_notifications_enabled';

export const getPushNotificationsEnabled = async (): Promise<boolean> => {
  try {
    const stored = await AsyncStorage.getItem(PUSH_NOTIFICATIONS_ENABLED_KEY);
    if (stored === null) return true;
    return stored === 'true';
  } catch (error) {
    console.warn('[PushNotifications] Failed reading notification preference:', error);
    return true;
  }
};

export const setPushNotificationsEnabled = async (enabled: boolean): Promise<void> => {
  try {
    await AsyncStorage.setItem(PUSH_NOTIFICATIONS_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch (error) {
    console.warn('[PushNotifications] Failed saving notification preference:', error);
  }
};

// Configure how notifications are handled when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => {
    const enabled = await getPushNotificationsEnabled();
    return {
      shouldShowAlert: enabled,
      shouldPlaySound: enabled,
      shouldSetBadge: enabled,
      shouldShowBanner: enabled,
      shouldShowList: enabled,
    };
  },
});

export class PushNotificationService {
  private expoPushToken: string | null = null;

  /**
   * Request notification permissions from the user
   * This will show a system permission dialog on iOS and Android 13+
   */
  async requestPermissions(): Promise<boolean> {
    try {
      if (!Device.isDevice) {
        console.warn('[PushNotifications] Push notifications only work on physical devices');
        return false;
      }

      // Check current permission status
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // Request permissions if not already granted
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowBadge: true,
            allowSound: true,
          },
        });
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('[PushNotifications] Failed to get push notification permissions. Status:', finalStatus);
        return false;
      }

      console.log('[PushNotifications] Permissions granted successfully');
      return true;
    } catch (error) {
      console.error('[PushNotifications] Error requesting permissions:', error);
      return false;
    }
  }

  /**
   * Get the Expo push token for this device
   * This token is used by the backend to send push notifications to this device
   */
  async getExpoPushToken(): Promise<string | null> {
    try {
      if (!Device.isDevice) {
        console.warn('[PushNotifications] Push notifications only work on physical devices');
        return null;
      }

      // Android: Create notification channel BEFORE permission request (required for Android 13+)
      // Channel name "Link Stores" is shown in notification settings; must exist before permission prompt appears
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Link Stores',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#166534',
        });
      }

      // Request permissions (required for getting push token)
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        console.warn('[PushNotifications] Cannot get push token without permissions');
        return null;
      }

      // Get the project ID from app config (required for Expo Push Notification service)
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

      if (!projectId) {
        console.error('[PushNotifications] No Expo project ID found. Make sure EAS projectId is configured in app.json');
        return null;
      }

      // Get the Expo push token from Expo's Push Notification service
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId,
      });

      this.expoPushToken = tokenData.data;
      console.log('[PushNotifications] Got Expo push token:', this.expoPushToken);

      return this.expoPushToken;
    } catch (error: any) {
      console.error('[PushNotifications] Error getting Expo push token:', error);
      // Handle specific error cases
      if (error?.code === 'E_NOTIFICATIONS_PERMISSION_DENIED') {
        console.error('[PushNotifications] Permission denied. User needs to enable notifications in device settings.');
      }
      return null;
    }
  }

  /**
   * Register the push token with the backend
   */
  async registerPushToken(userId: string): Promise<boolean> {
    try {
      const token = await this.getExpoPushToken();
      if (!token) {
        return false;
      }

      await apiWithAuth.put(`/users/${userId}/push-token`, {
        pushToken: token,
        platform: Platform.OS,
        deviceId: Constants.deviceId,
      });

      console.log('[PushNotifications] Push token registered with backend');
      return true;
    } catch (error) {
      console.error('[PushNotifications] Error registering push token:', error);
      return false;
    }
  }

  /**
   * Unregister the push token from the backend
   */
  async unregisterPushToken(userId: string): Promise<boolean> {
    try {
      await apiWithAuth.delete(`/users/${userId}/push-token`);

      console.log('[PushNotifications] Push token unregistered from backend');
      this.expoPushToken = null;
      return true;
    } catch (error) {
      console.error('[PushNotifications] Error unregistering push token:', error);
      return false;
    }
  }

  /**
   * Set up notification listeners
   * @param onNotificationReceived - Callback when notification is received (app in foreground)
   * @param onNotificationTapped - Callback when user taps on a notification
   * @returns Cleanup function to remove listeners
   */
  setupNotificationListeners(
    onNotificationReceived?: (notification: Notifications.Notification) => void,
    onNotificationTapped?: (response: Notifications.NotificationResponse) => void
  ): () => void {
    try {
      // Listener for when a notification is received while app is in foreground
      const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
        console.log('[PushNotifications] Notification received (foreground):', notification.request.content.title);
        if (onNotificationReceived) {
          onNotificationReceived(notification);
        }
      });

      // Listener for when user taps on a notification (app in background or closed)
      const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
        console.log('[PushNotifications] Notification tapped:', response.notification.request.content.title);
        if (onNotificationTapped) {
          onNotificationTapped(response);
        }
      });

      // Return cleanup function to remove listeners
      return () => {
        receivedSubscription.remove();
        responseSubscription.remove();
      };
    } catch (error) {
      console.error('[PushNotifications] Error setting up listeners:', error);
      return () => {}; // Return empty cleanup function
    }
  }

  /**
   * Get the current badge count (iOS only, Android doesn't support badge counts)
   */
  async getBadgeCount(): Promise<number> {
    try {
      if (Platform.OS === 'ios') {
        return await Notifications.getBadgeCountAsync();
      }
      return 0; // Android doesn't support badge counts
    } catch (error) {
      console.error('[PushNotifications] Error getting badge count:', error);
      return 0;
    }
  }

  /**
   * Set the badge count (iOS only, Android doesn't support badge counts)
   */
  async setBadgeCount(count: number): Promise<void> {
    try {
      if (Platform.OS === 'ios') {
        await Notifications.setBadgeCountAsync(count);
      }
      // Android doesn't support badge counts, so we silently ignore
    } catch (error) {
      console.error('[PushNotifications] Error setting badge count:', error);
    }
  }

  /**
   * Clear all notifications from the notification tray
   */
  async clearAllNotifications(): Promise<void> {
    try {
      await Notifications.dismissAllNotificationsAsync();
      if (Platform.OS === 'ios') {
        await this.setBadgeCount(0);
      }
    } catch (error) {
      console.error('[PushNotifications] Error clearing notifications:', error);
    }
  }

  /**
   * Schedule a local notification (for testing or delayed notifications)
   */
  async scheduleLocalNotification(
    title: string,
    body: string,
    data?: Record<string, any>,
    seconds: number = 1
  ): Promise<string | null> {
    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds,
        },
      });

      console.log('[PushNotifications] Local notification scheduled:', notificationId);
      return notificationId;
    } catch (error) {
      console.error('[PushNotifications] Error scheduling local notification:', error);
      return null;
    }
  }
}

// Export singleton instance
export const pushNotificationService = new PushNotificationService();
