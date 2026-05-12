import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HEADER_BAND_SCALE, HEADER_BACK_MARGIN_LEFT_PT } from "../constants/screenHeader";
import { getCurrentLocation, reverseGeocode } from "../../utils/locationHelper";
import { locationService } from "../../services/location";
import { FIGMA_COLORS as S, u, FIGMA_W } from "./storeSetupFigmaTheme";

const ASSETS = {
  headerBg: require("../../assets/images/store-setup/header-bg.png"),
  backChevron: require("../../assets/images/store-setup/back-chevron-figma.png"),
  mapImage: require("../../assets/images/store-setup/map-preview-figma.png"),
  pinUseCurrent: require("../../assets/images/store-setup/location-pin-use-current-figma.png"),
};

type Suggestion = { placeId: string; description: string };

type Props = {
  onBack: () => void;
  initialLatitude: string;
  initialLongitude: string;
  /** Shown in the summary panel (e.g. formatted line 1 or full line) */
  initialAddress: string;
  onConfirm: (latitude: number, longitude: number, addressHint?: string) => void | Promise<void>;
};

export default function StoreSetupSelectLocationScreen({
  onBack,
  initialLatitude,
  initialLongitude,
  initialAddress,
  onConfirm,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const headerInsetX = u(21.37939453125, sx);

  const headerBandH = u(227.816 * HEADER_BAND_SCALE, sx);
  const searchH = u(55, sx);
  const headerTotalH = insets.top + headerBandH;

  const [lat, setLat] = useState(initialLatitude || "");
  const [lng, setLng] = useState(initialLongitude || "");
  const [addr, setAddr] = useState(initialAddress || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLat(initialLatitude || "");
    setLng(initialLongitude || "");
    setAddr(initialAddress || "");
  }, [initialLatitude, initialLongitude, initialAddress]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 3) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setLoadingSearch(true);
      try {
        const results = await locationService.searchOnce(q);
        if (!cancelled) setSuggestions(results || []);
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setLoadingSearch(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [searchQuery]);

  const pickSuggestion = useCallback(async (s: Suggestion) => {
    setLoadingSearch(true);
    setSuggestions([]);
    try {
      const details = (await locationService.fetchPlaceDetailsOnce(s.placeId)) as
        | { formattedAddress?: string; lat?: number; lng?: number }
        | undefined;
      if (details?.lat != null && details?.lng != null) {
        setLat(String(details.lat));
        setLng(String(details.lng));
        const line = details.formattedAddress?.trim() || s.description;
        setAddr(line);
        setSearchQuery("");
      }
    } finally {
      setLoadingSearch(false);
    }
  }, []);

  const useCurrent = async () => {
    setBusy(true);
    try {
      const loc = await getCurrentLocation();
      if (!loc) return;
      setLat(String(loc.latitude));
      setLng(String(loc.longitude));
      const line = await reverseGeocode(loc.latitude, loc.longitude);
      if (line) setAddr(line);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    const la = parseFloat(lat);
    const lo = parseFloat(lng);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return;
    await onConfirm(la, lo, addr);
    onBack();
  };

  const btnW = u(185.5, sx);
  const btnH = u(45, sx);
  const btnGap = contentW - btnW * 2;

  /** Fixed preview height so a flex:1 map cannot push the action panel off-screen */
  const mapPreviewH = useMemo(() => {
    const minH = u(200, sx);
    const maxH = u(300, sx);
    const byScreen = Math.round(screenH * 0.34);
    return Math.max(minH, Math.min(maxH, byScreen));
  }, [screenH, sx]);

  const scrollBottomPad = Math.max(insets.bottom, u(20, sx)) + u(24, sx);

  return (
    <View style={styles.root}>
      <View style={styles.stickyHeaderWrap} pointerEvents="box-none">
        <View style={[styles.headerBlock, { width: screenW, height: headerTotalH }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: headerBandH }]}>
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: headerBandH }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: u(18, sx),
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: headerInsetX }]}>
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={onBack}
                style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={ASSETS.backChevron}
                  style={{ height: u(15, sx), aspectRatio: 23 / 18 }}
                  resizeMode="contain"
                />
              </Pressable>
              <Text
                style={[
                  styles.heroTitle,
                  {
                    marginTop: u(18, sx),
                    fontSize: u(24, sx),
                    lineHeight: u(33, sx),
                  },
                ]}
                {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
              >
                Select Location
              </Text>

              <View
                style={[
                  styles.searchShell,
                  {
                    marginTop: u(16, sx),
                    width: "100%",
                    height: searchH,
                    borderRadius: u(10, sx),
                    paddingLeft: u(14, sx),
                    paddingRight: u(12, sx),
                  },
                ]}
              >
                <Ionicons name="search-outline" size={Math.round(u(20, sx))} color={S.hint} />
                <TextInput
                  placeholder="search for an address or place..."
                  placeholderTextColor={S.hint}
                  style={[
                    styles.searchInput,
                    { marginLeft: u(8, sx), fontSize: u(14, sx), flex: 1 },
                  ]}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCorrect={false}
                />
              </View>
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.bodyScroll}
        contentContainerStyle={{ paddingBottom: scrollBottomPad }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        nestedScrollEnabled={Platform.OS === "android"}
        showsVerticalScrollIndicator
      >
        {(suggestions.length > 0 || loadingSearch) && (
          <View style={{ paddingHorizontal: contentInsetX, marginTop: 8, zIndex: 20 }}>
            <View style={styles.suggestionsBox}>
              {loadingSearch && suggestions.length === 0 ? (
                <View style={{ padding: 12, flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <ActivityIndicator size="small" color={S.headerGreen} />
                  <Text style={styles.suggestionText}>Searching…</Text>
                </View>
              ) : (
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled={Platform.OS === "android"}
                  style={{ maxHeight: 200 }}
                >
                  {suggestions.map((s, i) => (
                    <Pressable
                      key={`${s.placeId}-${i}`}
                      style={styles.suggestionRow}
                      onPress={() => pickSuggestion(s)}
                    >
                      <Ionicons name="location-outline" size={16} color={S.hint} />
                      <Text style={[styles.suggestionText, { marginLeft: 8 }]} numberOfLines={2}>
                        {s.description}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>
          </View>
        )}

        <View style={{ width: screenW, height: mapPreviewH, backgroundColor: "#c8c8c8" }}>
          <Image
            source={ASSETS.mapImage}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            accessibilityLabel="Map preview"
          />
        </View>

        <View style={[styles.bottomPanel, { width: screenW, paddingBottom: u(12, sx) }]}>
          <View style={[styles.hairline, { width: screenW }]} />

          <View style={{ paddingHorizontal: contentInsetX, paddingTop: u(14, sx) }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <View style={{ flex: 1, marginRight: u(8, sx) }}>
                <Text style={[styles.label, { fontSize: u(14, sx) }]}>Latitude:</Text>
                <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{lat}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: u(8, sx) }}>
                <Text style={[styles.label, { fontSize: u(14, sx) }]}>Longitude:</Text>
                <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{lng}</Text>
              </View>
            </View>
            <View style={{ marginTop: u(14, sx) }}>
              <Text style={[styles.label, { fontSize: u(14, sx) }]}>Address:</Text>
              <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{addr}</Text>
            </View>
          </View>

          <View style={[styles.hairline, { width: screenW, marginTop: u(14, sx) }]} />

          <View
            style={{
              flexDirection: "row",
              width: contentW,
              alignSelf: "center",
              marginTop: u(14, sx),
              marginBottom: u(8, sx),
              justifyContent: "space-between",
              gap: btnGap > 0 ? btnGap : u(8, sx),
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Use current location"
              onPress={useCurrent}
              disabled={busy}
              style={[
                styles.useLocBtn,
                {
                  width: btnW,
                  height: btnH,
                  borderRadius: u(10, sx),
                  opacity: busy ? 0.7 : 1,
                },
              ]}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#083b30" />
              ) : (
                <Image
                  source={ASSETS.pinUseCurrent}
                  style={{ width: u(16, sx), height: u(18, sx), marginRight: u(6, sx) }}
                  resizeMode="contain"
                />
              )}
              <Text style={[styles.useLocLabel, { fontSize: u(12, sx) }]} numberOfLines={1}>
                Use Current Location
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Confirm location"
              onPress={confirm}
              style={{ width: btnW, height: btnH, borderRadius: u(10, sx), overflow: "hidden" }}
            >
              <LinearGradient
                colors={["#083b30", "#375528", "#ffc508"]}
                locations={[0, 0.45, 1]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{
                  width: "100%",
                  height: "100%",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: u(6, sx),
                }}
              >
                <Ionicons
                  name="hand-left-outline"
                  size={Math.round(u(16, sx))}
                  color="#ffffff"
                  style={{ marginRight: u(4, sx) }}
                />
                <Text style={[styles.confirmLabel, { fontSize: u(12, sx) }]} numberOfLines={1}>
                  Confirm Location
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  bodyScroll: {
    flex: 1,
  },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: "#ffffff",
  },
  headerBlock: {
    zIndex: 2,
    overflow: "hidden",
    backgroundColor: S.headerGreen,
  },
  headerImageWell: {
    overflow: "hidden",
    backgroundColor: S.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: S.headerGreen,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3,
    flexDirection: "column",
    justifyContent: "flex-end",
  },
  headerInner: {
    width: "100%",
  },
  backHit: {
    alignSelf: "flex-start",
    paddingVertical: 2,
    paddingRight: 12,
  },
  heroTitle: {
    fontFamily: "Parkinsans_700Bold",
    color: "#ffffff",
    textTransform: "capitalize",
  },
  searchShell: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  searchInput: {
    fontFamily: "Parkinsans_400Regular",
    color: "#070606",
    paddingVertical: 0,
  },
  suggestionsBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#dddddd",
    backgroundColor: "#ffffff",
    overflow: "hidden",
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e8e8e8",
  },
  suggestionText: {
    flex: 1,
    fontFamily: "Parkinsans_400Regular",
    fontSize: 14,
    color: "#111827",
  },
  bottomPanel: {
    backgroundColor: "#ffffff",
  },
  hairline: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: "#e8e8e8",
    alignSelf: "center",
  },
  label: {
    fontFamily: "Parkinsans_400Regular",
    color: "#9f9e9e",
  },
  value: {
    fontFamily: "Parkinsans_500Medium",
    color: "#070606",
  },
  useLocBtn: {
    backgroundColor: "#f5f5f5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  useLocLabel: {
    fontFamily: "Parkinsans_400Regular",
    color: "#000000",
    flexShrink: 1,
  },
  confirmLabel: {
    fontFamily: "Parkinsans_400Regular",
    color: "#ffffff",
    flexShrink: 1,
  },
});
