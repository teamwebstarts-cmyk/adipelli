import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bottomNavContentInset } from '../constants/bottomNav';
import { AppScreenHeader, useAppScreenHeaderMetrics } from './AppScreenHeader';

/** Shared 428pt Figma shell for Help Center, Contact Support, Privacy, Terms. */
export const FIGMA_SETTINGS_FLOW_W = 428;

export const SETTINGS_FLOW_COLORS = {
  headerGreen: '#083b30',
  titleText: '#011410',
  bodyMuted: '#838383',
  sectionKicker: '#7c7c7c',
  cardBorder: '#dddddd',
  titleStripBg: '#f0f0f0',
  screenBg: '#ffffff',
  linkGreen: '#083b30',
};

const ASSETS = {
  bodyGradientBg: require('../../assets/images/cart/body-gradient-bg.png'),
};

export function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

export function contentCardShadow(sx: number) {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: u(15, sx), height: u(20, sx) },
    shadowOpacity: 0.62,
    shadowRadius: u(45, sx),
    elevation: 6,
  };
}

type ShellProps = {
  title: string;
  subtitle: string;
  sectionKicker: string;
  onBack?: () => void;
  children: React.ReactNode;
};

export function SettingsFlowFigmaScreen({
  title,
  subtitle,
  sectionKicker,
  onBack,
  children,
}: ShellProps) {
  const navigation = useNavigation();
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { sx, insetX } = useAppScreenHeaderMetrics(screenW, insets.top);

  const bodyGradH = screenW * (1040 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const cardGap = u(16, sx);

  const handleBack = onBack ?? (() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      (navigation as any).navigate('AppTabs', { screen: 'profile' });
    }
  });

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [handleBack]);

  return (
    <View style={[shellStyles.root, { backgroundColor: SETTINGS_FLOW_COLORS.screenBg }]}>
      <AppScreenHeader title={title} subtitle={subtitle} onBack={handleBack} />

      <ScrollView
        style={shellStyles.scroll}
        contentContainerStyle={[
          shellStyles.scrollContent,
          {
            paddingTop: cardGap,
            paddingBottom: navInset + u(28, sx),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[shellStyles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ width: screenW, paddingHorizontal: insetX }}>
          <Text
            style={[
              shellStyles.sectionKicker,
              {
                fontSize: u(14, sx),
                lineHeight: u(20, sx),
                marginBottom: u(10, sx),
                alignSelf: 'flex-start',
              },
            ]}
          >
            {sectionKicker}
          </Text>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

type CardProps = {
  sx: number;
  contentW: number;
  title: string;
  style?: object;
  children: React.ReactNode;
};

export function SettingsFlowContentCard({ sx, contentW, title, style, children }: CardProps) {
  const radius = u(10, sx);
  return (
    <View
      style={[
        {
          width: contentW,
          alignSelf: 'center',
          borderRadius: radius,
          borderWidth: 1,
          borderColor: SETTINGS_FLOW_COLORS.cardBorder,
          backgroundColor: '#ffffff',
          overflow: 'hidden',
        },
        contentCardShadow(sx),
        style,
      ]}
    >
      <View
        style={{
          backgroundColor: SETTINGS_FLOW_COLORS.titleStripBg,
          paddingVertical: u(15, sx),
          paddingHorizontal: u(14, sx),
        }}
      >
        <Text
          style={[
            shellStyles.cardTitle,
            { fontSize: u(12, sx), lineHeight: u(17, sx) },
          ]}
        >
          {title}
        </Text>
      </View>
      <View style={{ paddingHorizontal: u(14, sx), paddingTop: u(12, sx), paddingBottom: u(14, sx) }}>
        {children}
      </View>
    </View>
  );
}

type BodyProps = {
  sx: number;
  body: string | string[];
};

export function SettingsFlowBodyText({ sx, body }: BodyProps) {
  if (typeof body === 'string') {
    return (
      <>
        {body.split('\n\n').map((para, i) => (
          <Text
            key={i}
            style={[
              shellStyles.bodyText,
              {
                fontSize: u(12, sx),
                lineHeight: u(17, sx),
                marginTop: i > 0 ? u(8, sx) : 0,
              },
            ]}
          >
            {para}
          </Text>
        ))}
      </>
    );
  }

  return (
    <>
      {body.map((line, index) => {
        const isIntro =
          index === 0 &&
          (line.endsWith(':') || (line.endsWith('.') && line.length > 60) || line.startsWith('Last Updated'));
        const displayLine = line.match(/^[•\-]\s*/) ? line : isIntro ? line : `• ${line}`;
        return (
          <Text
            key={index}
            style={[
              shellStyles.bodyText,
              {
                fontSize: u(12, sx),
                lineHeight: u(17, sx),
                marginTop: index > 0 ? u(4, sx) : 0,
              },
            ]}
          >
            {displayLine}
          </Text>
        );
      })}
    </>
  );
}

type LinkProps = {
  sx: number;
  label: string;
  onPress: () => void;
  style?: object;
};

export function SettingsFlowLink({ sx, label, onPress, style }: LinkProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={style}>
      <Text
        style={[
          shellStyles.linkText,
          {
            fontSize: u(12, sx),
            lineHeight: u(17, sx),
            marginTop: u(8, sx),
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function useSettingsFlowLayout() {
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_SETTINGS_FLOW_W;
  const contentW = u(385, sx);
  const cardGap = u(16, sx);
  return { sx, contentW, cardGap, screenW };
}

const shellStyles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: -1 },
  sectionKicker: {
    fontFamily: 'Parkinsans_400Regular',
    color: SETTINGS_FLOW_COLORS.sectionKicker,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textAlign: 'left',
  },
  cardTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: SETTINGS_FLOW_COLORS.titleText,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  bodyText: {
    fontFamily: 'Parkinsans_400Regular',
    color: SETTINGS_FLOW_COLORS.bodyMuted,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  linkText: {
    fontFamily: 'Parkinsans_500Medium',
    color: SETTINGS_FLOW_COLORS.linkGreen,
    textDecorationLine: 'underline',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
});
