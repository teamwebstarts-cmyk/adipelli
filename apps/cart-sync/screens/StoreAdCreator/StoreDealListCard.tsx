import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Tag } from "lucide-react-native";
import { IAdCampaign } from "@adipeli/shared-types/src/adCampaign";
import { DEALS_ASSETS, DEALS_C, fieldShadow, u } from "./storeAdCreatorTheme";

export type DealPhase = "live" | "upcoming" | "ended";

type Props = {
  item: IAdCampaign;
  phase: DealPhase;
  imageUri: string;
  metaLine: string;
  sx: number;
  contentW: number;
  marginTop: number;
  disabled?: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

function statusTokens(phase: DealPhase) {
  if (phase === "live") {
    return {
      label: "Live",
      pillBg: DEALS_C.livePill,
      text: DEALS_C.liveText,
      border: "rgba(4, 193, 41, 0.33)",
      bar: DEALS_C.uploadBorder,
      showDot: true,
    };
  }
  if (phase === "upcoming") {
    return {
      label: "Scheduled",
      pillBg: DEALS_C.upcomingPill,
      text: DEALS_C.upcomingText,
      border: "rgba(255, 197, 8, 0.33)",
      bar: DEALS_C.accentYellow,
      showDot: false,
    };
  }
  return {
    label: "Ended",
    pillBg: DEALS_C.endedPill,
    text: DEALS_C.endedText,
    border: "rgba(210, 210, 210, 0.55)",
    bar: DEALS_C.hint,
    showDot: false,
  };
}

/** Figma All Deals row — banner strip + status, title, schedule, edit/delete (Webstart list pattern). */
export function StoreDealListCard({
  item,
  phase,
  imageUri,
  metaLine,
  sx,
  contentW,
  marginTop,
  disabled,
  onEdit,
  onDelete,
}: Props) {
  const t = statusTokens(phase);
  const pad = u(12, sx);
  const radius = u(10, sx);
  const bannerH = u(108, sx);
  const iconBtn = u(35, sx);

  return (
    <View
      style={[
        styles.card,
        {
          width: contentW,
          marginTop,
          borderRadius: radius,
          borderColor: t.border,
        },
        fieldShadow(0.62),
      ]}
    >
      <View style={[styles.bannerWrap, { height: bannerH, borderTopLeftRadius: radius, borderTopRightRadius: radius }]}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        ) : (
          <View style={styles.bannerPlaceholder}>
            <Tag size={u(28, sx)} color={DEALS_C.hint} strokeWidth={2} />
          </View>
        )}
        <View style={[styles.statusOnBanner, { top: u(10, sx), left: u(10, sx) }]}>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: t.pillBg,
                paddingHorizontal: u(8, sx),
                paddingVertical: u(4, sx),
                borderRadius: u(6, sx),
              },
            ]}
          >
            {t.showDot ? (
              <View
                style={{
                  width: u(6, sx),
                  height: u(6, sx),
                  borderRadius: u(3, sx),
                  backgroundColor: DEALS_C.uploadBorder,
                  marginRight: u(5, sx),
                }}
              />
            ) : null}
            <Text
              style={{
                fontFamily: "Parkinsans_600SemiBold",
                fontSize: u(10, sx),
                color: t.text,
                letterSpacing: 0.4,
                textTransform: "uppercase",
              }}
            >
              {t.label}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: pad, paddingTop: u(12, sx), paddingBottom: pad }}>
        <View style={styles.titleRow}>
          <Text
            style={{
              flex: 1,
              fontFamily: "Parkinsans_600SemiBold",
              fontSize: u(14, sx),
              lineHeight: u(18, sx),
              color: DEALS_C.primaryText,
              textTransform: "capitalize",
            }}
            numberOfLines={2}
          >
            {item.name || "Deal"}
          </Text>
          <View style={[styles.actions, { gap: u(8, sx), marginLeft: u(8, sx) }]}>
            <Pressable
              onPress={onEdit}
              disabled={disabled}
              style={[
                styles.iconBtn,
                {
                  width: iconBtn,
                  height: iconBtn,
                  borderRadius: u(8, sx),
                  borderColor: "rgba(4, 193, 41, 0.08)",
                  backgroundColor: DEALS_C.editBg,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Edit deal"
            >
              <Ionicons name="create-outline" size={Math.round(u(18, sx))} color={DEALS_C.headerGreen} />
            </Pressable>
            <Pressable
              onPress={onDelete}
              disabled={disabled}
              style={[
                styles.iconBtn,
                {
                  width: iconBtn,
                  height: iconBtn,
                  borderRadius: u(8, sx),
                  borderColor: "rgba(255, 108, 108, 0.35)",
                  backgroundColor: DEALS_C.deleteBg,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Delete deal"
            >
              <Ionicons name="trash-outline" size={Math.round(u(18, sx))} color="#ff6c6c" />
            </Pressable>
          </View>
        </View>

        <View style={[styles.metaRow, { marginTop: u(8, sx) }]}>
          <Ionicons name="time-outline" size={Math.round(u(13, sx))} color={DEALS_C.hint} />
          <Text
            style={{
              flex: 1,
              marginLeft: u(6, sx),
              fontFamily: "Parkinsans_400Regular",
              fontSize: u(12, sx),
              lineHeight: u(16, sx),
              color: DEALS_C.hint,
              textTransform: "capitalize",
            }}
            numberOfLines={2}
          >
            {metaLine}
          </Text>
        </View>
      </View>

      <View
        pointerEvents="none"
        style={[
          styles.accentBar,
          {
            width: u(3, sx),
            height: u(72, sx),
            backgroundColor: t.bar,
            borderTopRightRadius: radius,
            borderBottomRightRadius: radius,
            marginTop: -u(36, sx),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  bannerWrap: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: "#F4F4F4",
  },
  bannerPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF2F6",
  },
  statusOnBanner: {
    position: "absolute",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBtn: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  accentBar: {
    position: "absolute",
    right: 0,
    top: "50%",
  },
});
