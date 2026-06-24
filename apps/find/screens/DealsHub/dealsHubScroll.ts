import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

/** Minimal scroll event for re-syncing parent header when a tab becomes active. */
export function scrollEventAt(y: number): NativeSyntheticEvent<NativeScrollEvent> {
  return {
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 0, height: 0 },
      layoutMeasurement: { width: 0, height: 0 },
    },
  } as NativeSyntheticEvent<NativeScrollEvent>;
}
