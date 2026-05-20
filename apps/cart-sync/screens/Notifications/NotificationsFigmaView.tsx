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
import { LinearGradient } from 'expo-linear-gradient';
import { Bell } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import { Skeleton } from '../../components/SkeletonLoader';
import { FigmaListEmptyState } from '../../components/FigmaListEmptyState';
import FigmaBottomSheetModal from '../../components/FigmaBottomSheetModal';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  NOTIFICATION_ROW_DIVIDER_COLOR,
  NOTIFICATION_ROW_H_PAD_PT,
  NOTIFICATION_ROW_ICON_PT,
  NOTIFICATION_ROW_REVIEW_BG,
  NOTIFICATION_ROW_V_PAD_PT,
  notificationU,
} from './notificationsShared';
import { NotificationTypeIcon, type NotificationIconKind } from './notificationSvgAssets';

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
  iconKind: NotificationIconKind;
  title: string;
  body: string;
  timeLabel: string;
  tall?: boolean;
  read?: boolean;
  showTitleDot?: boolean;
  reviewTint?: boolean;
};

export function u(n: number, scale: number) {
  return notificationU(n, scale);
}

export function accentTokens(accent: NotificationAccent) {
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

type ShellProps = {
  onBack?: () => void;
  showBackButton?: boolean;
  children: React.ReactNode;
  scrollProps?: React.ComponentProps<typeof ScrollView>;
};

export function NotificationsFigmaShell({ onBack, showBackButton = true, children, scrollProps }: ShellProps) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  useEffect(() => {
    if (!onBack) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const insetX = u(22.03, sx);
  const heroH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const accentH = u(3, sx);
  const stickyUnderlayH = insets.top + heroH + accentH;
  const scrollLeadAfterChrome = u(16, sx);
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const bodyGradH = screenW * (1040 / 428);
  const backIconH = u(15, sx);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={{ height: insets.top + heroH }}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: heroH }]}>
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: heroH }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(8,59,48,0.22)', 'rgba(8,59,48,0)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: insets.top,
              height: Math.max(0, heroH - insets.top * 0.3),
              zIndex: 1,
            }}
          />

          <View
            pointerEvents="box-none"
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
          >
            <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
              {showBackButton && onBack ? (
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
                      style={{ height: backIconH, aspectRatio: 23 / 18 }}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                    />
                  </Pressable>
                </View>
              ) : (
                <View style={{ height: u(8, sx) }} />
              )}
              <Text
                style={[
                  styles.heroTitle,
                  {
                    fontSize: u(24, sx),
                    lineHeight: u(33, sx),
                    marginTop: showBackButton && onBack ? u(6, sx) : u(8, sx),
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
        style={[styles.scroll, { width: screenW }]}
        contentContainerStyle={{
          width: screenW,
          flexGrow: 1,
          paddingTop: stickyUnderlayH + scrollLeadAfterChrome,
          paddingBottom: u(28, sx) + bottomNavContentInset(sx, insets.bottom),
        }}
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
  onPress?: () => void;
  showDivider?: boolean;
};

export function NotificationFigmaCard({ item, sx, onPress, showDivider = true }: CardProps) {
  const t = accentTokens(item.accent);
  const padX = u(NOTIFICATION_ROW_H_PAD_PT, sx);
  const padY = u(NOTIFICATION_ROW_V_PAD_PT, sx);
  const iconSize = u(NOTIFICATION_ROW_ICON_PT, sx);
  const showDot = Boolean(item.showTitleDot);

  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: item.reviewTint ? NOTIFICATION_ROW_REVIEW_BG : '#ffffff',
        opacity: item.read ? 0.86 : 1,
        borderBottomWidth: showDivider ? StyleSheet.hairlineWidth : 0,
        borderBottomColor: NOTIFICATION_ROW_DIVIDER_COLOR,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          paddingHorizontal: padX,
          paddingVertical: padY,
        }}
      >
        <NotificationTypeIcon kind={item.iconKind} size={iconSize} />

        <View style={{ flex: 1, marginLeft: u(12, sx), minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {showDot ? (
              <View
                style={{
                  width: u(6, sx),
                  height: u(6, sx),
                  borderRadius: u(3, sx),
                  backgroundColor: t.dot,
                  marginRight: u(8, sx),
                }}
              />
            ) : null}
            <Text
              style={{
                fontFamily: item.read ? 'Parkinsans_500Medium' : 'Parkinsans_600SemiBold',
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
              fontFamily: 'Parkinsans_400Regular',
              fontSize: u(12, sx),
              lineHeight: u(20, sx),
              color: C.muted,
            }}
          >
            {item.body}
          </Text>

          <Text
            style={{
              marginTop: u(8, sx),
              fontFamily: 'Parkinsans_400Regular',
              fontSize: u(10, sx),
              lineHeight: u(16, sx),
              color: C.muted,
              textTransform: 'capitalize',
            }}
          >
            {`• ${item.timeLabel}`}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

type ListProps = {
  items: NotificationFigmaItem[];
  sx: number;
  contentW: number;
  contentInsetX: number;
  onPressItem?: (item: NotificationFigmaItem) => void;
};

export function NotificationFigmaList({ items, sx, contentW, contentInsetX, onPressItem }: ListProps) {
  return (
    <View
      style={{
        width: contentW,
        marginLeft: contentInsetX,
        backgroundColor: '#ffffff',
        overflow: 'hidden',
      }}
    >
      {items.map((item, index) => (
        <NotificationFigmaCard
          key={item.id}
          item={item}
          sx={sx}
          showDivider={index < items.length - 1}
          onPress={onPressItem ? () => onPressItem(item) : undefined}
        />
      ))}
    </View>
  );
}

export type NotificationDetailSheetProps = {
  visible: boolean;
  item: NotificationFigmaItem | null;
  sx: number;
  onRequestClose: () => void;
  onDismiss: () => void;
  onMarkAsRead?: () => void;
  onViewDetails?: () => void;
};

/** Figma 420:886 — notification detail bottom sheet */
export function NotificationDetailSheet({
  visible,
  item,
  sx,
  onRequestClose,
  onDismiss,
  onMarkAsRead,
  onViewDetails,
}: NotificationDetailSheetProps) {
  if (!item) return null;

  const t = accentTokens(item.accent);
  const actions = [
    { label: 'CLOSE', variant: 'outline' as const, onPress: onRequestClose },
    ...(onViewDetails ? [{ label: 'VIEW', variant: 'primary' as const, onPress: onViewDetails }] : []),
    { label: 'DISMISS', variant: 'danger' as const, onPress: onDismiss },
    ...(!item.read && onMarkAsRead && !onViewDetails
      ? [{ label: 'MARK AS READ', variant: 'primary' as const, onPress: onMarkAsRead }]
      : []),
  ];

  return (
    <FigmaBottomSheetModal
      visible={visible}
      onRequestClose={onRequestClose}
      title={item.title}
      message={item.body}
      actions={actions}
      minHeight={u(300, sx)}
    >
      <View style={{ width: '100%', marginTop: u(12, sx) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: u(8, sx),
              height: u(8, sx),
              borderRadius: u(4, sx),
              backgroundColor: t.dot,
              marginRight: u(8, sx),
            }}
          />
          <Text
            style={{
              fontFamily: 'Parkinsans_500Medium',
              fontSize: u(13, sx),
              lineHeight: u(18, sx),
              color: t.bar,
              textTransform: 'capitalize',
            }}
          >
            {item.read ? 'Read' : 'Unread'}
          </Text>
        </View>
        <Text
          style={{
            marginTop: u(14, sx),
            fontFamily: 'Parkinsans_400Regular',
            fontSize: u(12, sx),
            lineHeight: u(20, sx),
            color: C.muted,
            textAlign: 'center',
            textTransform: 'capitalize',
          }}
        >
          {item.timeLabel}
        </Text>
      </View>
    </FigmaBottomSheetModal>
  );
}

export function NotificationFigmaSkeleton({ sx, screenW }: { sx: number; screenW: number }) {
  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const padX = u(NOTIFICATION_ROW_H_PAD_PT, sx);
  const padY = u(NOTIFICATION_ROW_V_PAD_PT, sx);
  const iconSize = u(NOTIFICATION_ROW_ICON_PT, sx);

  return (
    <View
      style={{
        width: contentW,
        marginLeft: contentInsetX,
        backgroundColor: '#ffffff',
      }}
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <View
          key={index}
          style={{
            borderBottomWidth: index < 4 ? StyleSheet.hairlineWidth : 0,
            borderBottomColor: NOTIFICATION_ROW_DIVIDER_COLOR,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              paddingHorizontal: padX,
              paddingVertical: padY,
            }}
          >
            <Skeleton width={iconSize} height={iconSize} borderRadius={u(10, sx)} />
            <View style={{ flex: 1, marginLeft: u(12, sx) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Skeleton width={u(6, sx)} height={u(6, sx)} borderRadius={u(3, sx)} />
                <Skeleton width="72%" height={u(14, sx)} borderRadius={4} style={{ marginLeft: u(8, sx), flex: 1 }} />
              </View>
              <Skeleton width="92%" height={u(12, sx)} borderRadius={4} style={{ marginTop: u(8, sx) }} />
              <Skeleton width="78%" height={u(12, sx)} borderRadius={4} style={{ marginTop: u(6, sx) }} />
              <Skeleton width={u(72, sx)} height={u(10, sx)} borderRadius={4} style={{ marginTop: u(10, sx) }} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

export function NotificationFigmaEmpty({ sx, screenW }: { sx: number; screenW: number }) {
  const iconSize = u(80, sx);
  const emptyAreaMinH = Math.max(u(320, sx), screenW * 0.55);

  return (
    <FigmaListEmptyState
      sx={sx}
      minHeight={emptyAreaMinH}
      icon={
        <View
          style={{
            width: iconSize,
            height: iconSize,
            borderRadius: iconSize / 2,
            backgroundColor: 'rgba(4,193,41,0.06)',
            borderWidth: 1,
            borderColor: 'rgba(4,193,41,0.08)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: iconSize * 0.77,
              height: iconSize * 0.77,
              borderRadius: (iconSize * 0.77) / 2,
              backgroundColor: '#04c129',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bell color="#ffffff" size={u(32, sx)} strokeWidth={2.2} />
          </View>
        </View>
      }
      title="All Clear!"
      subtitle="You're all caught up! We'll notify you of important updates."
    />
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
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 10,
    elevation: 10,
    backgroundColor: C.headerGreen,
  },
  scroll: { flex: 1 },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerStatusFill: { backgroundColor: C.headerGreen },
  headerImageWell: {
    position: 'absolute',
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 4,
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
});
