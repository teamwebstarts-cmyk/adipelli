import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  BOTTOM_NAV_COLORS,
  BOTTOM_NAV_LAYOUT,
  BOTTOM_NAV_SCAN,
  BOTTOM_NAV_TABS,
  type BottomNavTabConfig,
} from './bottomNavAssets';

function TabItem({
  tab,
  focused,
  u,
  itemWidth,
  onPress,
}: {
  tab: BottomNavTabConfig;
  focused: boolean;
  u: (n: number) => number;
  itemWidth: number;
  onPress: () => void;
}) {
  const Icon = tab.icon;
  const iconW = u(tab.iconSize.width);
  const iconH = u(tab.iconSize.height);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={tab.label}
      style={[styles.tabItem, { width: itemWidth, gap: u(BOTTOM_NAV_LAYOUT.iconToLabelGap) }]}
    >
      <Icon
        width={iconW}
        height={iconH}
        color={focused ? BOTTOM_NAV_COLORS.iconActive : BOTTOM_NAV_COLORS.iconInactive}
      />
      <Text
        style={[
          styles.tabLabel,
          {
            fontSize: u(BOTTOM_NAV_LAYOUT.labelFontSize),
            lineHeight: u(BOTTOM_NAV_LAYOUT.labelLineHeight),
            letterSpacing: u(BOTTOM_NAV_LAYOUT.labelLetterSpacing),
            fontWeight: focused ? BOTTOM_NAV_LAYOUT.labelActiveFontWeight : '500',
            color: focused ? BOTTOM_NAV_COLORS.labelActive : BOTTOM_NAV_COLORS.labelInactive,
          },
        ]}
      >
        {tab.label}
      </Text>
    </Pressable>
  );
}

function ScanCenterButton({
  u,
  onPress,
}: {
  u: (n: number) => number;
  onPress: () => void;
}) {
  const ScanIcon = BOTTOM_NAV_SCAN.icon;
  const buttonW = u(BOTTOM_NAV_LAYOUT.scanButtonWidth);
  const buttonH = u(BOTTOM_NAV_LAYOUT.scanButtonHeight);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Rewards and offers"
      style={[
        styles.scanPressable,
        {
          width: buttonW,
          height: buttonH,
          marginTop: u(BOTTOM_NAV_LAYOUT.scanButtonTop),
        },
      ]}
    >
      <ScanIcon width={buttonW} height={buttonH} />
    </Pressable>
  );
}

export default function FyngoBottomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { u, screenWidth } = useFigmaScale(BOTTOM_NAV_LAYOUT.frameWidth);

  const sideTabs = useMemo(
    () => ({
      left: BOTTOM_NAV_TABS.filter((t) => t.routeName === 'home' || t.routeName === 'deals'),
      right: BOTTOM_NAV_TABS.filter((t) => t.routeName === 'play' || t.routeName === 'profile'),
    }),
    [],
  );

  const focusedRoute = state.routes[state.index];
  const focusedOptions = descriptors[focusedRoute.key]?.options;
  const tabBarStyle = focusedOptions?.tabBarStyle;
  const isHidden =
    tabBarStyle &&
    typeof tabBarStyle === 'object' &&
    'display' in tabBarStyle &&
    tabBarStyle.display === 'none';

  if (isHidden) {
    return null;
  }

  const itemWidth = u(BOTTOM_NAV_LAYOUT.tabItemWidth);
  const tabRowHeight = u(BOTTOM_NAV_LAYOUT.tabRowHeight);
  const hPad = u(BOTTOM_NAV_LAYOUT.horizontalPadding);
  const barTopPad = u(BOTTOM_NAV_LAYOUT.barTopPadding);
  const barBottomPad = u(BOTTOM_NAV_LAYOUT.barBottomPadding);

  const pressTab = (routeName: string, routeKey: string, isFocused: boolean) => {
    const event = navigation.emit({
      type: 'tabPress',
      target: routeKey,
      canPreventDefault: true,
    });
    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(routeName);
    }
  };

  const routeIndex = (name: string) => state.routes.findIndex((r) => r.name === name);

  /** Center FAB → Rewards & Offers (stack screen), not the empty `scan` tab. */
  const openCenterAction = () => {
    const parent = navigation.getParent();
    if (parent?.navigate) {
      parent.navigate('rewards' as never);
      return;
    }
    navigation.navigate('rewards' as never);
  };

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: BOTTOM_NAV_COLORS.barBackground,
          paddingBottom: insets.bottom + barBottomPad,
          paddingTop: barTopPad,
          width: screenWidth,
        },
      ]}
    >
      <View style={styles.bar}>
        <View style={[styles.tabRow, { height: tabRowHeight, paddingHorizontal: hPad }]}>
          {sideTabs.left.map((tab) => {
            const index = routeIndex(tab.routeName);
            return (
              <TabItem
                key={tab.routeName}
                tab={tab}
                focused={state.index === index}
                u={u}
                itemWidth={itemWidth}
                onPress={() => pressTab(tab.routeName, state.routes[index].key, state.index === index)}
              />
            );
          })}

          <View style={[styles.centerSlot, { width: itemWidth }]}>
            <ScanCenterButton u={u} onPress={openCenterAction} />
          </View>

          {sideTabs.right.map((tab) => {
            const index = routeIndex(tab.routeName);
            return (
              <TabItem
                key={tab.routeName}
                tab={tab}
                focused={state.index === index}
                u={u}
                itemWidth={itemWidth}
                onPress={() => pressTab(tab.routeName, state.routes[index].key, state.index === index)}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignSelf: 'stretch',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
    overflow: 'visible',
  },
  bar: {
    position: 'relative',
    width: '100%',
    overflow: 'visible',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontFamily: FIGMA_FONT.medium,
    textAlign: 'center',
  },
  centerSlot: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    zIndex: 10,
    overflow: 'visible',
  },
  scanPressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
