import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type BottomNavTab, useMainNav } from '../context/MainNavContext';

/** Figma: bottom nav bar group 101:6859 — proportions @428 wide */
const FIGMA_W = 428;

const C = {
  label: '#083b30',
  labelMuted: 'rgba(8, 59, 48, 0.55)',
  fabGreen: '#04c129',
  pinYellow: '#ffc508',
  screenEdge: '#f2f2f2',
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

/** Figma MCP → rasterized PNGs (see scripts/rasterize-bottom-nav-svgs.cjs). */
const TAB_ICONS: Record<BottomNavTab, number> = {
  home: require('../assets/images/bottom-nav/icon-home.png'),
  inventory: require('../assets/images/bottom-nav/icon-inventory.png'),
  purchases: require('../assets/images/bottom-nav/icon-purchases.png'),
  profile: require('../assets/images/bottom-nav/icon-profile.png'),
};

type TabConfig = {
  id: BottomNavTab;
  label: string;
};

const TABS_LEFT: TabConfig[] = [
  { id: 'home', label: 'Home' },
  { id: 'inventory', label: 'Inventory' },
];

const TABS_RIGHT: TabConfig[] = [
  { id: 'purchases', label: 'Purchases' },
  { id: 'profile', label: 'Profile' },
];

export default function AppBottomNav() {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const { tab, setTab } = useMainNav();

  const fabSize = u(56, sx);
  const barPadTop = u(18, sx);
  const barPadBottom = Math.max(insets.bottom, u(10, sx));
  const cornerR = u(28, sx);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { width: screenW }]}>
      <View
        style={[
          styles.bar,
          {
            paddingTop: barPadTop,
            paddingBottom: barPadBottom,
            borderTopLeftRadius: cornerR,
            borderTopRightRadius: cornerR,
            paddingHorizontal: u(6, sx),
          },
        ]}
      >
        <View style={[styles.row, { minHeight: u(48, sx) }]}>
          {TABS_LEFT.map((t) => (
            <NavItem key={t.id} config={t} active={tab === t.id} sx={sx} onPress={() => setTab(t.id)} />
          ))}
          <View style={{ width: u(72, sx) }} accessibilityElementsHidden />
          {TABS_RIGHT.map((t) => (
            <NavItem key={t.id} config={t} active={tab === t.id} sx={sx} onPress={() => setTab(t.id)} />
          ))}
        </View>
      </View>

      <View
        pointerEvents="box-none"
        style={[
          styles.fabAnchor,
          {
            bottom: barPadBottom + u(34, sx),
            width: fabSize,
            height: fabSize,
            marginLeft: -fabSize / 2,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Shop or quick actions"
          onPress={() => setTab('selfCart')}
          style={({ pressed }) => [
            styles.fabOuter,
            {
              width: fabSize,
              height: fabSize,
              borderRadius: fabSize / 2,
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <LinearGradient
            colors={['#e8fff0', '#ffffff']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[
              styles.fabGradient,
              {
                width: fabSize - u(4, sx),
                height: fabSize - u(4, sx),
                borderRadius: (fabSize - u(4, sx)) / 2,
              },
            ]}
          >
            <Ionicons name="bag-handle" size={u(26, sx)} color={C.fabGreen} />
            <View style={[styles.pinBadge, { bottom: u(10, sx) }]}>
              <Ionicons name="location" size={u(14, sx)} color={C.pinYellow} />
            </View>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

function NavItem({
  config,
  active,
  sx,
  onPress,
}: {
  config: TabConfig;
  active: boolean;
  sx: number;
  onPress: () => void;
}) {
  const color = active ? C.label : C.labelMuted;
  const iconSize = u(22, sx);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={config.label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tabCell,
        {
          opacity: pressed ? 0.85 : 1,
          paddingVertical: u(4, sx),
        },
      ]}
    >
      <View style={[styles.tabIconWrap, { width: iconSize, height: iconSize, opacity: active ? 1 : 0.55 }]}>
        <Image source={TAB_ICONS[config.id]} style={styles.tabIcon} resizeMode="contain" />
      </View>
      <Text
        style={[
          styles.tabLabel,
          {
            marginTop: u(4, sx),
            fontSize: u(12, sx),
            letterSpacing: u(0.12, sx),
            color,
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        {config.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    backgroundColor: C.screenEdge,
  },
  bar: {
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  tabCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIcon: {
    width: '100%',
    height: '100%',
  },
  tabLabel: {
    fontFamily: 'Parkinsans_500Medium',
    textAlign: 'center',
  },
  fabAnchor: {
    position: 'absolute',
    left: '50%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 12,
  },
  fabGradient: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(4, 193, 41, 0.25)',
    overflow: 'visible',
  },
  pinBadge: {
    position: 'absolute',
  },
});
