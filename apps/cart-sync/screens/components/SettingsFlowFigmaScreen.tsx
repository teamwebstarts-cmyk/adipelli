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
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';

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
  headerBg: require('../../assets/images/cart/header-bg.png'),
  bodyGradientBg: require('../../assets/images/cart/body-gradient-bg.png'),
  backChevron: require('../../assets/images/cart/back-chevron-figma.png'),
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
  const sx = screenW / FIGMA_SETTINGS_FLOW_W;

  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (1040 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const cardGap = u(16, sx);

  const handleBack = onBack ?? (() => navigation.goBack());

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [handleBack]);

  return (
    <View style={[shellStyles.root, { backgroundColor: SETTINGS_FLOW_COLORS.screenBg }]}>
      <View style={[shellStyles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[shellStyles.headerBlock, { height: headerBlockH }]}>
          <View style={[shellStyles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[shellStyles.headerImageWell, { width: screenW, height: headerImgH }]}>
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: headerImgH }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              shellStyles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[shellStyles.headerInner, { paddingHorizontal: insetX }]}>
              <View style={[shellStyles.headerTopRow, { marginTop: u(8, sx), marginBottom: u(6, sx) }]}>
                <Pressable
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  onPress={handleBack}
                  style={[shellStyles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
                >
                  <Image
                    source={ASSETS.backChevron}
                    style={{ height: backIconH, aspectRatio: 23 / 18 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>
              <Text
                style={[shellStyles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx), marginTop: u(6, sx) }]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {title}
              </Text>
              <Text
                style={[
                  shellStyles.subtitle,
                  {
                    marginTop: u(4, sx),
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    letterSpacing: 0.32,
                  },
                ]}
              >
                {subtitle}
              </Text>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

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
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: SETTINGS_FLOW_COLORS.screenBg },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: -1 },
  headerBlock: { width: '100%', zIndex: 1, overflow: 'hidden', backgroundColor: SETTINGS_FLOW_COLORS.headerGreen },
  headerImageWell: { overflow: 'hidden', backgroundColor: SETTINGS_FLOW_COLORS.headerGreen },
  headerStatusFill: { backgroundColor: '#083b30' },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  backHit: { paddingVertical: 4, paddingRight: 8 },
  heroTitle: { fontFamily: 'Parkinsans_700Bold', color: '#ffffff', textTransform: 'capitalize' },
  subtitle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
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
