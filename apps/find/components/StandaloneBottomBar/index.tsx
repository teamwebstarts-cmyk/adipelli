import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  BOTTOM_NAV_COLORS,
  BOTTOM_NAV_LAYOUT,
  BOTTOM_NAV_SCAN,
  BOTTOM_NAV_TABS,
  type BottomNavTabConfig,
  type BottomNavTabId,
} from '../navigation/bottomNavAssets';

function extractActiveTabFromState(state: any): BottomNavTabId | null {
  if (!state?.routes || !Array.isArray(state.routes)) return null;

  for (const route of state.routes) {
    if (route?.name === 'AppTabs' && route?.state) {
      const nested = extractActiveTabFromState(route.state);
      if (nested) return nested;
    }
  }

  if (typeof state.index === 'number') {
    const activeRoute = state.routes[state.index];
    const name = activeRoute?.name;
    if (name === 'home' || name === 'deals' || name === 'rewards' || name === 'profile') {
      return name;
    }
    if (activeRoute?.state) {
      return extractActiveTabFromState(activeRoute.state);
    }
  }

  return null;
}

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
  const Icon = tab.icon;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={tab.label}
      style={styles.tabItem}
    >
      <Icon
        width={u(tab.iconSize.width)}
        height={u(tab.iconSize.height)}
        color={focused ? BOTTOM_NAV_COLORS.iconActive : BOTTOM_NAV_COLORS.iconInactive}
      />
      <Text
        style={[
          styles.tabLabel,
          {
            fontSize: u(BOTTOM_NAV_LAYOUT.labelFontSize),
            letterSpacing: u(BOTTOM_NAV_LAYOUT.labelLetterSpacing),
            marginTop: u(BOTTOM_NAV_LAYOUT.iconToLabelGap),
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

const StandaloneBottomBar = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { u, screenWidth } = useFigmaScale(BOTTOM_NAV_LAYOUT.frameWidth);
  const [activeTab, setActiveTab] = useState<BottomNavTabId>('home');

  const sideTabs = {
    left: BOTTOM_NAV_TABS.filter((t) => t.routeName === 'home' || t.routeName === 'deals'),
    right: BOTTOM_NAV_TABS.filter((t) => t.routeName === 'rewards' || t.routeName === 'profile'),
  };

  const syncActiveTab = useCallback(() => {
    const routeTab = route.params?.originTab;
    if (routeTab === 'home' || routeTab === 'deals' || routeTab === 'rewards' || routeTab === 'profile') {
      setActiveTab(routeTab);
      return;
    }
    const stateTab = extractActiveTabFromState(navigation.getState?.());
    if (stateTab) setActiveTab(stateTab);
  }, [navigation, route.params?.originTab]);

  useFocusEffect(
    useCallback(() => {
      syncActiveTab();
    }, [syncActiveTab]),
  );

  useEffect(() => {
    syncActiveTab();
  }, [syncActiveTab]);

  const goToTab = (tabId: BottomNavTabId) => {
    setActiveTab(tabId);
    navigation.navigate('AppTabs', { screen: tabId });
  };

  const openScanner = () => {
    navigation.navigate('upc-scanner');
  };

  const barHeight = u(BOTTOM_NAV_LAYOUT.barHeight);
  const tabRowHeight = u(BOTTOM_NAV_LAYOUT.tabRowHeight);
  const scanW = u(BOTTOM_NAV_LAYOUT.scanButtonWidth);
  const scanH = u(BOTTOM_NAV_LAYOUT.scanButtonHeight);
  const ScanIcon = BOTTOM_NAV_SCAN.icon;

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
            {sideTabs.left.map((tab) => (
              <TabItem
                key={tab.routeName}
                tab={tab}
                focused={activeTab === tab.routeName}
                u={u}
                onPress={() => goToTab(tab.routeName)}
              />
            ))}
          </View>
          <View style={{ width: scanW }} />
          <View style={styles.sideGroup}>
            {sideTabs.right.map((tab) => (
              <TabItem
                key={tab.routeName}
                tab={tab}
                focused={activeTab === tab.routeName}
                u={u}
                onPress={() => goToTab(tab.routeName)}
              />
            ))}
          </View>
        </View>

        <Pressable
          onPress={openScanner}
          accessibilityRole="button"
          accessibilityLabel="Scan"
          style={[
            styles.scanPressable,
            {
              width: scanW,
              height: scanH,
              top: u(BOTTOM_NAV_LAYOUT.scanButtonTop),
              marginLeft: -scanW / 2,
            },
          ]}
        >
          <ScanIcon width={scanW} height={scanH} />
        </Pressable>
      </View>
    </View>
  );
};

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
});

export default StandaloneBottomBar;
