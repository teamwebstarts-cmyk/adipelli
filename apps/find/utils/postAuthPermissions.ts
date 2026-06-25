import { requestCameraPermissionsAsync } from 'expo-camera';

import { pushNotificationService } from '../services';
import { ensureLocationEnabledAndPermissions } from './ensureLocationPermission';

/** ponytail: one bundled permission pass after login/sign-up per app session */
let postAuthPermissionsDone = false;

export function resetPostAuthPermissionsGuard(): void {
  postAuthPermissionsDone = false;
}

/**
 * Professional post-auth permission pass (Swiggy/Zomato-style):
 * notifications → location → camera. Non-blocking; denials are OK —
 * each feature re-asks in context later.
 */
export async function requestPostAuthPermissions(): Promise<void> {
  if (postAuthPermissionsDone) return;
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
    await requestCameraPermissionsAsync();
  } catch {
    /* optional */
  }
}
