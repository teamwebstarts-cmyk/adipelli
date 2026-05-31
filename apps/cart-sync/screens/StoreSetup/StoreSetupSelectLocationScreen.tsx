import React, { useCallback, useEffect, useState } from "react";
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
import { HEADER_BAND_SCALE, HEADER_BACK_MARGIN_LEFT_PT, FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT, FIGMA_CART_HEADER_BOTTOM_PAD_PT, FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT } from "../constants/screenHeader";
import { AppScreenStatusBar } from "../components/AppScreenHeader";
import { getCurrentLocation, reverseGeocode } from "../../utils/locationHelper";
import { locationService } from "../../services/location";
import { FIGMA_COLORS as S, u, FIGMA_W, FIGMA_ASSETS_SVG } from "./storeSetupFigmaTheme";
import StoreSetupInteractiveMap from "./StoreSetupInteractiveMap";

const ASSETS = {
  headerBg: require("../../assets/images/store-setup/header-bg.png"),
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
  const { width: screenW } = useWindowDimensions();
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
  const [mapBusy, setMapBusy] = useState(false);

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

  const updateFromCoordinates = useCallback(async (latitude: number, longitude: number, addressLine?: string) => {
    setLat(String(latitude));
    setLng(String(longitude));
    if (addressLine !== undefined) {
      setAddr(addressLine);
      return;
    }
    setMapBusy(true);
    try {
      const line = await reverseGeocode(latitude, longitude);
      if (line) setAddr(line);
    } finally {
      setMapBusy(false);
    }
  }, []);

  const pickSuggestion = useCallback(
    async (s: Suggestion) => {
      setLoadingSearch(true);
      setSuggestions([]);
      try {
        const details = (await locationService.fetchPlaceDetailsOnce(s.placeId)) as
          | { formattedAddress?: string; lat?: number; lng?: number }
          | undefined;
        if (details?.lat != null && details?.lng != null) {
          const line = details.formattedAddress?.trim() || s.description;
          await updateFromCoordinates(details.lat, details.lng, line);
          setSearchQuery("");
        }
      } finally {
        setLoadingSearch(false);
      }
    },
    [updateFromCoordinates],
  );

  const useCurrent = async () => {
    setBusy(true);
    try {
      const loc = await getCurrentLocation();
      if (!loc) return;
      await updateFromCoordinates(loc.latitude, loc.longitude);
    } finally {
      setBusy(false);
    }
  };

  const handleMapCoordinateChange = useCallback(
    (latitude: number, longitude: number) => {
      void updateFromCoordinates(latitude, longitude);
    },
    [updateFromCoordinates],
  );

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

  return (
    <View style={styles.root}>
      <AppScreenStatusBar />

      <View style={[styles.headerWrap, { height: headerTotalH, width: screenW }]}>
        <Image
          source={ASSETS.headerBg}
          style={{ position: "absolute", top: 0, left: 0, width: screenW, height: headerTotalH }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <View
          style={[styles.headerOverlay, { paddingTop: insets.top, paddingBottom: u(FIGMA_CART_HEADER_BOTTOM_PAD_PT, sx) }]}
          pointerEvents="box-none"
        >
          <View style={[styles.headerInner, { paddingHorizontal: headerInsetX }]}>
            <Pressable
              hitSlop={14}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              style={[styles.backHit, { marginTop: u(FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT, sx), marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
            >
              <FIGMA_ASSETS_SVG.BackChevron width={u(15 * 23 / 18, sx)} height={u(15, sx)} preserveAspectRatio="xMidYMid meet" />
            </Pressable>
            <Text
              style={[styles.heroTitle, { marginTop: u(FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT, sx), fontSize: u(24, sx), lineHeight: u(33, sx) }]}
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
                style={[styles.searchInput, { marginLeft: u(8, sx), fontSize: u(14, sx), flex: 1 }]}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCorrect={false}
              />
            </View>
          </View>
        </View>
      </View>

      {(suggestions.length > 0 || loadingSearch) && (
        <View style={[styles.suggestionsOverlay, { top: headerTotalH, paddingHorizontal: contentInsetX }]}>
          <View style={styles.suggestionsBox}>
            {loadingSearch && suggestions.length === 0 ? (
              <View style={{ padding: 12, flexDirection: "row", alignItems: "center", gap: 8 }}>
                <ActivityIndicator size="small" color={S.headerGreen} />
                <Text style={styles.suggestionText}>Searching…</Text>
              </View>
            ) : (
              <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled style={{ maxHeight: 200 }} showsVerticalScrollIndicator>
                {suggestions.map((s, i) => (
                  <Pressable key={`${s.placeId}-${i}`} style={styles.suggestionRow} onPress={() => pickSuggestion(s)}>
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

      <View style={styles.mapFlex}>
        <StoreSetupInteractiveMap
          latitude={lat}
          longitude={lng}
          interactive
          showsUserLocation
          loading={mapBusy || busy}
          onCoordinateChange={handleMapCoordinateChange}
        />
      </View>

      <View style={[styles.bottomPanel, { width: screenW, paddingBottom: Math.max(insets.bottom, u(12, sx)) }]}>
        <View style={[styles.hairline, { width: screenW }]} />

        <View style={{ paddingHorizontal: contentInsetX, paddingTop: u(14, sx) }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View style={{ flex: 1, marginRight: u(8, sx) }}>
              <Text style={[styles.label, { fontSize: u(14, sx) }]}>Latitude:</Text>
              <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{lat || "—"}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: u(8, sx) }}>
              <Text style={[styles.label, { fontSize: u(14, sx) }]}>Longitude:</Text>
              <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{lng || "—"}</Text>
            </View>
          </View>
          <View style={{ marginTop: u(14, sx) }}>
            <Text style={[styles.label, { fontSize: u(14, sx) }]}>Address:</Text>
            <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{addr || "—"}</Text>
          </View>
        </View>

        <View style={[styles.hairline, { width: screenW, marginTop: u(14, sx) }]} />

        <View
          style={{
            flexDirection: "row",
            width: contentW,
            alignSelf: "center",
            marginTop: u(14, sx),
            justifyContent: "space-between",
            gap: btnGap > 0 ? btnGap : u(8, sx),
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Use current location"
            onPress={useCurrent}
            disabled={busy || mapBusy}
            style={[
              styles.useLocBtn,
              { width: btnW, height: btnH, borderRadius: u(10, sx), opacity: busy || mapBusy ? 0.7 : 1 },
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
            disabled={busy || mapBusy}
            style={{ width: btnW, height: btnH, borderRadius: u(10, sx), overflow: "hidden", opacity: busy || mapBusy ? 0.7 : 1 }}
          >
            <LinearGradient
              colors={["#083B30", "#375528", "#FFC508"]}
              locations={[0, 0.189138, 1]}
              start={{ x: 31.5982 / 186, y: 45 / 45 }}
              end={{ x: 332.104 / 186, y: -6.26715 / 45 }}
              style={{
                width: "100%",
                height: "100%",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: u(6, sx),
              }}
            >
              <FIGMA_ASSETS_SVG.ConfirmLocation width={u(18, sx)} height={u(18, sx)} style={{ marginRight: u(6, sx) }} />
              <Text style={[styles.confirmLabel, { fontSize: u(12, sx) }]} numberOfLines={1}>
                Confirm Location
              </Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  headerWrap: {
    zIndex: 10,
    elevation: 10,
    overflow: "hidden",
    backgroundColor: S.headerGreen,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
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
  suggestionsOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 30,
    elevation: 30,
  },
  suggestionsBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#dddddd",
    backgroundColor: "#ffffff",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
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
  mapFlex: {
    flex: 1,
    width: "100%",
    minHeight: 160,
    backgroundColor: "#e8e8e8",
  },
  bottomPanel: {
    backgroundColor: "#ffffff",
    zIndex: 5,
    elevation: 5,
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
