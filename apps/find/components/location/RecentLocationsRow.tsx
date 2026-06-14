/**
 * RecentLocationsRow
 * ──────────────────
 * A horizontal chip-row of the user's last few saved addresses. Tapping a
 * chip instantly switches the home feed to that location. Designed to feel
 * like the Swiggy/Zomato "Recent" carousel that appears just under the
 * address bar on the home screen.
 *
 * Behaviour:
 *   - Hidden when there are zero recents.
 *   - The first chip is the "current" location (slightly elevated).
 *   - Each chip is one tap → calls onPick(addr) → the parent updates the
 *     location service + reloads deals.
 *
 * The component is presentational. Data loading and selection state live
 * in the parent (Dashboard).
 */

import React, { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, Clock, MapPin } from "lucide-react-native";

import { FIGMA_FONT } from "@/theme/fonts";
import { useFigmaScale } from "@/hooks/useFigmaScale";
import type { Address } from "@/services/location";

export type RecentLocationsRowProps = {
  recents: Address[];
  currentLocation: Address | null;
  onPick: (addr: Address) => void;
  onSeeAll: () => void;
  loading?: boolean;
  maxVisible?: number;
};

function shortLabel(addr: Address, max = 18): string {
  const base = addr.label || addr.address || "Saved place";
  if (base.length <= max) return base;
  return `${base.substring(0, max - 1)}…`;
}

function timeAgo(ts: string | undefined): string | null {
  if (!ts) return null;
  const ms = Date.now() - new Date(ts).getTime();
  if (ms < 60_000) return "Just now";
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return null;
}

export function RecentLocationsRow({
  recents,
  currentLocation,
  onPick,
  onSeeAll,
  loading,
  maxVisible = 6,
}: RecentLocationsRowProps) {
  const insets = useSafeAreaInsets();
  const { u } = useFigmaScale();

  /* Dedupe and clip the recents list. */
  const items = useMemo(() => {
    const seen = new Set<string>();
    const out: Address[] = [];
    for (const r of recents) {
      const key = `${r.lat},${r.lng}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(r);
      if (out.length >= maxVisible) break;
    }
    return out;
  }, [recents, maxVisible]);

  if (loading) {
    return (
      <View style={[styles.wrap, { paddingHorizontal: u(16), marginTop: u(8) }]}>
        <View style={[styles.skeletonChip, { height: u(34), borderRadius: u(17), marginRight: u(8) }]} />
        <View style={[styles.skeletonChip, { height: u(34), borderRadius: u(17), width: u(110) }]} />
      </View>
    );
  }

  if (items.length === 0) return null;

  return (
    <View style={[styles.wrap, { marginTop: u(10) }]}>
      <View style={[styles.header, { paddingHorizontal: u(16), marginBottom: u(8) }]}>
        <View style={styles.titleRow}>
          <Clock size={12} color="#94A3B8" strokeWidth={2.2} />
          <Text style={[styles.titleText, { fontSize: u(11), marginLeft: u(5) }]}>
            Recent locations
          </Text>
        </View>
        <Pressable
          onPress={onSeeAll}
          accessibilityRole="button"
          accessibilityLabel="See all recent locations"
          style={({ pressed }) => [styles.seeAll, pressed && { opacity: 0.5 }]}
          hitSlop={8}
        >
          <Text style={[styles.seeAllText, { fontSize: u(11) }]}>See all</Text>
          <ChevronRight size={11} color="#FE5200" strokeWidth={2.4} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: u(16), paddingBottom: u(2) }}
      >
        {items.map((addr) => {
          const isCurrent =
            currentLocation &&
            currentLocation.lat === addr.lat &&
            currentLocation.lng === addr.lng;
          const ago = timeAgo(addr.timestamp);
          return (
            <Pressable
              key={`${addr.lat},${addr.lng}`}
              onPress={() => onPick(addr)}
              accessibilityRole="button"
              accessibilityLabel={`Use ${shortLabel(addr)}`}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: isCurrent ? "#FFF1E5" : "#FFFFFF",
                  borderColor: isCurrent ? "#FE5200" : "#FFE6D5",
                  paddingHorizontal: u(12),
                  paddingVertical: u(8),
                  borderRadius: u(14),
                  marginRight: u(8),
                },
                pressed && { opacity: 0.6 },
              ]}
            >
              <View
                style={[
                  styles.chipIconWrap,
                  {
                    width: u(22),
                    height: u(22),
                    borderRadius: u(11),
                    backgroundColor: isCurrent ? "#FE5200" : "rgba(254,82,0,0.10)",
                    marginRight: u(6),
                  },
                ]}
              >
                <MapPin
                  size={12}
                  color={isCurrent ? "#FFFFFF" : "#FE5200"}
                  strokeWidth={2.2}
                />
              </View>
              <View style={styles.chipTextWrap}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.chipLabel,
                    {
                      color: isCurrent ? "#0F172A" : "#0F172A",
                      fontSize: u(12),
                    },
                  ]}
                >
                  {shortLabel(addr)}
                </Text>
                {ago ? (
                  <Text style={[styles.chipSub, { fontSize: u(10) }]}>{ago}</Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}

        {loading ? (
          <View style={[styles.loadingDot, { marginLeft: u(4) }]}>
            <ActivityIndicator size="small" color="#FE5200" />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {},
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  titleText: {
    fontFamily: FIGMA_FONT.medium,
    fontWeight: "600",
    color: "#94A3B8",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  seeAll: {
    flexDirection: "row",
    alignItems: "center",
  },
  seeAllText: {
    fontFamily: FIGMA_FONT.medium,
    fontWeight: "600",
    color: "#FE5200",
    marginRight: 2,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
  },
  chipIconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  chipTextWrap: {
    maxWidth: 130,
  },
  chipLabel: {
    fontFamily: FIGMA_FONT.semibold,
    fontWeight: "600",
  },
  chipSub: {
    fontFamily: FIGMA_FONT.regular,
    fontWeight: "400",
    color: "#94A3B8",
    marginTop: 1,
  },
  skeletonChip: {
    backgroundColor: "#F1F5F9",
  },
  loadingDot: {
    alignSelf: "center",
  },
});
