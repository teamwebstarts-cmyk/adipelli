import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Modal,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { MapPin, Search, X, Navigation } from "lucide-react-native";
import { styles as globalStyles } from "./styles";

import { locationService } from "../../services";

interface LocationModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSelect: (location: string) => void;
}

export const LocationModal = ({
  isVisible,
  onClose,
  onSelect,
}: LocationModalProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Debounced Search
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.length > 2) {
        setLoading(true);
        try {
          const results = await locationService.find({ query: searchQuery });
          setSuggestions(results || []);
        } catch (error) {
          console.error("Location search failed", error);
        } finally {
          setLoading(false);
        }
      } else {
        setSuggestions([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  return (
    <Modal visible={isVisible} transparent animationType="slide" statusBarTranslucent>
      <View style={styles.overlayWrapper}>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalContainer}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
        >
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.title}>Select Location</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <X size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchSection}>
              <View
                style={[
                  styles.inputContainer,
                  isFocused && styles.inputContainerFocused,
                ]}
              >
                <Search
                  size={20}
                  color={isFocused ? "#166534" : "#94A3B8"}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Search city, area..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                />
              </View>
              <TouchableOpacity
                style={styles.currentLocationBtn}
                onPress={() => {
                  onSelect("Current Location");
                  onClose();
                }}
              >
                <Navigation size={20} color="#166534" />
                <Text style={styles.currentLocationText}>Use Current</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
            >
              {suggestions.map((item) => (
                <TouchableOpacity
                  key={item.placeId || Math.random().toString()}
                  style={styles.item}
                  onPress={() => {
                    // Pass description back to parent
                    onSelect(item.description);
                    onClose();
                  }}
                >
                  <View style={styles.iconBox}>
                    <MapPin size={20} color="#166534" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName} numberOfLines={1}>
                      {item.description?.split(",")[0]}
                    </Text>
                    <Text style={styles.itemState} numberOfLines={1}>
                      {item.description}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}

              {!loading && suggestions.length === 0 && searchQuery.length > 2 && (
                <Text style={styles.emptyText}>No locations found</Text>
              )}
              {!loading && suggestions.length === 0 && searchQuery.length <= 2 && (
                <Text style={styles.emptyText}>Type to search...</Text>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlayWrapper: {
    flex: 1,
    width: "100%",
    justifyContent: "flex-end",
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContainer: {
    height: "85%", // Use percentage instead of fixed height calculation
    width: "100%",
  },
  content: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
    overflow: "hidden", // Ensure neat corners
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1E293B",
    letterSpacing: -0.5,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  searchSection: {
    paddingHorizontal: 24,
    gap: 16,
    marginBottom: 24,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1.5, // Slightly thicker for focus effect
    borderColor: "#E2E8F0",
  },
  inputContainerFocused: {
    borderColor: "#166534",
    backgroundColor: "#FFFFFF",
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: "#1E293B",
    fontWeight: "500",
  },
  currentLocationBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: "#dcfce7",
    borderWidth: 1,
    borderColor: "rgba(124, 58, 237, 0.1)",
  },
  currentLocationText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#166534",
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 2,
  },
  itemState: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "500",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
    color: "#94A3B8",
    fontSize: 16,
  },
});
