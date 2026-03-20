import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  StyleSheet,
  Platform,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export interface CountryCode {
  name: string;
  code: string;
  dialCode: string;
}

// Common countries — US and India pinned first, then alphabetical
const COUNTRY_CODES: CountryCode[] = [
  { name: "United States", code: "US", dialCode: "+1" },
  { name: "India", code: "IN", dialCode: "+91" },
  { name: "Australia", code: "AU", dialCode: "+61" },
  { name: "Argentina", code: "AR", dialCode: "+54" },
  { name: "Bangladesh", code: "BD", dialCode: "+880" },
  { name: "Belgium", code: "BE", dialCode: "+32" },
  { name: "Brazil", code: "BR", dialCode: "+55" },
  { name: "Canada", code: "CA", dialCode: "+1" },
  { name: "Chile", code: "CL", dialCode: "+56" },
  { name: "China", code: "CN", dialCode: "+86" },
  { name: "Colombia", code: "CO", dialCode: "+57" },
  { name: "Czech Republic", code: "CZ", dialCode: "+420" },
  { name: "Denmark", code: "DK", dialCode: "+45" },
  { name: "Egypt", code: "EG", dialCode: "+20" },
  { name: "Finland", code: "FI", dialCode: "+358" },
  { name: "France", code: "FR", dialCode: "+33" },
  { name: "Germany", code: "DE", dialCode: "+49" },
  { name: "Ghana", code: "GH", dialCode: "+233" },
  { name: "Greece", code: "GR", dialCode: "+30" },
  { name: "Hungary", code: "HU", dialCode: "+36" },
  { name: "Indonesia", code: "ID", dialCode: "+62" },
  { name: "Ireland", code: "IE", dialCode: "+353" },
  { name: "Israel", code: "IL", dialCode: "+972" },
  { name: "Italy", code: "IT", dialCode: "+39" },
  { name: "Japan", code: "JP", dialCode: "+81" },
  { name: "Kenya", code: "KE", dialCode: "+254" },
  { name: "Malaysia", code: "MY", dialCode: "+60" },
  { name: "Mexico", code: "MX", dialCode: "+52" },
  { name: "Nepal", code: "NP", dialCode: "+977" },
  { name: "Netherlands", code: "NL", dialCode: "+31" },
  { name: "New Zealand", code: "NZ", dialCode: "+64" },
  { name: "Nigeria", code: "NG", dialCode: "+234" },
  { name: "Norway", code: "NO", dialCode: "+47" },
  { name: "Pakistan", code: "PK", dialCode: "+92" },
  { name: "Philippines", code: "PH", dialCode: "+63" },
  { name: "Poland", code: "PL", dialCode: "+48" },
  { name: "Portugal", code: "PT", dialCode: "+351" },
  { name: "Romania", code: "RO", dialCode: "+40" },
  { name: "Russia", code: "RU", dialCode: "+7" },
  { name: "Saudi Arabia", code: "SA", dialCode: "+966" },
  { name: "Singapore", code: "SG", dialCode: "+65" },
  { name: "South Africa", code: "ZA", dialCode: "+27" },
  { name: "South Korea", code: "KR", dialCode: "+82" },
  { name: "Spain", code: "ES", dialCode: "+34" },
  { name: "Sri Lanka", code: "LK", dialCode: "+94" },
  { name: "Sweden", code: "SE", dialCode: "+46" },
  { name: "Switzerland", code: "CH", dialCode: "+41" },
  { name: "Thailand", code: "TH", dialCode: "+66" },
  { name: "Turkey", code: "TR", dialCode: "+90" },
  { name: "UAE", code: "AE", dialCode: "+971" },
  { name: "Ukraine", code: "UA", dialCode: "+380" },
  { name: "United Kingdom", code: "GB", dialCode: "+44" },
  { name: "Vietnam", code: "VN", dialCode: "+84" },
];

const PINNED_CODES = ["US", "IN"];

/** Convert ISO 3166-1 alpha-2 code → flag emoji */
function getFlagEmoji(countryCode: string): string {
  return countryCode
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join("");
}

interface CountryCodePickerProps {
  selectedCountry: CountryCode;
  onSelect: (country: CountryCode) => void;
  disabled?: boolean;
  style?: object;
}

export default function CountryCodePicker({
  selectedCountry,
  onSelect,
  disabled = false,
  style,
}: CountryCodePickerProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = searchQuery.trim()
    ? COUNTRY_CODES.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.dialCode.includes(searchQuery)
      )
    : COUNTRY_CODES;

  const pinned = filtered.filter((c) => PINNED_CODES.includes(c.code));
  const rest = filtered.filter((c) => !PINNED_CODES.includes(c.code));

  const sections = [
    ...(pinned.length > 0 && !searchQuery.trim()
      ? [{ type: "label", label: "Suggested" }, ...pinned]
      : pinned),
    ...(rest.length > 0
      ? [{ type: "label", label: searchQuery.trim() ? "Results" : "All Countries" }, ...rest]
      : []),
  ] as any[];

  function close() {
    setModalVisible(false);
    setSearchQuery("");
  }

  return (
    <>
      {/* Trigger */}
      <TouchableOpacity
        style={[styles.trigger, disabled && styles.triggerDisabled, style]}
        onPress={() => !disabled && setModalVisible(true)}
        activeOpacity={0.75}
        disabled={disabled}
      >
        <Text style={styles.triggerFlag}>{getFlagEmoji(selectedCountry.code)}</Text>
        <Text style={styles.triggerCode}>{selectedCountry.dialCode}</Text>
        <Ionicons
          name={modalVisible ? "chevron-up" : "chevron-down"}
          size={14}
          color="#64748B"
        />
      </TouchableOpacity>

      {/* Bottom-sheet modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={close}
        statusBarTranslucent
      >
        <View style={styles.overlay}>
          <TouchableOpacity style={styles.overlayTap} activeOpacity={1} onPress={close} />

          <View style={styles.sheet}>
            {/* Handle */}
            <View style={styles.handle} />

            {/* Header */}
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Select Country</Text>
                <Text style={styles.sheetSubtitle}>{COUNTRY_CODES.length} countries available</Text>
              </View>
              <TouchableOpacity onPress={close} style={styles.closeBtn} activeOpacity={0.7}>
                <Ionicons name="close" size={18} color="#334155" />
              </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search country or dial code…"
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            {/* List */}
            <FlatList
              style={styles.list}
              data={sections}
              keyExtractor={(item, i) =>
                item.type === "label" ? `label-${i}` : item.code
              }
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                if (item.type === "label") {
                  return (
                    <View style={styles.sectionLabel}>
                      <Text style={styles.sectionLabelText}>{item.label}</Text>
                    </View>
                  );
                }
                const isSelected = item.code === selectedCountry.code;
                return (
                  <TouchableOpacity
                    style={[styles.row, isSelected && styles.rowSelected]}
                    onPress={() => { onSelect(item); close(); }}
                    activeOpacity={0.65}
                  >
                    <Text style={styles.rowFlag}>{getFlagEmoji(item.code)}</Text>
                    <Text style={[styles.rowName, isSelected && styles.rowNameSelected]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.rowDial, isSelected && styles.rowDialSelected]}>
                      {item.dialCode}
                    </Text>
                    {isSelected && (
                      <View style={styles.checkCircle}>
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <Text style={styles.emptyIcon}>🌍</Text>
                  <Text style={styles.emptyTitle}>No results</Text>
                  <Text style={styles.emptyHint}>Try a different name or code</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  // ─── Trigger ────────────────────────────────────────────
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 0,
    height: "100%",
    minWidth: 80,
  },
  triggerDisabled: {
    opacity: 0.5,
  },
  triggerFlag: {
    fontSize: 20,
    lineHeight: 24,
  },
  triggerCode: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
    letterSpacing: -0.2,
  },

  // ─── Modal / Sheet ──────────────────────────────────────
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  overlayTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: SCREEN_HEIGHT * 0.75,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD5E1",
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  sheetSubtitle: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "500",
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },

  // ─── Search ─────────────────────────────────────────────
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: "#0F172A",
    paddingVertical: 0,
  },

  // ─── List ───────────────────────────────────────────────
  list: {
    flex: 1,
    minHeight: 200,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 8,
  },
  sectionLabel: {
    paddingHorizontal: 6,
    paddingTop: 14,
    paddingBottom: 6,
  },
  sectionLabelText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 2,
    gap: 12,
  },
  rowSelected: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1.5,
    borderColor: "#86EFAC",
  },
  rowFlag: {
    fontSize: 22,
    lineHeight: 26,
    width: 28,
    textAlign: "center",
  },
  rowName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: "#1E293B",
  },
  rowNameSelected: {
    fontWeight: "700",
    color: "#166534",
  },
  rowDial: {
    fontSize: 14,
    fontWeight: "600",
    color: "#94A3B8",
    minWidth: 42,
    textAlign: "right",
  },
  rowDialSelected: {
    color: "#166534",
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#166534",
    justifyContent: "center",
    alignItems: "center",
  },

  // ─── Empty ──────────────────────────────────────────────
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 6,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
  },
  emptyHint: {
    fontSize: 13,
    color: "#94A3B8",
  },
});

export { COUNTRY_CODES };
