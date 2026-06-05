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
  onPress,
}: {
  tab: BottomNavTabConfig;
  focused: boolean;
  u: (n: number) => number;
  onPress: () => void;
}) {
  const Icon = focused ? tab.iconActive : tab.iconInactive;
  const iconW = u(tab.iconSize.width);
  const iconH = u(tab.iconSize.height);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={tab.label}
      style={styles.tabItem}
    >
      <Icon width={iconW} height={iconH} />
      <Text
        style={[
          styles.tabLabel,
          {
            fontSize: u(BOTTOM_NAV_LAYOUT.labelFontSize),
            letterSpacing: u(BOTTOM_NAV_LAYOUT.labelLetterSpacing),
            marginTop: u(BOTTOM_NAV_LAYOUT.iconToLabelGap),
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
  focused,
  u,
  onPress,
}: {
  focused: boolean;
  u: (n: number) => number;
  onPress: () => void;
}) {
  const ScanIcon = BOTTOM_NAV_SCAN.icon;
  const outer = u(BOTTOM_NAV_LAYOUT.scanButtonSize);
  const padding = u(BOTTOM_NAV_LAYOUT.scanButtonPadding);
  const border = u(BOTTOM_NAV_LAYOUT.scanButtonBorderWidth);
  const iconSize = u(BOTTOM_NAV_LAYOUT.scanIconSize);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel="Scan"
      style={[
        styles.scanPressable,
        {
          width: outer,
          height: outer,
          top: u(BOTTOM_NAV_LAYOUT.scanButtonTop),
          marginLeft: -outer / 2,
        },
      ]}
    >
      <View
        style={[
          styles.scanButton,
          {
            width: outer,
            height: outer,
            borderRadius: outer / 2,
            padding,
            backgroundColor: BOTTOM_NAV_COLORS.primary,
          },
        ]}
      >
        <ScanIcon width={iconSize} height={iconSize} />
      </View>
    </Pressable>
  );
}

/**
 * Figma 747:1723 — shared bottom navigation for Main tab flows.
 * Wire via `<Tab.Navigator tabBar={(props) => <FyngoBottomTabBar {...props} />} />`.
 */
export default function FyngoBottomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { u, screenWidth } = useFigmaScale(BOTTOM_NAV_LAYOUT.frameWidth);

  const sideTabs = useMemo(
    () => ({
      left: BOTTOM_NAV_TABS.filter((t) => t.routeName === 'HomeTab' || t.routeName === 'DealsTab'),
      right: BOTTOM_NAV_TABS.filter((t) => t.routeName === 'RewardsTab' || t.routeName === 'ProfileTab'),
      center: BOTTOM_NAV_TABS.find((t) => t.isCenterAction)!,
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

  const barHeight = u(BOTTOM_NAV_LAYOUT.barHeight);
  const tabRowHeight = u(BOTTOM_NAV_LAYOUT.tabRowHeight);
  const indicatorW = u(BOTTOM_NAV_LAYOUT.homeIndicatorWidth);
  const indicatorH = u(BOTTOM_NAV_LAYOUT.homeIndicatorHeight);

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

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: BOTTOM_NAV_COLORS.barBackground,
          paddingBottom: insets.bottom,
          width: screenWidth,
        },
      ]}
    >
      <View style={[styles.bar, { height: barHeight }]}>
        <View style={[styles.tabRow, { height: tabRowHeight }]}>
          <View style={styles.sideGroup}>
            {sideTabs.left.map((tab) => {
              const index = routeIndex(tab.routeName);
              return (
                <TabItem
                  key={tab.routeName}
                  tab={tab}
                  focused={state.index === index}
                  u={u}
                  onPress={() => pressTab(tab.routeName, state.routes[index].key, state.index === index)}
                />
              );
            })}
          </View>

          <View style={[styles.centerSlot, { width: u(BOTTOM_NAV_LAYOUT.scanButtonSize) }]} />

          <View style={styles.sideGroup}>
            {sideTabs.right.map((tab) => {
              const index = routeIndex(tab.routeName);
              return (
                <TabItem
                  key={tab.routeName}
                  tab={tab}
                  focused={state.index === index}
                  u={u}
                  onPress={() => pressTab(tab.routeName, state.routes[index].key, state.index === index)}
                />
              );
            })}
          </View>
        </View>

        <ScanCenterButton
          focused={state.index === routeIndex(sideTabs.center.routeName)}
          u={u}
          onPress={() => {
            const index = routeIndex(sideTabs.center.routeName);
            pressTab(sideTabs.center.routeName, state.routes[index].key, state.index === index);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignSelf: 'stretch',
  },
  bar: {
    position: 'relative',
    width: '100%',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  sideGroup: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  centerSlot: {
    flexShrink: 0,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontFamily: FIGMA_FONT.medium,
    textAlign: 'center',
  },
  scanPressable: {
    position: 'absolute',
    left: '50%',
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanButton: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FE5200',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 8,
  },
  indicatorRow: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 6,
  },
  homeIndicator: {
    backgroundColor: BOTTOM_NAV_COLORS.homeIndicator,
  },
});
