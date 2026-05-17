import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Maps Android system back (gesture / hardware) to the same action as the in-app back control.
 * Listener is active only while the hosting screen is focused.
 */
export function useHardwareBack(onBack: () => void, enabled = true) {
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;

      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        onBack();
        return true;
      });

      return () => sub.remove();
    }, [enabled, onBack]),
  );
}

/**
 * Custom back stack for tab screens (modals, inner routes).
 * Return true when handled; false lets Android exit or navigate up.
 */
export function useHardwareBackHandler(handler: () => boolean, enabled = true) {
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;

      const sub = BackHandler.addEventListener('hardwareBackPress', handler);
      return () => sub.remove();
    }, [enabled, handler]),
  );
}
