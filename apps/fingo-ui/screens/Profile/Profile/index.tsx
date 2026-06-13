import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CommonActions, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ProfileStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import {
  SETTINGS_GENERAL_ITEMS,
  SETTINGS_LAYOUT,
  SETTINGS_QUICK_ACTIONS,
  SETTINGS_SESSION_ITEMS,
  type SettingsMenuItem,
} from '../settingsScreenAssets';
import {
  SettingsBackButton,
  SettingsDivider,
  SettingsMenuRow,
  SettingsProfileCard,
  SettingsQuickActionCard,
  SettingsSectionLabel,
} from '../settingsFigmaUi';
import {
  ProfileAccountSheets,
  type ProfileAccountSheetMode,
} from '../profileAccountFigmaUi';

type ProfileNav = NativeStackNavigationProp<ProfileStackParamList, 'Profile'>;

export default function ProfileScreen() {
  const navigation = useNavigation<ProfileNav>();
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = SETTINGS_LAYOUT;
  const [accountSheet, setAccountSheet] = useState<ProfileAccountSheetMode>(null);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleMenuPress = useCallback(
    (item: SettingsMenuItem) => {
      if (item.id === 'logout') {
        setAccountSheet('logout');
        return;
      }
      if (item.id === 'delete') {
        setAccountSheet('deleteAccount');
        return;
      }
      if (item.route) {
        navigation.navigate(item.route);
      }
    },
    [navigation],
  );

  const handleConfirmLogout = useCallback(() => {
    const root = navigation.getParent()?.getParent();
    root?.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'Auth' }],
      }),
    );
  }, [navigation]);

  const handleConfirmDeleteAccount = useCallback(() => {
    Alert.alert(
      'Delete Account',
      'This action is not available in the preview build.',
    );
  }, []);

  const handleQuickActionPress = useCallback(
    (actionId: (typeof SETTINGS_QUICK_ACTIONS)[number]['id']) => {
      if (actionId === 'favorites') {
        navigation.navigate('MyFavourites');
      }
      if (actionId === 'invite') {
        navigation.navigate('Referral');
      }
      if (actionId === 'wallet') {
        navigation.navigate('MyWallet');
      }
    },
    [navigation],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        content: {
          flex: 1,
          paddingHorizontal: u(layout.contentPadX),
        },
        headerBlock: {
          paddingTop: insets.top + u(16),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginBottom: u(6),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginBottom: u(24),
        },
        quickRow: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          width: u(layout.contentWidth),
          alignSelf: 'center',
          marginBottom: u(4),
        },
        scrollContent: {
          paddingBottom: insets.bottom + u(100),
          paddingTop: u(2),
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View style={styles.content}>
          <View style={styles.headerBlock}>
            {navigation.canGoBack() ? (
              <SettingsBackButton u={u} onPress={handleBack} />
            ) : null}
            <Text
              style={[
                styles.title,
                navigation.canGoBack()
                  ? { marginTop: u(layout.titleGapAfterBackButton) }
                  : { marginTop: 0 },
              ]}
            >
              Settings
            </Text>
            <Text style={styles.subtitle}>Manage your account details</Text>
          </View>

          <SettingsProfileCard u={u} onPress={() => setAccountSheet('account')} />

          <View style={styles.quickRow}>
            {SETTINGS_QUICK_ACTIONS.map((action) => (
              <SettingsQuickActionCard
                key={action.id}
                u={u}
                actionId={action.id}
                label={action.label}
                onPress={() => handleQuickActionPress(action.id)}
              />
            ))}
          </View>

          <SettingsDivider u={u} />

          <SettingsSectionLabel u={u} title="General" />
          {SETTINGS_GENERAL_ITEMS.map((item) => (
            <SettingsMenuRow
              key={item.id}
              u={u}
              item={item}
              onPress={() => handleMenuPress(item)}
            />
          ))}

          <SettingsSectionLabel u={u} title="session & data" />

          {SETTINGS_SESSION_ITEMS.map((item) => (
            <SettingsMenuRow
              key={item.id}
              u={u}
              item={item}
              onPress={() => handleMenuPress(item)}
            />
          ))}
        </View>
      </ScrollView>

      <ProfileAccountSheets
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        mode={accountSheet}
        onClose={() => setAccountSheet(null)}
        onOpenChangeEmail={() => setAccountSheet('changeEmail')}
        onOpenChangePassword={() => setAccountSheet('changePassword')}
        onOpenVerifyOtp={() => setAccountSheet('verifyOtp')}
        onConfirmLogout={handleConfirmLogout}
        onConfirmDeleteAccount={handleConfirmDeleteAccount}
      />
    </View>
  );
}
