import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  NOTIFICATIONS_ICONS,
  NOTIFICATIONS_LAYOUT,
  type NotificationItem,
} from './notificationsScreenAssets';

type ScaleProps = { u: (n: number) => number };

// ─── Skeleton shimmer ───────────────────────────────────────────────────────

/** Single shimmer pulse that drives a continuous back-and-forth opacity cycle. */
function useShimmer(): Animated.Value {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [anim]);
  return anim;
}

/** A single rounded rect placeholder that pulses between two grey tones. */
function ShimmerBox({
  u,
  width,
  height,
  borderRadius = 8,
  shimmer,
}: ScaleProps & {
  width: number;
  height: number;
  borderRadius?: number;
  shimmer: Animated.Value;
}) {
  const L = NOTIFICATIONS_LAYOUT;
  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1],
  });
  return (
    <Animated.View
      style={{
        width: u(width),
        height: u(height),
        borderRadius: u(borderRadius),
        backgroundColor: L.skeletonBg,
        opacity,
      }}
    />
  );
}

/** One full skeleton row — mirrors the real NotificationRow layout. */
function NotificationSkeletonRow({ u, shimmer }: ScaleProps & { shimmer: Animated.Value }) {
  const L = NOTIFICATIONS_LAYOUT;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: u(L.rowMinHeight),
        paddingVertical: u(L.rowPadVertical),
      }}
    >
      {/* Lead tile placeholder */}
      <ShimmerBox u={u} width={L.leadIconSize} height={L.leadIconSize} borderRadius={L.leadIconRadius} shimmer={shimmer} />

      {/* Text column */}
      <View style={{ flex: 1, marginLeft: u(L.leadToTextGap), gap: u(6) }}>
        <ShimmerBox u={u} width={120} height={12} borderRadius={6} shimmer={shimmer} />
        <ShimmerBox u={u} width={200} height={11} borderRadius={6} shimmer={shimmer} />
        <ShimmerBox u={u} width={70} height={10} borderRadius={6} shimmer={shimmer} />
      </View>
    </View>
  );
}

/** Full skeleton list — renders N rows with a shared shimmer animation. */
export function NotificationsSkeleton({ u, screenWidth }: ScaleProps & { screenWidth: number }) {
  const shimmer = useShimmer();
  const L = NOTIFICATIONS_LAYOUT;
  return (
    <View style={{ flex: 1 }}>
      {Array.from({ length: L.skeletonRows }).map((_, i) => (
        <View key={i}>
          <NotificationSkeletonRow u={u} shimmer={shimmer} />
          {i < L.skeletonRows - 1 && (
            <View
              style={{
                width: screenWidth,
                marginLeft: u(L.dividerLeft) - u(L.contentPadX),
                height: u(L.dividerHeight),
                backgroundColor: L.dividerColor,
              }}
            />
          )}
        </View>
      ))}
    </View>
  );
}

// ─── Real rows ──────────────────────────────────────────────────────────────

function CrossIcon({ size, color }: { size: number; color: string }) {
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ position: 'absolute', width: size, height: 1.5, backgroundColor: color, transform: [{ rotate: '45deg' }] }} />
      <View style={{ position: 'absolute', width: size, height: 1.5, backgroundColor: color, transform: [{ rotate: '-45deg' }] }} />
    </View>
  );
}

export function NotificationRow({
  u,
  item,
  onPress,
  onCancel,
}: ScaleProps & {
  item: NotificationItem;
  onPress?: () => void;
  onCancel?: () => void;
}) {
  const L = NOTIFICATIONS_LAYOUT;
  const NearbyStoreIcon = NOTIFICATIONS_ICONS.nearbyStore;
  const [imageError, setImageError] = useState(false);

  function renderLead() {
    const size = u(L.leadIconSize);
    const radius = u(L.leadIconRadius);
    const sharedStyle = { width: size, height: size, borderRadius: radius };

    if (item.lead.kind === 'url' && !imageError) {
      return (
        <Image
          source={{ uri: item.lead.uri }}
          style={sharedStyle}
          resizeMode="cover"
          accessibilityLabel={item.title}
          onError={() => setImageError(true)}
        />
      );
    }
    if (item.lead.kind === 'photo') {
      return (
        <Image
          source={item.lead.source}
          style={sharedStyle}
          resizeMode="cover"
          accessibilityLabel={item.title}
        />
      );
    }
    // kind === 'storeIcon' or URL load failed
    return (
      <NearbyStoreIcon width={size} height={size} />
    );
  }

  return (
    <View style={{ position: 'relative' }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}. ${item.description}`}
        android_ripple={{ color: 'rgba(254,82,0,0.06)' }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: u(L.rowMinHeight),
          paddingVertical: u(L.rowPadVertical),
          opacity: pressed ? 0.85 : 1,
        })}
      >
        {/* Lead icon — clipped container so every variant is the same square */}
        <View
          style={{
            width: u(L.leadIconSize),
            height: u(L.leadIconSize),
            borderRadius: u(L.leadIconRadius),
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {renderLead()}
        </View>

        {/* Text column */}
        <View style={{ flex: 1, marginLeft: u(L.leadToTextGap), marginRight: u(24) }}>
          {/* Title row with unread dot */}
          <View style={styles.titleRow}>
            <View
              style={{
                width: u(L.unreadDotSize),
                height: u(L.unreadDotSize),
                borderRadius: u(L.unreadDotSize / 2),
                backgroundColor: item.unread ? L.unreadDotColor : '#cccccc',
                marginRight: u(L.unreadDotGap),
              }}
            />
            <Text
              style={{
                flex: 1,
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.itemTitleSize),
                lineHeight: u(L.itemTitleLineHeight),
                color: L.itemTitleColor,
                textTransform: 'capitalize',
              }}
              numberOfLines={1}
            >
              {item.title}
            </Text>
          </View>

          {/* Body */}
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.itemBodySize),
              lineHeight: u(L.itemBodyLineHeight),
              color: L.itemBodyColor,
              marginTop: u(L.itemBodyMarginTop),
            }}
            numberOfLines={2}
          >
            {item.description}
          </Text>

          {/* Timestamp */}
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.itemTimeSize),
              lineHeight: u(L.itemTimeLineHeight),
              color: L.itemTimeColor,
              marginTop: u(L.itemTimeMarginTop),
            }}
          >
            {`• ${item.timeAgo}`}
          </Text>
        </View>
      </Pressable>

      {onCancel ? (
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          style={({ pressed }) => ({
            position: 'absolute',
            top: u(8),
            right: u(0),
            padding: u(8),
            opacity: pressed ? 0.6 : 1,
            zIndex: 20,
          })}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <CrossIcon size={u(10)} color="#999999" />
        </Pressable>
      ) : null}
    </View>
  );
}

export function NotificationDivider({
  u,
  screenWidth,
}: ScaleProps & { screenWidth: number }) {
  const L = NOTIFICATIONS_LAYOUT;
  return (
    <View
      style={{
        width: screenWidth,
        marginLeft: u(L.dividerLeft) - u(L.contentPadX),
        height: u(L.dividerHeight),
        backgroundColor: L.dividerColor,
      }}
    />
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
