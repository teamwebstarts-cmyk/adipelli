import { useCallback } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '@adipeli/shared-types/src/navigation';

import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_COLORS, FIGMA_LAYOUT } from '../../../theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '../../../theme/fonts';

import { PrimaryCta } from '../authFigmaUi';
import {
  PASSWORD_RESET_SUCCESS_ASSETS,
  PASSWORD_RESET_SUCCESS_LAYOUT,
} from '../passwordResetSuccessAssets';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'password-changed-success'>;

const L = PASSWORD_RESET_SUCCESS_LAYOUT;

export default function PasswordResetSuccess() {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const { sx, u } = useFigmaScale();

  const BgTopGradient = PASSWORD_RESET_SUCCESS_ASSETS.bgTopGradient;
  const CardBackground = PASSWORD_RESET_SUCCESS_ASSETS.cardBackground;
  const MascotSuccess = PASSWORD_RESET_SUCCESS_ASSETS.mascotSuccess;

  const handleBack = useCallback(() => {
    navigation.navigate('sign-in');
  }, [navigation]);

  const handleGoToLogin = useCallback(() => {
    navigation.navigate('sign-in');
  }, [navigation]);

  const dividerLeft = (screenW - u(L.divider.width)) / 2;
  const titleLeft = (screenW - u(L.title.width)) / 2;
  const subtitleLeft = (screenW - u(L.subtitle.width)) / 2;
  const buttonLeft = (screenW - u(L.primaryButton.width)) / 2;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <BgTopGradient
        width={screenW}
        height={u(L.topGradientHeight)}
        style={{ position: 'absolute', top: 0, left: 0, zIndex: 0 }}
        pointerEvents="none"
      />

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: u(L.cardBackgroundTop) + insets.top,
          left: 0,
          width: screenW,
          height: u(L.cardBackgroundHeight),
          zIndex: 0,
        }}
      >
        <Image
          source={CardBackground}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      </View>

      <Pressable
        onPress={handleBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={{
          position: 'absolute',
          top: insets.top + u(FIGMA_LAYOUT.backButtonTop),
          left: u(FIGMA_LAYOUT.backButtonLeft),
          width: u(FIGMA_LAYOUT.backButtonSize),
          height: u(FIGMA_LAYOUT.backButtonSize),
          zIndex: 4,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <PASSWORD_RESET_SUCCESS_ASSETS.iconBackBg
          width={u(FIGMA_LAYOUT.backButtonSize)}
          height={u(FIGMA_LAYOUT.backButtonSize)}
          style={{ position: 'absolute' }}
        />
        <PASSWORD_RESET_SUCCESS_ASSETS.iconBackArrow
          width={u(FIGMA_LAYOUT.backArrowWidth)}
          height={u(FIGMA_LAYOUT.backArrowHeight)}
        />
      </Pressable>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: insets.top + u(L.mascot.top),
          left: u(L.mascot.left),
          width: u(L.mascot.width),
          height: u(L.mascot.height),
          zIndex: 1,
        }}
      >
        <MascotSuccess width="100%" height="100%" />
      </View>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: insets.top + u(L.divider.top),
          left: dividerLeft,
          width: u(L.divider.width),
          height: StyleSheet.hairlineWidth,
          backgroundColor: FIGMA_COLORS.border,
          zIndex: 2,
        }}
      />

      <Text
        style={[
          FIGMA_TYPOGRAPHY.passwordSuccessTitle,
          {
            position: 'absolute',
            top: insets.top + u(L.title.top),
            left: titleLeft,
            width: u(L.title.width),
            fontSize: u(L.title.fontSize),
            lineHeight: u(L.title.lineHeight),
            zIndex: 2,
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        Password Changed Successfully
      </Text>

      <Text
        style={[
          FIGMA_TYPOGRAPHY.passwordSuccessSubtitle,
          {
            position: 'absolute',
            top: insets.top + u(L.subtitle.top),
            left: subtitleLeft,
            width: u(L.subtitle.width),
            fontSize: u(L.subtitle.fontSize),
            lineHeight: u(L.subtitle.lineHeight),
            zIndex: 2,
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        Your password has been updated.{'\n'}You can now log in with your new password.
      </Text>

      <View
        style={{
          position: 'absolute',
          top: insets.top + u(L.primaryButton.top),
          left: buttonLeft,
          width: u(L.primaryButton.width),
          zIndex: 2,
        }}
      >
        <PrimaryCta
          sx={sx}
          label="go to login"
          marginTop={0}
          showGlow
          onPress={handleGoToLogin}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: FIGMA_COLORS.screenBg,
  },
});
