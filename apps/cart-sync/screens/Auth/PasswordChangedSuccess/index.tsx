import React, { useCallback, useEffect } from "react";
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { AUTH_ASSETS } from "../authAssets";

const FIGMA_W = 428;
/** Figma 101:956 success artboard height. */
const FIGMA_PW_H = 926;

type NavProp = NativeStackNavigationProp<RootStackParamList>;

function figmaX(x: number, screenW: number) {
  return (x / FIGMA_W) * screenW;
}

function figmaY(y: number, screenH: number) {
  return (y / FIGMA_PW_H) * screenH;
}

function fontPt(pt: number, screenW: number) {
  return (pt / FIGMA_W) * screenW;
}

/**
 * Figma 101:956 password reset success — full-screen green with raster checkmark + GO TO LOGIN.
 */
export default function PasswordChangedSuccess() {
  const navigation = useNavigation<NavProp>();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const goToLogin = useCallback(() => {
    navigation.reset({
      index: 0,
      routes: [{ name: "sign-in" }],
    });
  }, [navigation]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goToLogin();
      return true;
    });
    return () => sub.remove();
  }, [goToLogin]);

  const btnW = figmaX(385, screenW);
  const btnH = figmaY(55, screenH);
  const footerBottomPad = figmaY(71.555, screenH);
  const shadowTopRel = figmaY(838.9451293995312 - 799.4451293945312, screenH);
  const ellipseBaseW = figmaX(183.14605712890625, screenW);
  const ellipseBaseH = figmaY(229.2359619140625, screenH);
  const ellipseScale = 2.88;

  return (
    <View style={[styles.root, { width: screenW, height: screenH }]}>
      <StatusBar barStyle="light-content" backgroundColor="#083b30" />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: "#083b30" }]} />

      <View
        style={{
          position: "absolute",
          left: figmaX(295.427001953125, screenW),
          top: figmaY(-12.157302856445312, screenH),
          width: ellipseBaseW,
          height: ellipseBaseH,
          overflow: "visible",
        }}
        pointerEvents="none"
      >
        <Image
          source={AUTH_ASSETS.resetSuccessEllipseTr}
          style={{
            width: ellipseBaseW,
            height: ellipseBaseH,
            transform: [{ scale: ellipseScale }],
          }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>
      <View
        style={{
          position: "absolute",
          left: figmaX(288.37335205078125, screenW),
          top: figmaY(773.1053466796875, screenH),
          width: ellipseBaseW,
          height: ellipseBaseH,
          overflow: "visible",
        }}
        pointerEvents="none"
      >
        <Image
          source={AUTH_ASSETS.resetSuccessEllipseBr}
          style={{
            width: ellipseBaseW,
            height: ellipseBaseH,
            transform: [{ scale: ellipseScale }],
          }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>

      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: screenW,
          height: figmaY(400.8020324707031, screenH),
          opacity: 0.3,
        }}
        pointerEvents="none"
      >
        <Image
          source={AUTH_ASSETS.resetSuccessMaskTop}
          style={{ width: screenW, height: "100%" }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      </View>

      <Pressable
        hitSlop={14}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={goToLogin}
        style={{
          position: "absolute",
          left: figmaX(26.71875, screenW),
          top: Math.max(figmaY(77, screenH), insets.top + 8),
          width: figmaX(32, screenW),
          height: figmaY(26, screenH),
          justifyContent: "center",
          alignItems: "center",
          zIndex: 20,
        }}
      >
        <Image
          source={AUTH_ASSETS.resetSuccessBackVector}
          style={{
            width: figmaX(20, screenW),
            height: figmaY(15, screenH),
            transform: [{ rotate: "90deg" }, { scaleY: -1 }],
          }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </Pressable>

      <Image
        source={AUTH_ASSETS.resetSuccessCheckmark}
        style={{
          position: "absolute",
          left: figmaX(147.9208984375, screenW),
          top: figmaY(325.0957336425781, screenH),
          width: figmaX(132.407470703125, screenW),
          height: figmaX(132.407470703125, screenW),
        }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        accessibilityLabel="Success"
      />

      <Text
        style={[
          styles.title,
          {
            left: (screenW - figmaX(319, screenW)) / 2,
            top: figmaY(457.5032043457031, screenH),
            width: figmaX(319, screenW),
            fontSize: fontPt(24, screenW),
            lineHeight: fontPt(29, screenW),
          },
        ]}
        {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
      >
        Password Changed Successfully
      </Text>

      <Text
        style={[
          styles.body,
          {
            left: (screenW - figmaX(309.9638671875, screenW)) / 2,
            top: figmaY(524.0213012695312, screenH),
            width: figmaX(309.9638671875, screenW),
            fontSize: fontPt(15, screenW),
            lineHeight: fontPt(20, screenW),
          },
        ]}
        {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
      >
        Your password has been updated. You can now log in with your new password.
      </Text>

      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: insets.bottom + footerBottomPad,
          alignItems: "center",
        }}
        pointerEvents="box-none"
      >
        <View style={{ width: btnW, height: btnH }} pointerEvents="box-none">
          <View
            pointerEvents="none"
            style={[
              styles.groundShadow,
              {
                position: "absolute",
                width: figmaX(335.28955078125, screenW),
                height: figmaY(14.5, screenH),
                borderRadius: figmaX(12, screenW),
                left: (btnW - figmaX(335.28955078125, screenW)) / 2 + figmaX(1.23, screenW),
                top: shadowTopRel,
              },
            ]}
          />
          <Pressable
            onPress={goToLogin}
            style={{
              position: "absolute",
              top: 0,
              width: btnW,
              height: btnH,
              borderRadius: figmaX(10, screenW),
              backgroundColor: "#ffffff",
              alignItems: "center",
              justifyContent: "center",
            }}
            accessibilityRole="button"
            accessibilityLabel="Go to login"
          >
            <Text
              style={{
                fontFamily: "Parkinsans_500Medium",
                fontSize: fontPt(16, screenW),
                letterSpacing: 1,
                color: "#070606",
                textTransform: "uppercase",
                lineHeight: fontPt(23, screenW),
              }}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              GO TO LOGIN
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#083b30",
  },
  title: {
    position: "absolute",
    fontFamily: "Parkinsans_700Bold",
    color: "#ffffff",
    textAlign: "center",
    textTransform: "capitalize",
  },
  body: {
    position: "absolute",
    fontFamily: "Parkinsans_500Medium",
    color: "#ffffff",
    textAlign: "center",
  },
  groundShadow: {
    backgroundColor: "rgba(8,59,48,0.4)",
    shadowColor: "#06261f",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.55,
    shadowRadius: 8,
    elevation: 0,
  },
});
