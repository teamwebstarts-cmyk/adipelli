import { Camera } from 'expo-camera';

// Import the concrete module, not the "../services" barrel. The barrel re-exports
// location.ts, which imports sessionManager, which imports this file — a cycle that
// leaves `session` undefined while location.ts constructs its service.
import { pushNotificationService } from '../services/pushNotification';
import { ensureLocationEnabledAndPermissions } from './ensureLocationPermission';

/** ponytail: one bundled permission pass per app session — triggered from Home, not Sign In */
let postAuthPermissionsDone = false;

export function resetPostAuthPermissionsGuard(): void {
  postAuthPermissionsDone = false;
}

/**
 * Post-auth permission pass (Swiggy/Zomato-style): notifications → location → camera.
 * Runs once when the user lands on Home — not on the sign-in screen.
 */
export async function requestPostAuthPermissions(userId?: string): Promise<void> {
  if (postAuthPermissionsDone) {
    if (userId) {
      await pushNotificationService.registerPushTokenWithRetry(userId).catch(() => { });
    }
    return;
  }
  postAuthPermissionsDone = true;

  try {
    await pushNotificationService.requestPermissions();
  } catch {
    /* optional */
  }

  try {
    await ensureLocationEnabledAndPermissions({ showAlerts: false });
  } catch {
    /* optional */
  }

  try {
    await Camera.requestCameraPermissionsAsync();
  } catch {
    /* optional */
  }

  if (userId) {
    await pushNotificationService.registerPushTokenWithRetry(userId).catch(() => { });
  }
}
