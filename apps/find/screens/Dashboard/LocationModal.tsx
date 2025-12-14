// LocationModal.tsx
import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  LayoutChangeEvent,
  Animated,
} from "react-native";
import { MapPin, Search, Zap } from "lucide-react-native";
import { styles as externalStyles } from "./styles";

interface LocationModalProps {
  locationSearchQuery: string;
  setLocationSearchQuery: (s: string) => void;
  isSearchingLocations: boolean;
  modalListData: any[]; // list produced by parent (live or fallback)
  onSelectPlaceSuggestion: (s: any) => Promise<void>;
  handleUseCurrentLocation: () => Promise<void>;
  setShowLocationModal: (v: boolean) => void;
}

/* constants */
const WINDOW_HEIGHT = Dimensions.get("window").height;
const MODAL_HEIGHT = Math.round(WINDOW_HEIGHT * 0.92);

const localStyles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    flex: 1,
  },
  modalFixed: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: MODAL_HEIGHT,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
    overflow: "hidden",
  },
  listWrapper: {
    flex: 1,
  },
});

export const LocationModal = React.memo(function LocationModal({
  locationSearchQuery,
  setLocationSearchQuery,
  isSearchingLocations,
  modalListData,
  onSelectPlaceSuggestion,
  handleUseCurrentLocation,
  setShowLocationModal,
}: LocationModalProps) {
  // keep last non-empty results so we can show them while new requests run
  const [lastNonEmpty, setLastNonEmpty] = useState<any[] | null>(null);

  useEffect(() => {
    if (Array.isArray(modalListData) && modalListData.length > 0) {
      setLastNonEmpty(modalListData);
    }
  }, [modalListData]);

  // measured heights for the current-location block and divider
  const [measuredHeight, setMeasuredHeight] = useState<number>(0); // exact combined height
  // animated value for placeholder height (collapses to 0 when hiding)
  const placeholderHeight = useRef(new Animated.Value(0)).current;

  // track whether we've measured at least once
  const measuredOnce = useRef(false);

  // On layout of the wrapper (button+divider) capture combined height
  const onCurrentWrapperLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height || 0;
    if (h && h !== measuredHeight) {
      setMeasuredHeight(h);
      measuredOnce.current = true;
      // ensure the animated value matches measured height when visible
      placeholderHeight.setValue(h);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measuredHeight]);

  // showUseCurrent is true when user has not started typing
  const showUseCurrent = !locationSearchQuery.trim();

  // decide list to render (live results preferred; fallback to lastNonEmpty while searching)
  const isTyping = !!locationSearchQuery.trim();
  const liveHasItems = Array.isArray(modalListData) && modalListData.length > 0;
  const shouldShowFallback = !liveHasItems && (isSearchingLocations || isTyping);
  const listToRender = liveHasItems ? modalListData : (shouldShowFallback ? (lastNonEmpty ?? []) : []);

  // Animate placeholder height when showUseCurrent toggles
  useEffect(() => {
    // if we haven't measured yet, do nothing (no gap)
    const target = showUseCurrent ? (measuredOnce.current ? measuredHeight : 0) : (measuredOnce.current ? measuredHeight : 0);
    // When we hide the real block, we want to animate from measuredHeight -> 0 (collapse)
    if (!showUseCurrent) {
      // ensure starting value is measuredHeight to avoid jump
      placeholderHeight.setValue(measuredOnce.current ? measuredHeight : 0);
      Animated.timing(placeholderHeight, {
        toValue: 0,
        duration: 220,
        useNativeDriver: false,
      }).start();
    } else {
      // when showing, animate to measuredHeight (grows)
      placeholderHeight.setValue(measuredOnce.current ? measuredHeight : 0);
      // small ease-in if desired (quick)
      Animated.timing(placeholderHeight, {
        toValue: measuredOnce.current ? measuredHeight : 0,
        duration: 180,
        useNativeDriver: false,
      }).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showUseCurrent, measuredHeight]);

  return (
    <View style={localStyles.overlay}>
      <TouchableOpacity
        style={externalStyles.modalBackdrop}
        activeOpacity={1}
        onPress={() => {
          if (!isSearchingLocations) setShowLocationModal(false);
        }}
      />

      <View style={localStyles.modalFixed}>
        {/* Header (fixed) */}
        <View style={externalStyles.modalHeader}>
          <Text style={externalStyles.modalTitle}>Select Location</Text>

          {isSearchingLocations ? (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <ActivityIndicator size="small" color="#8B5CF6" style={{ marginRight: 8 }} />
              <Text style={{ color: "#6B7280" }}>Finding nearby stores…</Text>
            </View>
          ) : (
            <TouchableOpacity onPress={() => setShowLocationModal(false)}>
              <Text style={externalStyles.modalClose}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Render the "Use Current Location" real content when visible and measure wrapper */}
        {showUseCurrent ? (
          <View onLayout={onCurrentWrapperLayout}>
            <TouchableOpacity style={externalStyles.currentLocationButton} onPress={handleUseCurrentLocation}>
              <View style={externalStyles.currentLocationIcon}>
                <MapPin color="#FFFFFF" size={20} strokeWidth={2.5} fill="#8B5CF6" />
              </View>
              <View style={externalStyles.currentLocationInfo}>
                <Text style={externalStyles.currentLocationTitle}>Use Current Location</Text>
                <Text style={externalStyles.currentLocationSubtitle}>Auto-detect your location</Text>
              </View>
              <Zap color="#8B5CF6" size={20} strokeWidth={2.5} />
            </TouchableOpacity>

            <View style={externalStyles.modalDivider}>
              <View style={externalStyles.dividerLine} />
              <Text style={externalStyles.dividerText}>OR SELECT</Text>
              <View style={externalStyles.dividerLine} />
            </View>
          </View>
        ) : (
          // Animated placeholder with exact measured height (collapses smoothly)
          <Animated.View style={{ height: placeholderHeight }} pointerEvents="none" />
        )}

        {/* Search (fixed) */}
        <View style={externalStyles.modalSearch}>
          <Search color="#8B5CF6" size={18} strokeWidth={2.5} />
          <TextInput
            style={externalStyles.modalSearchInput}
            placeholder="Search location (India or USA)..."
            placeholderTextColor="#94A3B8"
            value={locationSearchQuery}
            onChangeText={setLocationSearchQuery}
            blurOnSubmit={false}
            returnKeyType="search"
            autoCorrect={false}
          />
        </View>

        {/* List area — keyboard-aware (only this part moves) */}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={localStyles.listWrapper}
          keyboardVerticalOffset={Platform.OS === "ios" ? 20 : 0}
        >
          <ScrollView
            style={[externalStyles.locationList, { flex: 1 }]}
            contentContainerStyle={{ paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {Array.isArray(listToRender) && listToRender.length > 0 ? (
              listToRender.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={externalStyles.locationItem}
                  onPress={async () => {
                    if (item.raw) {
                      await onSelectPlaceSuggestion(item.raw);
                      return;
                    }
                    setShowLocationModal(false);
                  }}
                >
                  <View style={externalStyles.locationIcon}>
                    <MapPin color="#8B5CF6" size={20} strokeWidth={2.5} />
                  </View>
                  <View style={externalStyles.locationDetails}>
                    <Text style={externalStyles.locationName}>{item.name}</Text>
                    <Text style={externalStyles.locationState}>{item.state || ""}</Text>
                  </View>
                  {item.distance && <Text style={externalStyles.locationDistance}>{item.distance}</Text>}
                </TouchableOpacity>
              ))
            ) : (
              <View style={externalStyles.emptyLocationState}>
                <MapPin color="#CBD5E1" size={48} strokeWidth={1.5} />
                <Text style={externalStyles.emptyLocationText}>Type to search locations</Text>
                <Text style={[externalStyles.emptyLocationText, { fontSize: 13, color: "#94A3B8" }]}>
                  Try "Mumbai" or "New York" or use current location above
                </Text>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </View>
  );
});
