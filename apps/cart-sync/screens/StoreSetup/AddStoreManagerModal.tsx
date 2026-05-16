import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FIGMA_ASSETS_SVG,
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from "./storeSetupFigmaTheme";
import PasswordRequirements from "../../components/PasswordRequirements";
import { getPasswordErrorMessage } from "../../utils/passwordValidation";

const FIGMA_W = 428;

const M = {
  sheetBgTop: "#ffffff",
  sheetBgBottom: "#f3fff5",
  overlay: "rgba(0,0,0,0.35)",
  title: "#070606",
  subtitle: "#2a2929",
  label: "#282727",
  asterisk: "#f51414",
  placeholder: "#c7c7c7",
  inputBorder: "#dddddd",
  inputText: "rgba(0,0,0,0.8)",
  green: "#083b30",
  accentIcon: "#ffc508",
  cancelBorder: "rgba(8,59,48,0.17)",
  handle: "#d9d9d9",
};

const ASSETS = {
  ctaBg: require("../../assets/images/store-setup/cta-bg.png"),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function fieldShadow() {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  name: string;
  email: string;
  password: string;
  onChangeName: (text: string) => void;
  onChangeEmail: (text: string) => void;
  onChangePassword: (text: string) => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
};

export default function AddStoreManagerModal({
  visible,
  onRequestClose,
  name,
  email,
  password,
  onChangeName,
  onChangeEmail,
  onChangePassword,
  onSubmit,
  isSubmitting = false,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(u(MODAL_SHEET_MAX_WIDTH_PT, sx), screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2);
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{name?: string; email?: string; password?: string}>({});
  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    if (visible) {
      setPasswordVisible(false);
      setValidationErrors({});
    }
  }, [visible]);

  const handleSubmit = () => {
    const errors: {name?: string; email?: string; password?: string} = {};
    if (!name.trim()) errors.name = "You need to fill the name";
    if (!email.trim()) {
      errors.email = "You need to fill the email address";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Please enter a valid email address";
    }
    if (!password) {
      errors.password = "You need to fill the password";
    } else {
      const passwordValidationError = getPasswordErrorMessage(password);
      if (passwordValidationError) {
        errors.password = passwordValidationError;
      }
    }

    setValidationErrors(errors);

    if (Object.keys(errors).length === 0) {
      onSubmit();
    }
  };

  const handleChangeName = (text: string) => {
    if (validationErrors.name) setValidationErrors((prev) => ({ ...prev, name: undefined }));
    onChangeName(text);
  };

  const handleChangeEmail = (text: string) => {
    if (validationErrors.email) setValidationErrors((prev) => ({ ...prev, email: undefined }));
    onChangeEmail(text);
  };

  const handleChangePassword = (text: string) => {
    if (validationErrors.password) setValidationErrors((prev) => ({ ...prev, password: undefined }));
    onChangePassword(text);
  };

  const scrollFieldIntoView = (offsetY: number) => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, offsetY), animated: true });
    }, Platform.OS === "ios" ? 50 : 120);
  };

  const defaultSheetH = Math.min(screenH * 0.72, Math.max(u(560, sx), screenH * 0.58));
  const sheetMaxH = defaultSheetH;

  const btnGap = u(15, sx);
  const btnW = (contentW - btnGap) / 2;
  const iconBox = u(24, sx);
  const scrollBottomPad = Math.max(insets.bottom, u(12, sx)) + u(8, sx);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onRequestClose} statusBarTranslucent>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onRequestClose} accessibilityLabel="Dismiss add manager" />
        <KeyboardAvoidingView
          style={styles.sheetAvoid}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={0}
          pointerEvents="box-none"
        >
          <View style={styles.sheetOuter}>
            <LinearGradient
              colors={[M.sheetBgBottom, M.sheetBgTop]}
              locations={[0, 0.87]}
              style={[
                styles.sheet,
                {
                  width: sheetW,
                  maxHeight: sheetMaxH,
                  borderTopLeftRadius: u(20, sx),
                  borderTopRightRadius: u(20, sx),
                },
              ]}
            >
              <ScrollView
                ref={scrollRef}
                style={styles.sheetScroll}
                contentContainerStyle={{
                  paddingHorizontal: insetX,
                  paddingBottom: scrollBottomPad,
                }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                nestedScrollEnabled={Platform.OS === "android"}
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
                  <View style={[styles.handleBar, { width: u(52, sx), height: u(3.5, sx), borderRadius: u(100, sx) }]} />
                </View>

                <Text
                  style={[styles.heroTitle, { marginTop: u(18, sx), fontSize: u(22, sx), lineHeight: u(33, sx) }]}
                  {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
                >
                  Add Manager
                </Text>

                <Text style={[styles.subtitle, { marginTop: u(6, sx), fontSize: u(15, sx), lineHeight: u(20, sx) }]}>
                  Smart Team Management Access
                </Text>

                <View style={{ paddingTop: u(20, sx) }}>
                  <Label sx={sx} style={validationErrors.name ? { color: M.asterisk } : undefined}>
                    Full Name<Text style={styles.asterisk}>*</Text>
                  </Label>
                  <View
                    style={[
                      styles.inputRow,
                      { width: contentW, height: u(55, sx), marginTop: u(8, sx), borderRadius: u(10, sx), paddingHorizontal: u(14, sx) },
                      validationErrors.name ? { borderColor: M.asterisk } : {},
                      fieldShadow(),
                    ]}
                  >
                    <FIGMA_ASSETS_SVG.PersonIcon width={iconBox} height={iconBox} />
                    <TextInput
                      value={name}
                      onChangeText={handleChangeName}
                      placeholder="enter name"
                      placeholderTextColor={M.placeholder}
                      autoCapitalize="words"
                      onFocus={() => scrollFieldIntoView(0)}
                      style={[
                        styles.input,
                        { marginLeft: u(12, sx), fontSize: u(16, sx), paddingVertical: Platform.OS === "ios" ? u(14, sx) : u(10, sx) },
                      ]}
                      {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
                    />
                  </View>
                  {validationErrors.name && (
                    <Text style={{ color: M.asterisk, fontSize: u(12, sx), marginTop: u(6, sx), fontFamily: "Inter_400Regular" }}>
                      {validationErrors.name}
                    </Text>
                  )}

                  <Label sx={sx} style={[{ marginTop: u(22, sx) }, validationErrors.email ? { color: M.asterisk } : undefined]}>
                    Email Address<Text style={styles.asterisk}>*</Text>
                  </Label>
                  <View
                    style={[
                      styles.inputRow,
                      { width: contentW, height: u(55, sx), marginTop: u(8, sx), borderRadius: u(10, sx), paddingHorizontal: u(14, sx) },
                      validationErrors.email ? { borderColor: M.asterisk } : {},
                      fieldShadow(),
                    ]}
                  >
                    <FIGMA_ASSETS_SVG.GmailIcon width={iconBox} height={iconBox} />
                    <TextInput
                      value={email}
                      onChangeText={handleChangeEmail}
                      placeholder="email"
                      placeholderTextColor={M.placeholder}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      onFocus={() => scrollFieldIntoView(u(72, sx))}
                      style={[
                        styles.input,
                        {
                          marginLeft: u(12, sx),
                          fontSize: u(16, sx),
                          color: M.inputText,
                          paddingVertical: Platform.OS === "ios" ? u(14, sx) : u(10, sx),
                          textTransform: "lowercase",
                        },
                      ]}
                      {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
                    />
                  </View>
                  {validationErrors.email && (
                    <Text style={{ color: M.asterisk, fontSize: u(12, sx), marginTop: u(6, sx), fontFamily: "Inter_400Regular" }}>
                      {validationErrors.email}
                    </Text>
                  )}

                  <Label sx={sx} style={[{ marginTop: u(22, sx) }, validationErrors.password ? { color: M.asterisk } : undefined]}>
                    Password<Text style={styles.asterisk}>*</Text>
                  </Label>
                  <View
                    style={[
                      styles.inputRow,
                      { width: contentW, height: u(55, sx), marginTop: u(8, sx), borderRadius: u(10, sx), paddingHorizontal: u(14, sx) },
                      validationErrors.password ? { borderColor: M.asterisk } : {},
                      fieldShadow(),
                    ]}
                  >
                    <FIGMA_ASSETS_SVG.PasswordLockIcon width={iconBox} height={iconBox} />
                    <TextInput
                      value={password}
                      onChangeText={handleChangePassword}
                      placeholder="enter password"
                      placeholderTextColor={M.placeholder}
                      secureTextEntry={!passwordVisible}
                      onFocus={() => scrollFieldIntoView(u(148, sx))}
                      style={[
                        styles.input,
                        { marginLeft: u(12, sx), fontSize: u(16, sx), paddingVertical: Platform.OS === "ios" ? u(14, sx) : u(10, sx) },
                      ]}
                      {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
                      hitSlop={10}
                      onPress={() => setPasswordVisible((v) => !v)}
                      style={{ padding: u(4, sx) }}
                    >
                      <FIGMA_ASSETS_SVG.EyeIcon
                        width={iconBox}
                        height={iconBox}
                        opacity={passwordVisible ? 1 : 0.4}
                      />
                    </Pressable>
                  </View>
                  <PasswordRequirements
                    password={password}
                    errorMessage={
                      validationErrors.password &&
                      validationErrors.password !== "You need to fill the password"
                        ? validationErrors.password
                        : undefined
                    }
                    fontSize={u(12, sx)}
                    marginTop={u(8, sx)}
                  />
                  {validationErrors.password === "You need to fill the password" ? (
                    <Text style={{ color: M.asterisk, fontSize: u(12, sx), marginTop: u(6, sx), fontFamily: "Inter_400Regular" }}>
                      {validationErrors.password}
                    </Text>
                  ) : null}
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    width: contentW,
                    alignSelf: "center",
                    justifyContent: "space-between",
                    marginTop: u(24, sx),
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancel"
                    onPress={onRequestClose}
                    disabled={isSubmitting}
                    style={[
                      styles.cancelBtn,
                      { width: btnW, height: u(55, sx), borderRadius: u(10, sx), borderColor: M.cancelBorder, opacity: isSubmitting ? 0.6 : 1 },
                    ]}
                  >
                    <Text style={[styles.cancelLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>CANCEL</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add manager"
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                    style={[
                      styles.primaryShell,
                      { width: btnW, height: u(55, sx), borderRadius: u(10, sx), overflow: "hidden", opacity: isSubmitting ? 0.65 : 1 },
                    ]}
                  >
                    <Image source={ASSETS.ctaBg} style={StyleSheet.absoluteFillObject} resizeMode="stretch" accessibilityIgnoresInvertColors />
                    {isSubmitting ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={[styles.primaryLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>ADD MANAGER</Text>
                    )}
                  </Pressable>
                </View>
              </ScrollView>
            </LinearGradient>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function Label({ sx, style, children }: { sx: number; style?: object; children: React.ReactNode }) {
  return (
    <Text
      style={[styles.fieldLabel, { fontSize: u(16, sx), letterSpacing: u(0.16, sx) }, style]}
      {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: M.overlay },
  sheetAvoid: { width: "100%", justifyContent: "flex-end" },
  sheetOuter: { alignItems: "center", zIndex: 1, elevation: 10 },
  sheet: { overflow: "hidden" },
  sheetScroll: { flexGrow: 0 },
  handleWrap: { alignItems: "center", alignSelf: "stretch" },
  handleBar: { backgroundColor: M.handle, alignSelf: "center" },
  heroTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: M.title,
    textAlign: "center",
    alignSelf: "stretch",
    textTransform: "capitalize",
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    color: M.subtitle,
    textAlign: "center",
    alignSelf: "stretch",
  },
  fieldLabel: { fontFamily: "Parkinsans_400Regular", color: M.label, alignSelf: "flex-start" },
  asterisk: { color: M.asterisk, fontFamily: "Parkinsans_400Regular" },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: M.inputBorder,
  },
  input: { flex: 1, fontFamily: "Parkinsans_400Regular", color: M.inputText },
  cancelBtn: { borderWidth: 1, backgroundColor: "#ffffff", justifyContent: "center", alignItems: "center" },
  cancelLabel: {
    fontFamily: "Parkinsans_500Medium",
    color: M.green,
    lineHeight: 23,
    textTransform: "uppercase",
  },
  primaryShell: { justifyContent: "center", alignItems: "center" },
  primaryLabel: {
    fontFamily: "Parkinsans_500Medium",
    color: "#ffffff",
    lineHeight: 23,
    textTransform: "uppercase",
  },
});
