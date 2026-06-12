import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type DealsHubContextStripProps = {
  /** Small leading visual (e.g. Lucide icon) */
  children: React.ReactNode;
  eyebrow: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

/**
 * Compact tab context (DESIGN.md: scanability, 12–14 body, muted #64748B).
 * Replaces large intro cards so filters and deals stay above the fold.
 */
export function DealsHubContextStrip({
  children,
  eyebrow,
  description,
  actionLabel,
  onActionPress,
}: DealsHubContextStripProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconSlot}>{children}</View>
      <View style={styles.textCol}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.desc} numberOfLines={2}>
          {description}
        </Text>
        {actionLabel && onActionPress ? (
          <TouchableOpacity onPress={onActionPress} hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }} accessibilityRole="button">
            <Text style={styles.action}>{actionLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginHorizontal: 16,
    marginTop: 2,
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  iconSlot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
    color: "#64748B",
    marginBottom: 2,
  },
  desc: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
    lineHeight: 16,
  },
  action: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "800",
    color: "#fe5200",
  },
});
