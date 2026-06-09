import React, { useCallback, useMemo } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';

import {
  NOTIFICATIONS_LAYOUT,
  NOTIFICATIONS_MOCK,
} from './notificationsScreenAssets';
import { NotificationDivider, NotificationRow } from './notificationsFigmaUi';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'Notifications'>;

export default function NotificationsScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = NOTIFICATIONS_LAYOUT;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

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
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginTop: u(layout.subtitleMarginTop),
          marginBottom: u(layout.subtitleMarginBottom),
        },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(32),
        },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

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
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View style={styles.headerBlock}>
          <View style={{ marginBottom: u(20) }}>
            <SettingsBackButton u={u} onPress={handleBack} />
          </View>
          <Text style={styles.title}>Notifications</Text>
          <Text style={styles.subtitle}>Alerts & milestone updates</Text>
        </View>

        {NOTIFICATIONS_MOCK.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: u(350), paddingBottom: u(60) }}>
            <FyngoEmptyState
              u={u}
              title="No Notifications"
              description="You don't have any notifications yet."
            />
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            {NOTIFICATIONS_MOCK.map((item, index) => (
              <View key={item.id}>
                <NotificationRow u={u} item={item} />
                {index < NOTIFICATIONS_MOCK.length - 1 ? (
                  <NotificationDivider u={u} screenWidth={screenWidth} />
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
