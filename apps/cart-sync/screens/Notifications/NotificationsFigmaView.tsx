import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import { bottomNavContentInset } from '../constants/bottomNav';

const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  muted: '#9f9e9e',
  screenBg: '#ffffff',
};

const ASSETS = {
  headerBg: require('../../assets/images/cart/header-bg.png'),
  bodyGradientBg: require('../../assets/images/cart/body-gradient-bg.png'),
  backChevronFigma: require('../../assets/images/cart/back-chevron-figma.png'),
};

export type NotificationAccent = 'alert' | 'pending' | 'success';

export type NotificationFigmaItem = {
  id: string;
  accent: NotificationAccent;
  title: string;
  body: string;
  timeLabel: string;
  tall?: boolean;
  read?: boolean;
};

export function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function accentTokens(accent: NotificationAccent) {
  switch (accent) {
    case 'alert':
      return {
        border: 'rgba(245, 20, 20, 0.23)',
        bar: '#f51414',
        dot: '#f51414',
      };
    case 'pending':
      return {
        border: 'rgba(255, 197, 8, 0.33)',
        bar: '#ffc508',
        dot: '#ffc508',
      };
    case 'success':
    default:
      return {
        border: 'rgba(4, 193, 41, 0.33)',
        bar: '#04c129',
        dot: '#04c129',
      };
  }
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

type ShellProps = {
  onBack: () => void;
  children: React.ReactNode;
  scrollProps?: React.ComponentProps<typeof ScrollView>;
};

export function NotificationsFigmaShell({ onBack, children, scrollProps }: ShellProps) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const bodyGradH = screenW * (1040 / 428);
  const backIconH = u(15, sx);
  const cardGap = u(16, sx);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH }]}>
          <Image
            source={ASSETS.headerBg}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: screenW,
              height: headerBlockH,
            }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
              <View style={[styles.headerTopRow, { marginTop: u(8, sx), marginBottom: u(6, sx) }]}>
                <Pressable
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  onPress={onBack}
                  style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
                >
                  <Image
                    source={ASSETS.backChevronFigma}
                    style={{
                      height: backIconH,
                      aspectRatio: 23 / 18,
                    }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>
              <Text
                style={[
                  styles.heroTitle,
                  {
                    fontSize: u(24, sx),
                    lineHeight: u(33, sx),
                    marginTop: u(6, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Notification
              </Text>
              <Text
                style={[
                  styles.subtitleNeue,
                  {
                    marginTop: u(4, sx),
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    letterSpacing: 0.32,
                    maxWidth: u(320, sx),
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Stay Update with alerts
              </Text>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: cardGap,
            paddingBottom: u(28, sx) + bottomNavContentInset(sx, insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
        {...scrollProps}
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ width: screenW, zIndex: 1 }}>{children}</View>
      </ScrollView>
    </View>
  );
}

type CardProps = {
  item: NotificationFigmaItem;
  sx: number;
  contentW: number;
  contentInsetX: number;
  marginTop: number;
  onPress?: () => void;
};

export function NotificationFigmaCard({
  item,
  sx,
  contentW,
  contentInsetX,
  marginTop,
  onPress,
}: CardProps) {
  const t = accentTokens(item.accent);
  const cardMinH = item.tall ? u(114.348, sx) : u(106.569, sx);
  const padX = u(16, sx);
  const padY = u(14, sx);

  return (
    <Pressable
      onPress={onPress}
      style={[
        {
          width: contentW,
          marginLeft: contentInsetX,
          marginTop,
          minHeight: cardMinH,
          borderRadius: u(10, sx),
          borderWidth: 1,
          borderColor: t.border,
          backgroundColor: '#ffffff',
          overflow: 'hidden',
          opacity: item.read ? 0.82 : 1,
        },
        cardShadow(),
      ]}
    >
      <View style={{ paddingLeft: padX, paddingRight: u(14, sx), paddingVertical: padY, minHeight: cardMinH }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={{
              width: u(6, sx),
              height: u(6, sx),
              borderRadius: u(3, sx),
              backgroundColor: t.dot,
              marginRight: u(8, sx),
            }}
          />
          <Text
            style={{
              fontFamily: 'Parkinsans_500Medium',
              fontSize: u(14, sx),
              lineHeight: u(18, sx),
              color: C.primaryText,
              flex: 1,
            }}
            numberOfLines={2}
          >
            {item.title}
          </Text>
        </View>
        <Text
          style={{
            marginTop: u(6, sx),
            marginLeft: u(14, sx),
            fontFamily: 'Parkinsans_400Regular',
            fontSize: u(12, sx),
            lineHeight: u(20, sx),
            color: C.muted,
          }}
        >
          {item.body}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'flex-end',
            marginTop: u(8, sx),
          }}
        >
          <Text
            style={{
              fontFamily: 'Parkinsans_400Regular',
              fontSize: u(10, sx),
              lineHeight: u(20, sx),
              color: C.muted,
              textTransform: 'capitalize',
            }}
          >
            {item.timeLabel}
          </Text>
          <View
            style={{
              width: u(3, sx),
              height: u(3, sx),
              borderRadius: u(1.5, sx),
              backgroundColor: C.muted,
              marginLeft: u(6, sx),
            }}
          />
        </View>
      </View>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: 0,
          top: '50%',
          marginTop: -u(30, sx),
          width: u(3, sx),
          height: u(60, sx),
          backgroundColor: t.bar,
          borderTopRightRadius: u(10, sx),
          borderBottomRightRadius: u(10, sx),
        }}
      />
    </Pressable>
  );
}

export function NotificationFigmaSkeleton({ sx, screenW }: { sx: number; screenW: number }) {
  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  return (
    <>
      {[0, 1, 2, 3, 4].map((index) => (
        <View
          key={index}
          style={{
            width: contentW,
            marginLeft: contentInsetX,
            marginTop: index === 0 ? 0 : u(11, sx),
            minHeight: u(106.569, sx),
            borderRadius: u(10, sx),
            borderWidth: 1,
            borderColor: 'rgba(233, 233, 233, 0.9)',
            backgroundColor: '#f5f5f5',
          }}
        />
      ))}
    </>
  );
}

export function NotificationFigmaEmpty({ sx }: { sx: number }) {
  return (
    <View style={{ alignItems: 'center', paddingHorizontal: u(32, sx), paddingTop: u(48, sx) }}>
      <Text
        style={{
          fontFamily: 'Parkinsans_600SemiBold',
          fontSize: u(18, sx),
          color: C.primaryText,
          marginBottom: u(8, sx),
        }}
      >
        All Clear!
      </Text>
      <Text
        style={{
          fontFamily: 'Parkinsans_400Regular',
          fontSize: u(14, sx),
          lineHeight: u(22, sx),
          color: C.muted,
          textAlign: 'center',
        }}
      >
        You&apos;re all caught up! We&apos;ll notify you of important updates.
      </Text>
    </View>
  );
}

export function useNotificationsFigmaLayout() {
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;
  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  return { screenW, sx, contentW, contentInsetX };
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: 'transparent',
  },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerBlock: {
    width: '100%',
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerImageWell: {
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: '#083b30',
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: {
    width: '100%',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  backHit: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  subtitleNeue: {
    fontFamily: 'Inter_400Regular',
    color: '#ffffff',
  },
  homeBarWrap: {
    alignItems: 'center',
    width: '100%',
  },
  homeBar: {
    backgroundColor: '#ffffff',
    opacity: 0.95,
  },
});
