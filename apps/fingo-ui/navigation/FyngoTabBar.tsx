import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';

const TAB_LABELS: Record<string, string> = {
  HomeTab: 'Home',
  DealsTab: 'Deals',
  ScanTab: 'Scan',
  RewardsTab: 'Rewards',
  ProfileTab: 'Profile',
};

export default function FyngoTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const labelText =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : (TAB_LABELS[route.name] ?? route.name);
          const isFocused = state.index === index;
          const isScan = route.name === 'ScanTab';

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={labelText}
              onPress={onPress}
              style={[styles.tab, isScan && styles.scanTab]}
            >
              {isScan ? (
                <View style={styles.scanButton}>
                  <Text style={styles.scanLabel}>Scan</Text>
                </View>
              ) : (
                <Text style={[styles.label, isFocused && styles.labelActive]}>{labelText}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.tabBarBorder,
  },
  bar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  scanTab: {
    marginTop: -20,
  },
  scanButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primaryFigma,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryFigma,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  scanLabel: {
    color: colors.background,
    fontSize: 12,
    fontWeight: '700',
  },
  label: {
    fontSize: 12,
    color: colors.tabInactive,
    fontWeight: '500',
  },
  labelActive: {
    color: colors.primaryFigma,
    fontWeight: '700',
  },
});
