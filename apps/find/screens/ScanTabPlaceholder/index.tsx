import React, { useCallback } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

/**
 * Dummy tab route so the center FAB can exist in the tab bar layout.
 * The FAB navigates to `rewards` directly; if this screen is ever focused
 * (deep link, programmatic tab switch), bounce to Rewards & Offers.
 */
export default function ScanTabPlaceholder() {
  const navigation = useNavigation<any>();

  useFocusEffect(
    useCallback(() => {
      const parent = navigation.getParent();
      if (parent?.navigate) {
        parent.navigate('rewards');
      }
    }, [navigation]),
  );

  return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />;
}
