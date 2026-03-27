import React, { memo, useEffect, useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Coffee, ChevronRight } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { type IStreakRecord } from "@adipeli/shared-types/src/streakRecord";

interface StreakCardProps {
  streak: IStreakRecord | null;
  onScanPress: () => void;
  onClaimPress: () => void;
  onStartPress: () => void;
}

const TOTAL_DAYS = 7;

const StreakCard = memo(({ streak, onScanPress, onClaimPress, onStartPress }: StreakCardProps) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (streak?.status === "completed") {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
    }
  }, [streak?.status]);

  // State: Streak completed — reward ready
  if (streak?.status === "completed") {
    return (
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <TouchableOpacity onPress={onClaimPress} activeOpacity={0.85}>
          <LinearGradient colors={["#166534", "#14532d"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.card}>
            <View style={s.row}>
              <Text style={s.emoji}>🎉</Text>
              <Text style={s.titleWhite}>You earned a FREE coffee!</Text>
            </View>
            <Text style={s.subtitleWhite}>Visit {(streak as any).storeId?.name || "the store"} to claim your reward.</Text>
            <View style={s.claimBtn}>
              <Text style={s.claimBtnText}>Claim Reward</Text>
              <ChevronRight size={16} color="#fff" />
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  // State: Active streak (Day 1–6)
  if (streak && streak.currentStreak > 0 && streak.status === "active") {
    const day = streak.currentStreak;
    return (
      <TouchableOpacity onPress={onScanPress} activeOpacity={0.85}>
        <LinearGradient colors={["#166534", "#14532d"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.card}>
          <View style={s.headerRow}>
            <View style={s.row}>
              <Coffee size={18} color="#fff" />
              <Text style={s.titleWhite}> Coffee Streak</Text>
            </View>
            <Text style={s.dayBadge}>Day {day}/{TOTAL_DAYS}</Text>
          </View>
          <View style={s.dotsRow}>
            {Array.from({ length: TOTAL_DAYS }).map((_, i) => (
              <View key={i} style={s.dotWrapper}>
                <View style={[s.dot, i < day ? s.dotFilled : s.dotEmpty]} />
                <Text style={s.dotLabel}>{i < TOTAL_DAYS - 1 ? i + 1 : "FREE"}</Text>
              </View>
            ))}
          </View>
          <View style={s.scanBtn}>
            <Text style={s.scanBtnText}>Scan Today's Receipt</Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  // State: No active streak
  return (
    <TouchableOpacity onPress={onStartPress} activeOpacity={0.85}>
      <LinearGradient colors={["#166534", "#14532d"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.card}>
        <View style={s.row}>
          <Coffee size={18} color="#fff" />
          <Text style={s.titleWhite}> Coffee Streak</Text>
        </View>
        <Text style={s.subtitleWhite}>Buy coffee 7 days in a row → get 1 FREE</Text>
        <View style={s.scanBtn}>
          <Text style={s.scanBtnText}>Start My Streak</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
});

const s = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  emoji: {
    fontSize: 22,
    marginRight: 8,
  },
  titleWhite: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  subtitleWhite: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 13,
    marginTop: 4,
    marginBottom: 12,
  },
  dayBadge: {
    color: "#dcfce7",
    fontSize: 13,
    fontWeight: "600",
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  dotWrapper: {
    alignItems: "center",
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginBottom: 4,
  },
  dotFilled: {
    backgroundColor: "#ea580c",
  },
  dotEmpty: {
    backgroundColor: "rgba(255,255,255,0.25)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
  },
  dotLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 10,
    fontWeight: "600",
  },
  scanBtn: {
    backgroundColor: "#ea580c",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  scanBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  claimBtn: {
    backgroundColor: "#ea580c",
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  claimBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    marginRight: 4,
  },
});

export default StreakCard;
