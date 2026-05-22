import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  Animated,
  ActivityIndicator,
  Easing,
  FlatList,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MapPin, Upload, X, Image as ImageIcon } from "lucide-react-native";
import { FigmaPrimaryButtonFill } from "../../components/FigmaPrimaryButtonFill";
import { FIGMA_ASSETS, FIGMA_ASSETS_SVG, FIGMA_COLORS as C, figmaCardShadow, figmaInnerSegmentShadow, u } from "./storeSetupFigmaTheme";
import { figmaStyles } from "./storeSetupFigmaStyles";
import { HEADER_PROGRESS_ANCHOR_PT } from "../constants/screenHeader";
import StoreSetupInteractiveMap from "./StoreSetupInteractiveMap";

export type FigmaFormSlice = {
  storeName: string;
  categories: string[];
  companyId?: string | null;
  gasStationPriceRegularCash: string;
  gasStationPriceRegularCredit: string;
  gasStationPriceMidgradeCash: string;
  gasStationPriceMidgradeCredit: string;
  gasStationPriceDieselCash: string;
  gasStationPriceDieselCredit: string;
  storeHoursType: "24x7" | "byDay";
  openingHours: {
    day: string;
    isClosed?: boolean;
    is24hr?: boolean;
    open?: string;
    close?: string;
  }[];
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zipCode: string;
  latitude: string;
  longitude: string;
  storePhotos: { url: string; originalName: string }[];
  gstDocument: { url: string; originalName: string } | null;
  licenseDocument: { url: string; originalName: string } | null;
};

type ValErr = {
  storeName?: string;
  companyId?: string;
  categories?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  storePhotos?: string;
  gstDocument?: string;
  licenseDocument?: string;
};

function NeueBody({ sx, style, children }: { sx: number; style?: object; children: React.ReactNode }) {
  return (
    <Text style={[{ fontFamily: "Parkinsans_400Regular", fontSize: u(16, sx), letterSpacing: 0.32, lineHeight: u(25, sx) }, style]}>
      {children}
    </Text>
  );
}

function CategoryChipFigma({
  label,
  width,
  height,
  sx,
  selected,
  onPress,
}: {
  label: string;
  width: number;
  height: number;
  sx: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        figmaStyles.chipOuter,
        { width, height, borderRadius: u(10, sx) },
        selected && figmaStyles.chipSelected,
        pressed && figmaStyles.pressed,
      ]}
    >
      <Text
        style={[
          figmaStyles.chipText,
          {
            width: "100%",
            fontSize: u(16, sx),
            lineHeight: u(20, sx),
            paddingHorizontal: u(6, sx),
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function chipWidthForLabel(label: string, sx: number, contentW: number): number {
  const minW = u(106, sx);
  const maxW = Math.max(minW, Math.floor(contentW * 0.96));
  const est = u(Math.min(300, Math.max(106, Math.round((label?.length || 8) * 10))), sx);
  return Math.min(maxW, Math.max(minW, est));
}

/** Figma: store-hours row — equal gap between day label, toggle, and time fields */
const HOURS_DAY_ROW_GAP_PT = 10.451171875;
/** Figma node 101-1569 — Closed/Open segmented control */
const HOURS_TOGGLE_SHELL_W_PT = 136.11;
const HOURS_TOGGLE_SHELL_H_PT = 36;
const HOURS_TOGGLE_TAB_W_PT = 63.5;
const HOURS_TOGGLE_TAB_H_PT = 28;
const HOURS_TOGGLE_RADIUS_PT = 3;
const HOURS_TOGGLE_BG = "#FBFBFB";
const HOURS_TOGGLE_INSET_PT = (HOURS_TOGGLE_SHELL_H_PT - HOURS_TOGGLE_TAB_H_PT) / 2;
const HOURS_TOGGLE_TAB_OPEN_LEFT_PT =
  HOURS_TOGGLE_SHELL_W_PT - HOURS_TOGGLE_TAB_W_PT - HOURS_TOGGLE_INSET_PT;

function formatDayLabelThreeLetters(day: string) {
  return day.slice(0, 3).toUpperCase();
}

const HoursTimeChip = memo(function HoursTimeChip({
  label,
  sx,
  disabled,
  onPress,
}: {
  label: string;
  sx: number;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const padX = u(8, sx);
  const padY = u(6, sx);
  const radius = u(8, sx);

  if (disabled) {
    return (
      <View style={{ paddingHorizontal: padX, paddingVertical: padY, borderRadius: radius, opacity: 0.45 }}>
        <Text style={{ fontFamily: "Parkinsans_400Regular", fontSize: u(12, sx), color: "#9ca3af" }}>{label}</Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: padX,
        paddingVertical: padY,
        borderRadius: radius,
        backgroundColor: pressed ? "rgba(0, 0, 0, 0.06)" : "transparent",
      })}
    >
      <Text style={{ fontFamily: "Parkinsans_400Regular", fontSize: u(12, sx), color: "#111" }}>{label}</Text>
    </Pressable>
  );
});

const DayHoursToggle = memo(function DayHoursToggle({
  isClosed,
  sx,
  onSelectClosed,
  onSelectOpen,
}: {
  isClosed: boolean;
  sx: number;
  onSelectClosed: () => void;
  onSelectOpen: () => void;
}) {
  const slideAnim = useRef(new Animated.Value(isClosed ? 0 : 1)).current;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isClosed ? 0 : 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isClosed, slideAnim]);

  const shellW = u(HOURS_TOGGLE_SHELL_W_PT, sx);
  const shellH = u(HOURS_TOGGLE_SHELL_H_PT, sx);
  const tabW = u(HOURS_TOGGLE_TAB_W_PT, sx);
  const tabH = u(HOURS_TOGGLE_TAB_H_PT, sx);
  const radius = u(HOURS_TOGGLE_RADIUS_PT, sx);
  const inset = u(HOURS_TOGGLE_INSET_PT, sx);
  const slideDistance = u(HOURS_TOGGLE_TAB_OPEN_LEFT_PT, sx) - inset;

  const indicatorTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, slideDistance],
  });

  return (
    <View
      style={{
        width: shellW,
        height: shellH,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: inset,
        backgroundColor: HOURS_TOGGLE_BG,
        borderRadius: radius,
        overflow: "hidden",
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: inset,
          top: inset,
          width: tabW,
          height: tabH,
          backgroundColor: "#ffffff",
          borderRadius: radius,
          transform: [{ translateX: indicatorTranslateX }],
        }}
      />
      <Pressable
        onPress={onSelectClosed}
        style={{ width: tabW, height: tabH, justifyContent: "center", alignItems: "center", zIndex: 1 }}
      >
        <Text
          style={{
            fontFamily: "Parkinsans_500Medium",
            fontSize: u(11, sx),
            color: isClosed ? "#000000" : C.mutedDay,
          }}
        >
          Closed
        </Text>
      </Pressable>
      <View style={{ flex: 1, minWidth: 0 }} />
      <Pressable
        onPress={onSelectOpen}
        style={{ width: tabW, height: tabH, justifyContent: "center", alignItems: "center", zIndex: 1 }}
      >
        <Text
          style={{
            fontFamily: "Parkinsans_500Medium",
            fontSize: u(11, sx),
            color: !isClosed ? "#000000" : C.mutedDay,
          }}
        >
          Open
        </Text>
      </Pressable>
    </View>
  );
});

export function StoreSetupFigmaStep1(props: {
  sx: number;
  contentW: number;
  contentInsetX: number;
  closeCompanyPickerRef: React.MutableRefObject<(() => void) | null>;
  formData: FigmaFormSlice;
  updateField: (k: keyof FigmaFormSlice, v: unknown) => void;
  updateGasPriceRaw: (field: keyof FigmaFormSlice, text: string) => void;
  toggleCategory: (cat: string) => void;
  setStoreHoursType: (t: "24x7" | "byDay") => void;
  updateOpeningHoursDay: (day: string, patch: Partial<FigmaFormSlice["openingHours"][0]>) => void;
  openTimePicker: (day: string, field: "open" | "close", context: "wizard" | "modal", current?: string) => void;
  formatTime24to12: (hhmm: string) => string;
  categories: string[];
  isLoadingCategories: boolean;
  companies: { id: string; name: string }[];
  isLoadingCompanies: boolean;
  validationErrors: ValErr;
  isGasStationCategory: (cat: string) => boolean;
  onContinue: () => void;
  segmentsMeta: { shellPadX: number; shellPadY: number; segmentW: number; segmentGap: number };
  ctaMarginTop: number;
}) {
  const {
    sx,
    contentW,
    contentInsetX,
    closeCompanyPickerRef,
    formData,
    updateField,
    updateGasPriceRaw,
    toggleCategory,
    setStoreHoursType,
    updateOpeningHoursDay,
    openTimePicker,
    formatTime24to12,
    categories,
    isLoadingCategories,
    companies,
    isLoadingCompanies,
    validationErrors,
    isGasStationCategory,
    onContinue,
    segmentsMeta,
    ctaMarginTop,
  } = props;

  const [companyMenuOpen, setCompanyMenuOpen] = useState(false);
  const [companySearch, setCompanySearch] = useState("");

  useLayoutEffect(() => {
    closeCompanyPickerRef.current = () => {
      setCompanyMenuOpen(false);
      setCompanySearch("");
    };
    return () => {
      closeCompanyPickerRef.current = null;
    };
  }, [closeCompanyPickerRef]);

  const filteredCompanies = useMemo(() => {
    const q = companySearch.trim().toLowerCase().replace(/\s/g, "");
    if (!q) return companies;
    return companies.filter((c) =>
      c.name
        .toLowerCase()
        .replace(/\s/g, "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .includes(q.normalize("NFD").replace(/[\u0300-\u036f]/g, "")),
    );
  }, [companies, companySearch]);

  const selectedCompany = formData.companyId ? companies.find((c) => c.id === formData.companyId) ?? null : null;

  const chipsGap = u(10.451171875, sx);
  const iconBox = u(50, sx);

  return (
    <>
      <View
        style={[
          figmaStyles.introRow,
          {
            marginTop: u(241.29005432128906 - HEADER_PROGRESS_ANCHOR_PT, sx),
            paddingLeft: u(20.75244140625, sx),
            paddingRight: contentInsetX,
          },
        ]}
      >
        <View style={[figmaStyles.storeIconWrap, { width: iconBox, height: iconBox, borderRadius: u(14, sx), flexShrink: 0, overflow: "hidden" }]}>
          <FIGMA_ASSETS_SVG.HeaderStore width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
        </View>
        <View style={[figmaStyles.introTextCol, { marginLeft: u(80.625 - 20.75244140625 - 50, sx), flex: 1, minWidth: 0 }]}>
          <Text style={[figmaStyles.storeInfoTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}>Store Information</Text>
          <NeueBody sx={sx} style={{ marginTop: u(268.4931640625 - (236.2568359375 + 33), sx), color: "#000000" }}>
            Tell us about your store
          </NeueBody>
        </View>
      </View>

      <View style={{ marginTop: u(324.02001953125 - (268.4931640625 + 25), sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>Store Name*</Text>
        <View style={{ position: "relative" }}>
          <TextInput
            value={formData.storeName}
            onChangeText={(t) => updateField("storeName", t)}
            placeholder="enter your store name"
            placeholderTextColor={C.placeholder}
            style={[
              figmaStyles.input,
              {
                width: contentW,
                height: u(55, sx),
                marginTop: u(352.02001953125 - 324.02001953125 - 22, sx),
                paddingLeft: u(44.365234375 - 21.25, sx),
                paddingRight: u(44, sx),
                fontSize: u(16, sx),
                borderRadius: u(10, sx),
                borderColor: validationErrors.storeName ? "#ef4444" : C.border,
              },
              figmaCardShadow(),
            ]}
          />
          {formData.storeName ? (
            <Pressable
              style={{
                position: "absolute",
                right: 0,
                top: u(352.02001953125 - 324.02001953125 - 22, sx),
                height: u(55, sx),
                width: u(44, sx),
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => updateField("storeName", "")}
            >
              <X size={u(18, sx)} color={C.placeholder} />
            </Pressable>
          ) : null}
        </View>
        {validationErrors.storeName ? (
          <Text style={{ marginTop: 4, fontSize: u(12, sx), color: "#ef4444", fontFamily: "Parkinsans_400Regular" }}>{validationErrors.storeName}</Text>
        ) : null}
      </View>

      <View style={{ marginTop: u(430.6318359375 - (352.02001953125 + 55), sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>Categories*</Text>
        <NeueBody sx={sx} style={{ marginTop: u(458.39501953125 - 430.6318359375 - 22 * 0.35, sx), color: C.hint, lineHeight: u(20, sx), letterSpacing: 0 }}>
          Select one or more categories for your store
        </NeueBody>
      </View>

      {isLoadingCategories ? (
        <View style={{ marginTop: u(16, sx), paddingLeft: contentInsetX }}>
          <ActivityIndicator color={C.headerGreen} />
        </View>
      ) : (
        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: u(494 - (458.39501953125 + 20), sx) }}
          contentContainerStyle={{
            paddingLeft: u(21, sx),
            paddingRight: u(21, sx),
            alignItems: "center",
            gap: chipsGap,
            flexDirection: "row",
          }}
        >
          {categories.map((cat) => {
            const label = cat.replace(/_/g, " ");
            const selected = formData.categories?.includes(cat);
            return (
              <CategoryChipFigma
                key={cat}
                label={label}
                width={chipWidthForLabel(label, sx, contentW)}
                height={u(46, sx)}
                sx={sx}
                selected={!!selected}
                onPress={() => toggleCategory(cat)}
              />
            );
          })}
        </ScrollView>
      )}
      {validationErrors.categories ? (
        <View style={{ paddingHorizontal: contentInsetX, marginTop: u(8, sx) }}>
          <Text style={{ fontSize: u(12, sx), color: "#ef4444", fontFamily: "Parkinsans_400Regular" }}>{validationErrors.categories}</Text>
        </View>
      ) : null}

      {formData.categories?.some(isGasStationCategory) && (
        <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
          <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>Fuel prices *</Text>
          <NeueBody sx={sx} style={{ marginTop: 6, color: C.hint, fontSize: u(13, sx) }}>
            At least one price required (per gallon)
          </NeueBody>
          {(
            [
              { label: "Regular", cashField: "gasStationPriceRegularCash" as const, creditField: "gasStationPriceRegularCredit" as const },
              { label: "Midgrade", cashField: "gasStationPriceMidgradeCash" as const, creditField: "gasStationPriceMidgradeCredit" as const },
              { label: "Diesel", cashField: "gasStationPriceDieselCash" as const, creditField: "gasStationPriceDieselCredit" as const },
            ] as const
          ).map(({ label, cashField, creditField }) => (
            <View
              key={label}
              style={{
                marginTop: u(12, sx),
                padding: u(12, sx),
                borderRadius: u(10, sx),
                borderWidth: 1,
                borderColor: C.border,
                backgroundColor: "#fff",
                ...figmaCardShadow(),
              }}
            >
              <Text style={{ fontFamily: "Parkinsans_600SemiBold", fontSize: u(14, sx), marginBottom: u(8, sx) }}>{label}</Text>
              <View style={{ flexDirection: "row", gap: u(10, sx) }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Parkinsans_400Regular", fontSize: u(11, sx), color: C.hint, marginBottom: 4 }}>CASH</Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      borderWidth: 1,
                      borderColor: C.border,
                      borderRadius: u(8, sx),
                      paddingHorizontal: u(8, sx),
                      height: u(44, sx),
                    }}
                  >
                    <Text style={{ fontFamily: "Parkinsans_500Medium", marginRight: 4 }}>$</Text>
                    <TextInput
                      style={{ flex: 1, fontFamily: "Parkinsans_400Regular", fontSize: u(15, sx), paddingVertical: 0, color: "#000" }}
                      placeholder="0.00"
                      placeholderTextColor={C.placeholder}
                      keyboardType="number-pad"
                      value={formData[cashField] as string}
                      onChangeText={(t) => updateGasPriceRaw(cashField, t)}
                      maxLength={4}
                    />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Parkinsans_400Regular", fontSize: u(11, sx), color: C.hint, marginBottom: 4 }}>CREDIT</Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      borderWidth: 1,
                      borderColor: C.border,
                      borderRadius: u(8, sx),
                      paddingHorizontal: u(8, sx),
                      height: u(44, sx),
                    }}
                  >
                    <Text style={{ fontFamily: "Parkinsans_500Medium", marginRight: 4 }}>$</Text>
                    <TextInput
                      style={{ flex: 1, fontFamily: "Parkinsans_400Regular", fontSize: u(15, sx), paddingVertical: 0, color: "#000" }}
                      placeholder="0.00"
                      placeholderTextColor={C.placeholder}
                      keyboardType="number-pad"
                      value={formData[creditField] as string}
                      onChangeText={(t) => updateGasPriceRaw(creditField, t)}
                      maxLength={4}
                    />
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      <View style={{ marginTop: u(24, sx), paddingHorizontal: contentInsetX, zIndex: companyMenuOpen ? 20 : 0 }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>Company*</Text>
        {isLoadingCompanies ? (
          <ActivityIndicator style={{ marginTop: 8 }} color={C.headerGreen} />
        ) : (
          <View
            style={[
              figmaStyles.inputWrap,
              {
                width: contentW,
                marginTop: u(8, sx),
                paddingRight: u(21.25 + 385 - 372.55615234375 - 15.098100096276994, sx),
                borderRadius: u(10, sx),
                position: "relative",
                borderWidth: 1,
                borderColor: validationErrors.companyId ? "#ef4444" : C.border,
                backgroundColor: "#fff",
              },
              figmaCardShadow(),
            ]}
          >
            <Pressable
              onPress={() => setCompanyMenuOpen((o) => !o)}
              style={{ minHeight: u(55, sx), paddingHorizontal: u(12, sx), justifyContent: "center" }}
            >
              <Text
                style={
                  selectedCompany
                    ? { fontFamily: "Parkinsans_400Regular", fontSize: u(16, sx), color: "#000" }
                    : { fontFamily: "Parkinsans_400Regular", fontSize: u(16, sx), color: C.placeholder }
                }
                numberOfLines={1}
              >
                {selectedCompany?.name ?? "Search or select company"}
              </Text>
              <FIGMA_ASSETS_SVG.DropdownArrow
                width={u(15.098100096276994, sx)}
                height={u(8.870000545517996, sx)}
                style={{
                  position: "absolute",
                  right: u(14, sx),
                  top: "50%",
                  marginTop: u(-4.435000272758998, sx),
                }}
              />
            </Pressable>
            {companyMenuOpen ? (
              <View
                style={{
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: C.border,
                  maxHeight: u(280, sx),
                  paddingHorizontal: u(14, sx),
                  paddingBottom: u(8, sx),
                  backgroundColor: "#fff",
                  zIndex: 10,
                  elevation: 10,
                }}
              >
                <TextInput
                  style={{
                    fontFamily: "Parkinsans_400Regular",
                    paddingVertical: u(10, sx),
                    fontSize: u(15, sx),
                    color: "#111827",
                  }}
                  placeholder="Search company"
                  placeholderTextColor={C.placeholder}
                  value={companySearch}
                  onChangeText={setCompanySearch}
                  autoCorrect={false}
                />
                <FlatList
                  data={filteredCompanies}
                  keyExtractor={(item) => item.id}
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled
                  style={{ maxHeight: u(220, sx) }}
                  showsVerticalScrollIndicator
                  renderItem={({ item }) => (
                    <Pressable
                      onPress={() => {
                        updateField("companyId", item.id);
                        setCompanyMenuOpen(false);
                        setCompanySearch("");
                      }}
                      style={({ pressed }) => [
                        {
                          paddingVertical: u(12, sx),
                          paddingHorizontal: u(4, sx),
                          backgroundColor: pressed ? "rgba(4, 193, 41, 0.08)" : "transparent",
                        },
                      ]}
                    >
                      <Text style={{ fontFamily: "Parkinsans_400Regular", fontSize: u(15, sx), color: "#111" }}>{item.name}</Text>
                    </Pressable>
                  )}
                />
              </View>
            ) : null}
          </View>
        )}
        {validationErrors.companyId ? (
          <Text style={{ marginTop: 4, fontSize: u(12, sx), color: "#ef4444", fontFamily: "Parkinsans_400Regular" }}>{validationErrors.companyId}</Text>
        ) : null}
      </View>

      <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>Store Hours</Text>
        <View
          style={[
            figmaStyles.hoursShell,
            {
              width: contentW,
              height: u(60, sx),
              marginTop: u(10, sx),
              paddingHorizontal: segmentsMeta.shellPadX,
              paddingVertical: segmentsMeta.shellPadY,
            },
            figmaCardShadow(),
          ]}
        >
          <View style={[figmaStyles.hoursRow, { gap: segmentsMeta.segmentGap }]}>
            <Pressable
              onPress={() => setStoreHoursType("24x7")}
              style={[
                figmaStyles.segmentFixed,
                { width: segmentsMeta.segmentW, height: u(45, sx), borderRadius: u(10, sx) },
                formData.storeHoursType === "24x7" ? figmaStyles.segmentActive : figmaStyles.segmentInactive,
                figmaInnerSegmentShadow(),
              ]}
            >
              <Text
                style={[
                  figmaStyles.segment247,
                  { fontSize: u(16, sx), lineHeight: u(20, sx) },
                  formData.storeHoursType !== "24x7" && figmaStyles.segment247Muted,
                ]}
              >
                24/7 Open
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setStoreHoursType("byDay")}
              style={[
                figmaStyles.segmentFixed,
                { width: segmentsMeta.segmentW, height: u(45, sx), borderRadius: u(10, sx) },
                formData.storeHoursType === "byDay" ? figmaStyles.segmentActive : figmaStyles.segmentInactive,
                figmaInnerSegmentShadow(),
              ]}
            >
              <Text style={[figmaStyles.segmentByDay, { fontSize: u(16, sx), lineHeight: u(20, sx) }, formData.storeHoursType === "byDay" && figmaStyles.segmentByDayOn]}>
                By Day
              </Text>
            </Pressable>
          </View>
        </View>

        {formData.storeHoursType === "24x7" && (
          <View
            style={[
              figmaStyles.notice,
              {
                width: contentW,
                minHeight: u(53.622314453125, sx),
                marginTop: u(12, sx),
                paddingLeft: u(15, sx),
                paddingRight: u(14, sx),
                flexDirection: "row",
                alignItems: "center",
                gap: u(10, sx),
              },
              figmaCardShadow(),
            ]}
          >
            <FIGMA_ASSETS_SVG.Check width={u(15.7, sx)} height={u(15.7, sx)} preserveAspectRatio="xMidYMid meet" />
            <Text style={[figmaStyles.noticeText, { flex: 1, fontSize: u(14, sx), lineHeight: u(18, sx), paddingTop: u(1, sx) }]}>
              Open 24 hours, every day of the week
            </Text>
          </View>
        )}

        {formData.storeHoursType === "byDay" && (
          <View
            style={[
              {
                marginTop: u(14, sx),
                width: contentW,
                alignSelf: "center",
                borderRadius: u(14, sx),
                borderWidth: 1,
                borderColor: C.border,
                backgroundColor: "#ffffff",
                paddingHorizontal: u(14, sx),
                paddingTop: u(4, sx),
                paddingBottom: u(4, sx),
              },
              figmaCardShadow(),
            ]}
          >
            {formData.openingHours.map((entry, index) => {
              const isClosed = entry.isClosed === true;
              const dayLabel = formatDayLabelThreeLetters(entry.day);
              const isLast = index === formData.openingHours.length - 1;
              return (
                <View
                  key={entry.day}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: u(10, sx),
                    borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                    borderBottomColor: C.border,
                    gap: u(HOURS_DAY_ROW_GAP_PT, sx),
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Parkinsans_600SemiBold",
                      width: u(42, sx),
                      fontSize: u(13, sx),
                      color: "#000",
                    }}
                  >
                    {dayLabel}
                  </Text>

                  <DayHoursToggle
                    isClosed={isClosed}
                    sx={sx}
                    onSelectClosed={() => updateOpeningHoursDay(entry.day, { isClosed: true })}
                    onSelectOpen={() =>
                      updateOpeningHoursDay(entry.day, {
                        isClosed: false,
                        is24hr: false,
                        open: entry.open || "09:00",
                        close: entry.close || "18:00",
                      })
                    }
                  />

                  {!isClosed ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: u(6, sx) }}>
                      <HoursTimeChip
                        sx={sx}
                        label={entry.open ? formatTime24to12(entry.open) : "9:00 am"}
                        onPress={() => openTimePicker(entry.day, "open", "wizard", entry.open)}
                      />
                      <Text style={{ color: C.mutedDay, fontSize: u(13, sx) }}>–</Text>
                      <HoursTimeChip
                        sx={sx}
                        label={entry.close ? formatTime24to12(entry.close) : "6:00 pm"}
                        onPress={() => openTimePicker(entry.day, "close", "wizard", entry.close)}
                      />
                    </View>
                  ) : (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: u(6, sx) }}>
                      <HoursTimeChip sx={sx} label="9:00 am" disabled />
                      <Text style={{ color: "#d1d5db", fontSize: u(13, sx) }}>–</Text>
                      <HoursTimeChip sx={sx} label="6:00 pm" disabled />
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View style={{ marginTop: ctaMarginTop, alignSelf: "center", width: contentW, marginBottom: u(24, sx) }}>
        <View style={{ width: contentW, height: u(55, sx) }}>
          <Pressable onPress={onContinue} style={[figmaStyles.ctaGradient, { width: "100%", height: "100%", borderRadius: u(10, sx), overflow: "hidden" }]}>
            <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
            <Text style={[figmaStyles.ctaLabel, { letterSpacing: u(1, sx), fontSize: u(16, sx), lineHeight: u(23, sx), color: "#ffffff", zIndex: 1 }]}>CONTINUE</Text>
          </Pressable>
        </View>
      </View>
    </>
  );
}

export function StoreSetupFigmaStep2(props: {
  sx: number;
  contentW: number;
  contentInsetX: number;
  formData: FigmaFormSlice;
  updateField: (k: keyof FigmaFormSlice, v: unknown) => void;
  validationErrors: ValErr;
  showAddressSuggestions: boolean;
  addressSuggestions: { placeId: string; description: string }[];
  isLoadingAddressSuggestions: boolean;
  onSelectAddressSuggestion: (s: { placeId: string; description: string }) => void;
  onAddressFocus: () => void;
  onAddressBlur: () => void;
  isGettingLocation: boolean;
  onUseCurrentLocation: () => void;
  onOpenMapPicker: () => void;
  onMapLocationChange: (latitude: number, longitude: number) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const {
    sx,
    contentW,
    contentInsetX,
    formData,
    updateField,
    validationErrors,
    showAddressSuggestions,
    addressSuggestions,
    isLoadingAddressSuggestions,
    onSelectAddressSuggestion,
    onAddressFocus,
    onAddressBlur,
    isGettingLocation,
    onUseCurrentLocation,
    onOpenMapPicker,
    onMapLocationChange,
    onBack,
    onContinue,
  } = props;
  const iconBox = u(50, sx);
  const mapPreviewH = u(232.863, sx);

  return (
    <>
      <View
        style={[
          figmaStyles.introRow,
          {
            marginTop: u(241.29005432128906 - HEADER_PROGRESS_ANCHOR_PT, sx),
            paddingLeft: u(20.75244140625, sx),
            paddingRight: contentInsetX,
          },
        ]}
      >
        <View style={[figmaStyles.storeIconWrap, { width: iconBox, height: iconBox, borderRadius: u(14, sx), flexShrink: 0, overflow: "hidden" }]}>
          <FIGMA_ASSETS_SVG.Step2AddressHeader width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
        </View>
        <View style={[figmaStyles.introTextCol, { marginLeft: u(80.625 - 20.75244140625 - 50, sx), flex: 1, minWidth: 0 }]}>
          <Text style={[figmaStyles.storeInfoTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]} numberOfLines={2}>
            Address Location Details
          </Text>
          <NeueBody sx={sx} style={{ marginTop: u(268.4931640625 - (236.2568359375 + 33), sx), color: "#000000" }}>Where is your store located?</NeueBody>
        </View>
      </View>

      <View style={{ marginTop: u(324.02001953125 - (268.4931640625 + 25), sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>Address*</Text>
        <View style={{ position: "relative" }}>
          <TextInput
            value={formData.addressLine1}
            onChangeText={(t) => updateField("addressLine1", t)}
            onFocus={onAddressFocus}
            onBlur={onAddressBlur}
            placeholder="start typing address for suggestions"
            placeholderTextColor={C.placeholder}
            style={[
              figmaStyles.input,
              figmaStyles.inputStep2,
              {
                width: contentW,
                height: u(55, sx),
                marginTop: u(352.02001953125 - 324.02001953125 - 22, sx),
                paddingLeft: u(46.63 - 21.38, sx),
                paddingRight: u(44, sx),
                fontSize: u(16, sx),
                borderRadius: u(10, sx),
                borderColor: validationErrors.addressLine1 ? "#ef4444" : C.border,
              },
            ]}
          />
          {formData.addressLine1 ? (
            <Pressable
              style={{
                position: "absolute",
                right: 0,
                top: u(352.02001953125 - 324.02001953125 - 22, sx),
                height: u(55, sx),
                width: u(44, sx),
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => updateField("addressLine1", "")}
            >
              <X size={u(18, sx)} color={C.placeholder} />
            </Pressable>
          ) : null}
        </View>
        {showAddressSuggestions && (addressSuggestions.length > 0 || isLoadingAddressSuggestions) ? (
          <View style={figmaStyles.addressSuggestionsPanelFigma}>
            <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {isLoadingAddressSuggestions && addressSuggestions.length === 0 ? (
                <View style={figmaStyles.addressSuggestionRow}>
                  <ActivityIndicator size="small" color={C.headerGreen} />
                  <Text style={[figmaStyles.addressSuggestionText, { marginLeft: 8 }]}>Searching…</Text>
                </View>
              ) : (
                addressSuggestions.map((s, index) => (
                  <Pressable key={`${s.placeId}-${index}`} style={figmaStyles.addressSuggestionRow} onPress={() => onSelectAddressSuggestion(s)}>
                    <Text style={figmaStyles.addressSuggestionText} numberOfLines={2}>
                      {s.description}
                    </Text>
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        ) : null}
        {validationErrors.addressLine1 ? (
          <Text style={{ marginTop: 4, fontSize: u(12, sx), color: "#ef4444", fontFamily: "Parkinsans_400Regular" }}>{validationErrors.addressLine1}</Text>
        ) : null}
      </View>

      <View style={{ marginTop: u(12.48, sx), paddingHorizontal: contentInsetX }}>
        <View style={{ position: "relative" }}>
          <TextInput
            value={formData.addressLine2}
            onChangeText={(t) => updateField("addressLine2", t)}
            placeholder="c/o, apartment, floor"
            placeholderTextColor={C.placeholder}
            style={[
              figmaStyles.input,
              figmaStyles.inputStep2,
              {
                width: contentW,
                height: u(55, sx),
                paddingLeft: u(46.63 - 21.38, sx),
                paddingRight: u(44, sx),
                fontSize: u(16, sx),
                borderRadius: u(10, sx),
              },
            ]}
          />
          {formData.addressLine2 ? (
            <Pressable
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                height: u(55, sx),
                width: u(44, sx),
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => updateField("addressLine2", "")}
            >
              <X size={u(18, sx)} color={C.placeholder} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={{ marginTop: u(20.76, sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>City*</Text>
        <View style={{ position: "relative" }}>
          <TextInput
            value={formData.city}
            onChangeText={(t) => updateField("city", t)}
            placeholder="enter city"
            placeholderTextColor={C.placeholder}
            style={[
              figmaStyles.input,
              figmaStyles.inputStep2,
              {
                width: contentW,
                height: u(55, sx),
                marginTop: u(8, sx),
                paddingLeft: u(46.63 - 21.38, sx),
                paddingRight: u(44, sx),
                fontSize: u(16, sx),
                borderRadius: u(10, sx),
                borderColor: validationErrors.city ? "#ef4444" : C.border,
              },
            ]}
          />
          {formData.city ? (
            <Pressable
              style={{
                position: "absolute",
                right: 0,
                top: u(8, sx),
                height: u(55, sx),
                width: u(44, sx),
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => updateField("city", "")}
            >
              <X size={u(18, sx)} color={C.placeholder} />
            </Pressable>
          ) : null}
        </View>
        {validationErrors.city ? (
          <Text style={{ marginTop: 4, fontSize: u(12, sx), color: "#ef4444", fontFamily: "Parkinsans_400Regular" }}>{validationErrors.city}</Text>
        ) : null}
      </View>

      <View style={{ marginTop: u(20.76, sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>State*</Text>
        <View style={{ position: "relative" }}>
          <TextInput
            value={formData.state}
            onChangeText={(t) => updateField("state", t)}
            placeholder="enter state"
            placeholderTextColor={C.placeholder}
            style={[
              figmaStyles.input,
              figmaStyles.inputStep2,
              {
                width: contentW,
                height: u(55, sx),
                marginTop: u(8, sx),
                paddingLeft: u(46.63 - 21.38, sx),
                paddingRight: u(44, sx),
                fontSize: u(16, sx),
                borderRadius: u(10, sx),
                borderColor: validationErrors.state ? "#ef4444" : C.border,
              },
            ]}
          />
          {formData.state ? (
            <Pressable
              style={{
                position: "absolute",
                right: 0,
                top: u(8, sx),
                height: u(55, sx),
                width: u(44, sx),
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => updateField("state", "")}
            >
              <X size={u(18, sx)} color={C.placeholder} />
            </Pressable>
          ) : null}
        </View>
        {validationErrors.state ? (
          <Text style={{ marginTop: 4, fontSize: u(12, sx), color: "#ef4444", fontFamily: "Parkinsans_400Regular" }}>{validationErrors.state}</Text>
        ) : null}
      </View>

      <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>Zip Code*</Text>
        <View style={{ position: "relative" }}>
          <TextInput
            value={formData.zipCode}
            onChangeText={(t) => updateField("zipCode", t)}
            placeholder="enter zip code"
            placeholderTextColor={C.placeholder}
            keyboardType="numeric"
            style={[
              figmaStyles.input,
              figmaStyles.inputStep2,
              {
                width: contentW,
                height: u(55, sx),
                marginTop: u(8, sx),
                paddingLeft: u(46.63 - 21.38, sx),
                paddingRight: u(44, sx),
                fontSize: u(16, sx),
                borderRadius: u(10, sx),
                borderColor: validationErrors.zipCode ? "#ef4444" : C.border,
              },
            ]}
          />
          {formData.zipCode ? (
            <Pressable
              style={{
                position: "absolute",
                right: 0,
                top: u(8, sx),
                height: u(55, sx),
                width: u(44, sx),
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => updateField("zipCode", "")}
            >
              <X size={u(18, sx)} color={C.placeholder} />
            </Pressable>
          ) : null}
        </View>
        {validationErrors.zipCode ? (
          <Text style={{ marginTop: 4, fontSize: u(12, sx), color: "#ef4444", fontFamily: "Parkinsans_400Regular" }}>{validationErrors.zipCode}</Text>
        ) : null}
      </View>

      <View
        style={{
          marginTop: u(11.32, sx),
          alignSelf: "center",
          width: contentW,
          borderRadius: u(16, sx),
          overflow: "hidden",
          borderWidth: 1,
          borderColor: C.border,
          backgroundColor: "#ffffff",
        }}
      >
        <StoreSetupInteractiveMap
          latitude={formData.latitude}
          longitude={formData.longitude}
          height={mapPreviewH}
          interactive
          showsUserLocation
          onCoordinateChange={onMapLocationChange}
        />
      </View>

      <Pressable
        onPress={onUseCurrentLocation}
        disabled={isGettingLocation}
        style={[
          figmaStyles.locationActionBase,
          {
            backgroundColor: "transparent",
            width: u(383.981, sx),
            height: u(55, sx),
            marginTop: u(12.99, sx),
            borderRadius: u(10, sx),
            gap: u(10, sx),
            opacity: isGettingLocation ? 0.7 : 1,
          },
        ]}
      >
        {isGettingLocation ? (
          <ActivityIndicator size="small" color={C.headerGreen} />
        ) : (
          <FIGMA_ASSETS_SVG.Location width={u(18, sx)} height={u(20, sx)} preserveAspectRatio="xMidYMid meet" />
        )}
        <Text style={[figmaStyles.locationActionLabel, { fontSize: u(16, sx), color: C.headerGreen }]}>
          {isGettingLocation ? "Getting location…" : "Use Current Location"}
        </Text>
      </Pressable>

      <Pressable
        onPress={onOpenMapPicker}
        disabled={isGettingLocation}
        style={[
          figmaStyles.locationActionBase,
          {
            backgroundColor: "transparent",
            width: u(383.981, sx),
            height: u(55, sx),
            marginTop: u(12.63, sx),
            borderRadius: u(10, sx),
            gap: u(10, sx),
          },
        ]}
      >
        <FIGMA_ASSETS_SVG.Location width={u(18, sx)} height={u(20, sx)} preserveAspectRatio="xMidYMid meet" />
        <Text style={[figmaStyles.locationActionLabel, { fontSize: u(16, sx), color: C.headerGreen }]}>Set Location on Map</Text>
      </Pressable>

      <View
        style={{
          marginTop: u(22.82, sx),
          marginBottom: u(28, sx),
          width: contentW,
          alignSelf: "center",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: u(25, sx),
        }}
      >
        <Pressable onPress={onBack} style={[figmaStyles.footerBackBtn, { width: u(180, sx), height: u(55, sx), borderRadius: u(10, sx) }]}>
          <Text style={[figmaStyles.footerBackLabel, { fontSize: u(16, sx), lineHeight: u(23, sx), letterSpacing: u(1, sx), color: "#282727" }]}>BACK</Text>
        </Pressable>
        <Pressable onPress={onContinue} style={[figmaStyles.ctaGradient, { width: u(180, sx), height: u(55, sx), borderRadius: u(10, sx), overflow: "hidden" }]}>
          <ImageBackground
            source={FIGMA_ASSETS.ctaContinueStep2Figma}
            style={figmaStyles.ctaImageBgFill}
            imageStyle={{ borderRadius: u(10, sx) }}
            resizeMode="stretch"
          >
            <Text style={[figmaStyles.ctaLabel, { letterSpacing: u(1, sx), fontSize: u(16, sx), lineHeight: u(23, sx), color: "#ffffff", textAlign: "center" }]}>
              CONTINUE
            </Text>
          </ImageBackground>
        </Pressable>
      </View>
    </>
  );
}

function PhotoSkeletonLoader({ sx, progress }: { sx: number; progress: number }) {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.9,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  return (
    <View
      style={{
        width: u(120, sx),
        height: u(120, sx),
        borderRadius: u(12, sx),
        overflow: "hidden",
        backgroundColor: "#F2F4F7",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#E5E7EB",
      }}
    >
      <Animated.View
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: "#FFFFFF",
          opacity: pulseAnim,
        }}
      />
      <View style={{ alignItems: "center", justifyContent: "center", zIndex: 1 }}>
        <Upload size={u(26, sx)} color="#9CA3AF" />
        <Text
          style={{
            marginTop: u(6, sx),
            fontFamily: "Parkinsans_600SemiBold",
            fontSize: u(12, sx),
            color: "#4B5563",
            textAlign: "center",
          }}
        >
          {progress}%
        </Text>
      </View>
      <View
        style={{
          position: "absolute",
          bottom: u(10, sx),
          left: u(10, sx),
          right: u(10, sx),
          height: u(5, sx),
          backgroundColor: "rgba(0,0,0,0.06)",
          borderRadius: u(2.5, sx),
          overflow: "hidden",
          zIndex: 1,
        }}
      >
        <View
          style={{
            height: "100%",
            width: `${progress}%`,
            backgroundColor: C.headerGreen || "#00B4D8",
            borderRadius: u(2.5, sx),
          }}
        />
      </View>
    </View>
  );
}

function UploadedPhotoCard({
  photo,
  sx,
  onRemove,
}: {
  photo: { url: string; originalName: string };
  sx: number;
  onRemove: () => void;
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;
    if (!isLoaded) {
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.9,
            duration: 750,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.3,
            duration: 750,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
    }
    return () => {
      if (animation) animation.stop();
    };
  }, [isLoaded, pulseAnim]);

  return (
    <View
      style={{
        width: u(120, sx),
        height: u(120, sx),
        borderRadius: u(12, sx),
        overflow: "hidden",
        backgroundColor: "#F2F4F7",
        borderWidth: 1,
        borderColor: "#E5E7EB",
      }}
    >
      <Image
        source={{ uri: photo.url }}
        style={{ width: "100%", height: "100%", opacity: isLoaded ? 1 : 0 }}
        resizeMode="cover"
        onLoad={() => setIsLoaded(true)}
        onLoadEnd={() => setIsLoaded(true)}
      />

      {!isLoaded && (
        <View style={StyleSheet.absoluteFillObject}>
          <Animated.View
            style={{
              ...StyleSheet.absoluteFillObject,
              backgroundColor: "#FFFFFF",
              opacity: pulseAnim,
            }}
          />
          <View style={{ ...StyleSheet.absoluteFillObject, justifyContent: "center", alignItems: "center" }}>
            <ImageIcon size={u(28, sx)} color="#D1D5DB" />
          </View>
        </View>
      )}

      <Pressable
        onPress={onRemove}
        hitSlop={8}
        style={{
          position: "absolute",
          top: u(4, sx),
          right: u(4, sx),
          width: u(22, sx),
          height: u(22, sx),
          borderRadius: u(11, sx),
          backgroundColor: "rgba(0,0,0,0.55)",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 2,
        }}
      >
        <X size={u(13, sx)} color="#fff" />
      </Pressable>
    </View>
  );
}

export function StoreSetupFigmaStep3(props: {
  sx: number;
  contentW: number;
  contentInsetX: number;
  formData: FigmaFormSlice;
  uploadProgress: number;
  uploadingType: "photo" | "gst" | "license" | null;
  onAddPhoto: () => void;
  onRemovePhoto: (url: string) => void;
  onUploadGst: () => void;
  onUploadLicense: () => void;
  onRemoveGst: () => void;
  onRemoveLicense: () => void;
  onBack: () => void;
  onContinue: () => void;
  validationErrors?: ValErr;
}) {
  const {
    sx,
    contentW,
    contentInsetX,
    formData,
    uploadProgress,
    uploadingType,
    onAddPhoto,
    onRemovePhoto,
    onUploadGst,
    onUploadLicense,
    onRemoveGst,
    onRemoveLicense,
    onBack,
    onContinue,
    validationErrors = {},
  } = props;
  const iconBox = u(50, sx);

  return (
    <>
      <View
        style={[
          figmaStyles.introRow,
          {
            marginTop: u(241.29005432128906 - HEADER_PROGRESS_ANCHOR_PT, sx),
            paddingLeft: u(20.75244140625, sx),
            paddingRight: contentInsetX,
          },
        ]}
      >
        <View style={[figmaStyles.storeIconWrap, { width: iconBox, height: iconBox, borderRadius: u(14, sx), flexShrink: 0, overflow: "hidden" }]}>
          <FIGMA_ASSETS_SVG.Step3UploadHeader width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
        </View>
        <View style={[figmaStyles.introTextCol, { marginLeft: u(80.625 - 20.75244140625 - 50, sx), flex: 1, minWidth: 0 }]}>
          <Text style={[figmaStyles.storeInfoTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}>Upload Document</Text>
          <NeueBody sx={sx} style={{ marginTop: u(268.4931640625 - (236.2568359375 + 33), sx), color: "#000000" }}>
            Add Photos and verification documents
          </NeueBody>
        </View>
      </View>

      <View style={{ marginTop: u(324.02001953125 - (268.4931640625 + 25), sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }]}>Store Photo</Text>
        <Text style={[figmaStyles.step3Hint, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(4, sx) }]}>Upload up to 3 photos of your store</Text>

        {uploadingType && uploadProgress > 0 && uploadProgress < 100 && uploadingType !== "photo" ? (
          <Text style={{ marginTop: u(8, sx), fontFamily: "Parkinsans_400Regular", fontSize: u(12, sx), color: C.hint }}>
            {uploadingType === "gst" ? "Uploading GST" : "Uploading license"}… {uploadProgress}%
          </Text>
        ) : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: u(10, sx), marginTop: u(14, sx) }}>
          {formData.storePhotos.map((photo) => (
            <UploadedPhotoCard
              key={photo.url}
              photo={photo}
              sx={sx}
              onRemove={() => onRemovePhoto(photo.url)}
            />
          ))}
          {uploadingType === "photo" && uploadProgress > 0 && uploadProgress < 100 ? (
            <PhotoSkeletonLoader sx={sx} progress={uploadProgress} />
          ) : null}
          {formData.storePhotos.length + (uploadingType === "photo" && uploadProgress > 0 && uploadProgress < 100 ? 1 : 0) < 3 ? (
            <Pressable
              onPress={onAddPhoto}
              disabled={uploadingType === "photo" && uploadProgress > 0 && uploadProgress < 100}
              style={[
                figmaStyles.dashedPhotoCard,
                {
                  width: u(120, sx),
                  height: u(120, sx),
                  borderRadius: u(15, sx),
                  borderWidth: u(1.5, sx),
                  paddingTop: u(8, sx),
                  paddingBottom: u(10, sx),
                  opacity: uploadingType === "photo" && uploadProgress > 0 && uploadProgress < 100 ? 0.5 : 1,
                },
                figmaCardShadow(),
              ]}
            >
              <FIGMA_ASSETS_SVG.AddPhoto width={u(32, sx)} height={u(31, sx)} preserveAspectRatio="xMidYMid meet" />
              <Text style={[figmaStyles.addPhotoLabel, { fontSize: u(15, sx), marginTop: u(8, sx) }]}>Add Photo</Text>
            </Pressable>
          ) : null}
        </View>
      </View>


      <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
        <Text style={[figmaStyles.fieldLabel, { fontSize: u(16, sx) }, !!validationErrors.licenseDocument && { color: "#EF4444" }]}>Business License*</Text>
        <Pressable
          onPress={() => (formData.licenseDocument ? null : onUploadLicense())}
          disabled={uploadingType === "license" && uploadProgress > 0 && uploadProgress < 100}
          style={[
            figmaStyles.uploadDocRow,
            {
              width: contentW,
              minHeight: u(80.938, sx),
              marginTop: u(6, sx),
              borderRadius: u(10, sx),
              paddingVertical: u(10, sx),
              paddingRight: u(14, sx),
            },
            !!validationErrors.licenseDocument && { borderColor: "#EF4444", borderWidth: 1 },
            figmaCardShadow(),
          ]}
        >
          <View style={[figmaStyles.uploadDocIconBg, { width: u(60, sx), height: u(60, sx), borderRadius: u(11, sx), marginLeft: u(11.5, sx) }]}>
            <FIGMA_ASSETS_SVG.BusinessLicense width={u(28, sx)} height={u(28, sx)} preserveAspectRatio="xMidYMid meet" />
          </View>
          <View style={{ flex: 1, marginLeft: u(11.75, sx), justifyContent: "center" }}>
            <Text style={[figmaStyles.uploadDocTitle, { fontSize: u(16, sx) }]} numberOfLines={1} ellipsizeMode="tail">
              {formData.licenseDocument ? formData.licenseDocument.originalName : "Upload Business License"}
            </Text>
            <Text style={[figmaStyles.uploadDocSub, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(4, sx) }]}>PDF,JPG or PNG (Max 10MB)</Text>
          </View>
          {formData.licenseDocument ? (
            <Pressable onPress={onRemoveLicense} hitSlop={10}>
              <X size={20} color="#EF4444" />
            </Pressable>
          ) : uploadingType === "license" && uploadProgress > 0 && uploadProgress < 100 ? (
            <ActivityIndicator color={C.headerGreen} />
          ) : null}
        </Pressable>
        {!!validationErrors.licenseDocument && (
          <Text style={{ color: "#EF4444", fontSize: u(12, sx), marginTop: u(4, sx), fontFamily: "Parkinsans_400Regular" }}>{validationErrors.licenseDocument}</Text>
        )}
      </View>

      <View
        style={{
          marginTop: u(28, sx),
          marginBottom: u(28, sx),
          width: contentW,
          alignSelf: "center",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: u(25, sx),
        }}
      >
        <Pressable onPress={onBack} style={[figmaStyles.footerBackBtn, { width: u(180, sx), height: u(55, sx), borderRadius: u(10, sx) }]}>
          <Text style={[figmaStyles.footerBackLabel, { fontSize: u(16, sx), lineHeight: u(23, sx), letterSpacing: u(1, sx), color: "#282727" }]}>BACK</Text>
        </Pressable>
        <Pressable onPress={onContinue} style={[figmaStyles.ctaGradient, { width: u(180, sx), height: u(55, sx), borderRadius: u(10, sx), overflow: "hidden" }]}>
          <ImageBackground
            source={FIGMA_ASSETS.ctaContinueStep2Figma}
            style={figmaStyles.ctaImageBgFill}
            imageStyle={{ borderRadius: u(10, sx) }}
            resizeMode="stretch"
          >
            <Text style={[figmaStyles.ctaLabel, { letterSpacing: u(1, sx), fontSize: u(16, sx), lineHeight: u(23, sx), color: "#ffffff", textAlign: "center" }]}>
              CONTINUE
            </Text>
          </ImageBackground>
        </Pressable>
      </View>
    </>
  );
}

export function StoreSetupFigmaStep4(props: {
  sx: number;
  screenW: number;
  contentW: number;
  contentInsetX: number;
  formData: FigmaFormSlice;
  companies: { id: string; name: string }[];
  isLoading: boolean;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const { sx, screenW, contentW, contentInsetX, formData, companies, isLoading, onBack, onSubmit } = props;
  const iconBox = u(50, sx);
  const companyName = formData.companyId ? companies.find((c) => c.id === formData.companyId)?.name : "";

  return (
    <>
      <View
        style={[
          figmaStyles.introRow,
          {
            marginTop: u(225.26 - HEADER_PROGRESS_ANCHOR_PT, sx),
            paddingLeft: u(20.75244140625, sx),
            paddingRight: contentInsetX,
          },
        ]}
      >
        <View style={[figmaStyles.storeIconWrap, { width: iconBox, height: iconBox, borderRadius: u(14, sx), flexShrink: 0, overflow: "hidden" }]}>
          <FIGMA_ASSETS_SVG.Step4ReviewHeader width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
        </View>
        <View style={[figmaStyles.introTextCol, { marginLeft: u(80.625 - 20.75244140625 - 50, sx), flex: 1, minWidth: 0 }]}>
          <Text style={[figmaStyles.storeInfoTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}>Review & Submit</Text>
          <Text style={[figmaStyles.reviewIntroSubtitle, { marginTop: u(268.4931640625 - (236.2568359375 + 33), sx), fontSize: u(16, sx), lineHeight: u(25, sx) }]}>
            Please Review your information
          </Text>
        </View>
      </View>

      <View style={{ marginTop: u(299.23 - (225.26 + 50), sx), paddingHorizontal: contentInsetX }}>
        <View style={[figmaStyles.reviewCard, { width: contentW, borderRadius: u(10, sx), paddingHorizontal: u(19, sx), paddingTop: u(18, sx), paddingBottom: u(22, sx) }, figmaCardShadow()]}>
          <View style={[figmaStyles.reviewSectionTitleRow, { marginBottom: u(10, sx) }]}>
            <View style={[figmaStyles.reviewGreenBar, { width: u(3, sx), height: u(20.592, sx), marginLeft: u(-19, sx), marginRight: u(16, sx), borderTopRightRadius: u(5, sx), borderBottomRightRadius: u(5, sx) }]} />
            <Text style={[figmaStyles.reviewSectionHeading, { fontSize: u(18, sx) }]}>Store Information</Text>
          </View>
          <View style={{ flexDirection: "row", gap: u(10, sx) }}>
            <View style={{ flex: 1 }}>
              <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Store Name</Text>
              <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>{formData.storeName || "—"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Categories</Text>
              <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]} numberOfLines={3}>
                {formData.categories?.length ? formData.categories.map((c) => c.replace(/_/g, " ")).join(", ") : "—"}
              </Text>
            </View>
          </View>
          <View style={{ marginTop: u(14, sx) }}>
            <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Company</Text>
            <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>{companyName || "—"}</Text>
          </View>

          <View style={[figmaStyles.reviewDivider, { marginVertical: u(16, sx) }]} />

          <View style={[figmaStyles.reviewSectionTitleRow, { marginBottom: u(10, sx) }]}>
            <View style={[figmaStyles.reviewGreenBar, { width: u(3, sx), height: u(20.592, sx), marginLeft: u(-19, sx), marginRight: u(16, sx), borderTopRightRadius: u(5, sx), borderBottomRightRadius: u(5, sx) }]} />
            <Text style={[figmaStyles.reviewSectionHeading, { fontSize: u(18, sx) }]}>Location</Text>
          </View>
          <View style={{ marginTop: u(4, sx) }}>
            <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Address Line 1</Text>
            <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]} numberOfLines={4}>
              {[formData.addressLine1, formData.addressLine2].filter((t) => (t || "").trim()).join(", ") || "—"}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: u(8, sx), marginTop: u(14, sx) }}>
            <View style={{ flex: 1 }}>
              <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>City</Text>
              <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>{formData.city || "—"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>State</Text>
              <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>{formData.state || "—"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>ZIP Code</Text>
              <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>{formData.zipCode || "—"}</Text>
            </View>
          </View>

          <View style={[figmaStyles.reviewDivider, { marginVertical: u(16, sx) }]} />

          <View style={[figmaStyles.reviewSectionTitleRow, { marginBottom: u(10, sx) }]}>
            <View style={[figmaStyles.reviewGreenBar, { width: u(3, sx), height: u(20.592, sx), marginLeft: u(-19, sx), marginRight: u(16, sx), borderTopRightRadius: u(5, sx), borderBottomRightRadius: u(5, sx) }]} />
            <Text style={[figmaStyles.reviewSectionHeading, { fontSize: u(18, sx) }]}>Documents</Text>
          </View>
          <View>
            <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Store Photos</Text>
            <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>{formData.storePhotos.length} photos uploaded</Text>
          </View>
          <View style={{ flexDirection: "row", gap: u(10, sx), marginTop: u(14, sx) }}>
            <View style={{ flex: 1 }}>
              <Text style={[figmaStyles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Business License</Text>
              <Text style={[figmaStyles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>{formData.licenseDocument ? "Uploaded" : "Not uploaded"}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={{ marginTop: u(16, sx), paddingHorizontal: contentInsetX, width: screenW }}>
        <View style={[figmaStyles.reviewTermsBox, { width: contentW, alignSelf: "center", borderRadius: u(10, sx) }]}>
          <Text style={[figmaStyles.reviewTermsText, { fontSize: u(12, sx), lineHeight: u(18, sx) }]}>
            By submitting, you agree to our terms of service and confirm that all information provided is accurate
          </Text>
        </View>
      </View>

      <View
        style={{
          marginTop: u(22, sx),
          marginBottom: u(28, sx),
          width: contentW,
          alignSelf: "center",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: u(25, sx),
        }}
      >
        <Pressable
          onPress={onBack}
          style={[
            figmaStyles.footerBackBtn,
            {
              width: u(118, sx),
              height: u(55, sx),
              borderRadius: u(10, sx),
              borderColor: "rgba(8, 59, 48, 0.17)",
              flexShrink: 0,
            },
          ]}
        >
          <Text style={[figmaStyles.footerBackLabel, { fontSize: u(16, sx), lineHeight: u(23, sx), letterSpacing: u(1, sx), color: C.headerGreen }]}>BACK</Text>
        </Pressable>
        <View style={{ width: contentW - u(25, sx) - u(118, sx), height: u(55, sx), flexShrink: 0 }}>
          <Pressable
            onPress={onSubmit}
            disabled={isLoading}
            style={[figmaStyles.ctaGradient, { width: "100%", height: "100%", borderRadius: u(10, sx), overflow: "hidden", opacity: isLoading ? 0.65 : 1 }]}
          >
            <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
            {isLoading ? (
              <ActivityIndicator color="#fff" style={{ zIndex: 1 }} />
            ) : (
              <Text style={[figmaStyles.ctaLabel, { letterSpacing: u(1, sx), fontSize: u(15, sx), lineHeight: u(23, sx), color: "#ffffff", zIndex: 1, textAlign: "center" }]} numberOfLines={2}>
                SUBMIT FOR REVIEW
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </>
  );
}
