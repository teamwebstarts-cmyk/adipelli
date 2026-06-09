import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  NOTIFICATIONS_ICONS,
  NOTIFICATIONS_LAYOUT,
  type NotificationItem,
} from './notificationsScreenAssets';

type ScaleProps = { u: (n: number) => number };

export function NotificationRow({
  u,
  item,
  onPress,
}: ScaleProps & {
  item: NotificationItem;
  onPress?: () => void;
}) {
  const L = NOTIFICATIONS_LAYOUT;
  const NearbyStoreIcon = NOTIFICATIONS_ICONS.nearbyStore;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${item.description}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: u(L.rowMinHeight),
        paddingVertical: u(L.rowPadVertical),
      }}
    >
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
        {item.lead.kind === 'storeIcon' ? (
          <NearbyStoreIcon
            width={u(L.leadIconSize)}
            height={u(L.leadIconSize)}
          />
        ) : (
          <Image
            source={item.lead.source}
            style={{
              width: u(L.leadIconSize),
              height: u(L.leadIconSize),
              borderRadius: u(L.leadIconRadius),
            }}
            resizeMode="cover"
            accessibilityLabel={item.title}
          />
        )}
      </View>

      <View style={{ flex: 1, marginLeft: u(L.leadToTextGap) }}>
        <View style={styles.titleRow}>
          {item.unread ? (
            <View
              style={{
                width: u(L.unreadDotSize),
                height: u(L.unreadDotSize),
                borderRadius: u(L.unreadDotSize / 2),
                backgroundColor: L.unreadDotColor,
                marginRight: u(L.unreadDotGap),
              }}
            />
          ) : (
            <View style={{ width: u(L.unreadDotSize + L.unreadDotGap) }} />
          )}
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

        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.itemBodySize),
            lineHeight: u(L.itemBodyLineHeight),
            color: L.itemBodyColor,
            marginTop: u(L.itemBodyMarginTop),
          }}
        >
          {item.description}
        </Text>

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
