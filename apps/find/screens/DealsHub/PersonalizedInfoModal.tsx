import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";

type PersonalizedInfoModalProps = {
  visible: boolean;
  onClose: () => void;
};

const COPY = {
  title: "How “For You” works",
  paragraphs: [
    "Finder ranks nearby deals using your existing receipt scans and rewards activity—categories you buy often and stores you already visit rise to the top.",
    "We never sell this profile. It stays on our servers to match you with better nearby value. The more you use receipts and rewards, the sharper these picks get.",
    "If you have no receipt history yet, For You stays empty until you scan receipts and build your preference profile.",
  ],
};

export function PersonalizedInfoModal({ visible, onClose }: PersonalizedInfoModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]} onPress={(e) => e.stopPropagation()}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{COPY.title}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
              <X size={22} color="#475569" strokeWidth={2.2} />
            </Pressable>
          </View>
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} bounces={false}>
            {COPY.paragraphs.map((p, i) => (
              <Text key={i} style={styles.para}>
                {p}
              </Text>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 16,
    maxHeight: "78%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sheetTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -0.3,
    paddingRight: 8,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    maxHeight: 360,
  },
  para: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
    lineHeight: 21,
    marginBottom: 14,
  },
});
