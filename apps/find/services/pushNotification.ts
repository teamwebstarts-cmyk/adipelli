import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { apiWithAuth } from './utils';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export class PushNotificationService {
  private expoPushToken: string | null = null;
  private permissionRequestInFlight: Promise<boolean> | null = null;
  /** ponytail: skip retries when FCM/Firebase isn't configured in this build */
  private pushTokenUnavailable = false;

  private isPushUnavailableError(error: unknown): boolean {
    const msg = error instanceof Error ? error.message : String(error);
    return (
      msg.includes('FirebaseApp is not initialized') ||
      msg.includes('FCM') ||
      msg.includes('fcm-credentials')
    );
  }

  async requestPermissions(): Promise<boolean> {
    if (this.permissionRequestInFlight) {
      return this.permissionRequestInFlight;
    }
    this.permissionRequestInFlight = this._requestPermissionsOnce();
    try {
      return await this.permissionRequestInFlight;
    } finally {
      this.permissionRequestInFlight = null;
    }
  }

  private async _requestPermissionsOnce(): Promise<boolean> {
    try {
      if (!Device.isDevice) return false;
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      if (existingStatus === 'granted') return true;
      const { status } = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: true, allowSound: true },
      });
      return status === 'granted';
    } catch (error) {
      console.error('[PushNotifications] Error requesting permissions:', error);
      return false;
    }
  }

  async getExpoPushToken(options?: { requestIfNeeded?: boolean }): Promise<string | null> {
    if (this.pushTokenUnavailable) return null;
    try {
      if (!Device.isDevice) return null;

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Find',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#166534',
        });
      }

      const { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') {
        if (!options?.requestIfNeeded) return null;
        const hasPermission = await this.requestPermissions();
        if (!hasPermission) return null;
      }
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
      if (!projectId) {
        console.error('[PushNotifications] No Expo project ID in app.json');
        return null;
      }
      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      this.expoPushToken = tokenData.data;
      return this.expoPushToken;
    } catch (error: unknown) {
      if (this.isPushUnavailableError(error)) {
        this.pushTokenUnavailable = true;
        if (__DEV__) {
          console.warn(
            '[PushNotifications] Push token skipped — configure FCM/google-services.json for production builds.',
          );
        }
        return null;
      }
      console.error('[PushNotifications] Error getting push token:', error);
      return null;
    }
  }

  async registerPushToken(userId: string): Promise<boolean> {
    try {
      const token = await this.getExpoPushToken({ requestIfNeeded: false });
      if (!token) return false;
      await apiWithAuth.put(`/users/${userId}/push-token`, {
        pushToken: token,
        platform: Platform.OS,
        deviceId: Constants.deviceId,
      });
      return true;
    } catch (error) {
      console.error('[PushNotifications] Error registering push token:', error);
      return false;
    }
  }

  /** ponytail: 3 attempts with linear backoff; upgrade path: persist failure for settings UI */
  async registerPushTokenWithRetry(userId: string, maxAttempts = 3): Promise<boolean> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (await this.registerPushToken(userId)) return true;
      if (attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }
    return false;
  }

  async unregisterPushToken(userId: string): Promise<boolean> {
    try {
      await apiWithAuth.delete(`/users/${userId}/push-token`);
      this.expoPushToken = null;
      return true;
    } catch (error) {
      console.error('[PushNotifications] Error unregistering push token:', error);
      return false;
    }
  }

  setupNotificationListeners(
    onNotificationReceived?: (n: Notifications.Notification) => void,
    onNotificationTapped?: (r: Notifications.NotificationResponse) => void
  ): () => void {
    try {
      const received = Notifications.addNotificationReceivedListener((n) => onNotificationReceived?.(n));
      const response = Notifications.addNotificationResponseReceivedListener((r) => onNotificationTapped?.(r));
      return () => {
        received.remove();
        response.remove();
      };
    } catch (error) {
      return () => { };
    }
  }
}

export const pushNotificationService = new PushNotificationService();
