import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { apiWithAuth } from './utils';

// Try to import expo-notifications, but handle gracefully if it fails (e.g., in Expo Go SDK 53+)
let Notifications: any = null;
let isNotificationsAvailable = false;

// Check if we're in Expo Go (where push notifications are not available in SDK 53+)
// executionEnvironment can be 'storeClient' (Expo Go), 'standalone' (production build), or 'bare' (bare React Native)
const isExpoGo = Constants.executionEnvironment === 'storeClient' || 
                 (Constants.appOwnership === 'expo' && !Constants.isDevice);

// Initialize notifications only if NOT in Expo Go
if (isExpoGo) {
  // In Expo Go, push notifications are not available in SDK 53+
  // Don't even try to load the module to avoid errors
  isNotificationsAvailable = false;
} else {
  // Only try to load the module if we're NOT in Expo Go
  try {
    // Try to import expo-notifications
    Notifications = require('expo-notifications');
    isNotificationsAvailable = true;
    
    // Configure how notifications are handled when the app is in the foreground
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
    } catch (error: any) {
      // If setNotificationHandler fails, mark as unavailable
      console.warn('[PushNotifications] Could not set notification handler:', error);
      isNotificationsAvailable = false;
      Notifications = null;
    }
  } catch (error: any) {
    // If import fails, mark as unavailable
    const errorMessage = error?.message || String(error);
    if (errorMessage.includes('removed from Expo Go') || errorMessage.includes('development build')) {
      // Silently handle - this is expected in Expo Go
      isNotificationsAvailable = false;
    } else {
      console.warn('[PushNotifications] expo-notifications is not available:', error);
      isNotificationsAvailable = false;
    }
    Notifications = null;
  }
}

export class PushNotificationService {
  private expoPushToken: string | null = null;

  /**
   * Request notification permissions from the user
   */
  async requestPermissions(): Promise<boolean> {
    if (!isNotificationsAvailable || !Notifications) {
      console.warn('[PushNotifications] Notifications are not available');
      return false;
    }

    try {
      if (!Device.isDevice) {
        console.warn('[PushNotifications] Push notifications only work on physical devices');
        return false;
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('[PushNotifications] Failed to get push notification permissions');
        return false;
      }

      return true;
    } catch (error) {
      console.error('[PushNotifications] Error requesting permissions:', error);
      return false;
    }
  }

  /**
   * Get the Expo push token for this device
   */
  async getExpoPushToken(): Promise<string | null> {
    if (!isNotificationsAvailable || !Notifications) {
      console.warn('[PushNotifications] Notifications are not available');
      return null;
    }

    try {
      if (!Device.isDevice) {
        console.warn('[PushNotifications] Push notifications only work on physical devices');
        return null;
      }

      // Request permissions first
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return null;
      }

      // Get the project ID from app config
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

      if (!projectId) {
        console.error('[PushNotifications] No Expo project ID found');
        return null;
      }

      // Get the Expo push token
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId,
      });

      this.expoPushToken = tokenData.data;
      console.log('[PushNotifications] Got Expo push token:', this.expoPushToken);

      return this.expoPushToken;
    } catch (error) {
      console.error('[PushNotifications] Error getting Expo push token:', error);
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
   */
  setupNotificationListeners(
    onNotificationReceived?: (notification: any) => void,
    onNotificationTapped?: (response: any) => void
  ) {
    if (!isNotificationsAvailable || !Notifications) {
      console.warn('[PushNotifications] Notifications are not available');
      return () => {}; // Return empty cleanup function
    }

    try {
      // Listener for when a notification is received while app is in foreground
      const receivedSubscription = Notifications.addNotificationReceivedListener((notification: any) => {
        console.log('[PushNotifications] Notification received:', notification);
        if (onNotificationReceived) {
          onNotificationReceived(notification);
        }
      });

      // Listener for when user taps on a notification
      const responseSubscription = Notifications.addNotificationResponseReceivedListener((response: any) => {
        console.log('[PushNotifications] Notification tapped:', response);
        if (onNotificationTapped) {
          onNotificationTapped(response);
        }
      });

      // Return cleanup function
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
   * Get the current badge count
   */
  async getBadgeCount(): Promise<number> {
    if (!isNotificationsAvailable || !Notifications) {
      return 0;
    }

    try {
      return await Notifications.getBadgeCountAsync();
    } catch (error) {
      console.error('[PushNotifications] Error getting badge count:', error);
      return 0;
    }
  }

  /**
   * Set the badge count
   */
  async setBadgeCount(count: number): Promise<void> {
    if (!isNotificationsAvailable || !Notifications) {
      return;
    }

    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.error('[PushNotifications] Error setting badge count:', error);
    }
  }

  /**
   * Clear all notifications
   */
  async clearAllNotifications(): Promise<void> {
    if (!isNotificationsAvailable || !Notifications) {
      return;
    }

    try {
      await Notifications.dismissAllNotificationsAsync();
      await this.setBadgeCount(0);
    } catch (error) {
      console.error('[PushNotifications] Error clearing notifications:', error);
    }
  }

  /**
   * Schedule a local notification (for testing)
   */
  async scheduleLocalNotification(
    title: string,
    body: string,
    data?: Record<string, any>,
    seconds: number = 1
  ): Promise<string | null> {
    if (!isNotificationsAvailable || !Notifications) {
      console.warn('[PushNotifications] Notifications are not available');
      return null;
    }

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
