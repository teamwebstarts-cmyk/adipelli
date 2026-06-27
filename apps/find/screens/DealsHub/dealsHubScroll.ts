import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

/** Normalize home chip / API category strings for For You bucket matching. */
export function normalizeCategoryKey(raw?: string | null): string {
  if (!raw?.trim()) return "";
  return raw.trim().replace(/_/g, " ").toLowerCase();
}

export function findCategoryBucketKey(
  buckets: ReadonlyArray<{ key: string; label: string }>,
  target?: string | null,
): string | undefined {
  const needle = normalizeCategoryKey(target);
  if (!needle) return undefined;
  return buckets.find(
    (bucket) =>
      bucket.key === needle || normalizeCategoryKey(bucket.label) === needle,
  )?.key;
}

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

// ponytail: self-check — fails if bucket matching breaks
if (__DEV__) {
  const demo = [
    { key: "grocery", label: "Grocery" },
    { key: "snacks", label: "Snacks" },
  ] as const;
  console.assert(findCategoryBucketKey(demo, "Grocery") === "grocery");
  console.assert(findCategoryBucketKey(demo, "snacks") === "snacks");
  console.assert(findCategoryBucketKey(demo, "missing") === undefined);
}
